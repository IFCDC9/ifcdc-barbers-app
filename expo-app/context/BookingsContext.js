import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createMobileBooking, fetchMyBookings } from '../api/ifcdcApi';
import { handlePostBooking } from '../services/postBooking';

const STORAGE_KEY = '@ifcdc_barbers_bookings_v2';
const LEGACY_STORAGE_KEY = '@ifcdc_barbers_bookings';
const parseIsoDate = (value) => (value ? new Date(value) : new Date());
const parseTime = (value) => (value ? new Date(value) : new Date());

function parseBooking(raw) {
  return {
    ...raw,
    date: raw.date ? parseIsoDate(raw.date) : new Date(),
    time: raw.time ? parseTime(raw.time) : new Date(),
    synced: raw.synced ?? false,
  };
}

function formatLocalDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatLocalTime(timeObj) {
  const h = String(timeObj.getHours()).padStart(2, '0');
  const m = String(timeObj.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function parseServerDate(value) {
  if (!value) return new Date();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function parseServerTimeSlot(timeStr) {
  if (!timeStr) return new Date();
  const parts = String(timeStr).split(':');
  const h = Number(parts[0] || 0);
  const m = Number(parts[1] || 0);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

const BookingsContext = createContext(null);

export function BookingsProvider({ children }) {
  const [bookings, setBookings] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(null);
  const lastSyncedEmailRef = useRef(null);

  const primaryEmail = useMemo(() => {
    const email = bookings.find((b) => b.clientEmail)?.clientEmail;
    return email || null;
  }, [bookings]);

  useEffect(() => {
    (async () => {
      try {
        const json = (await AsyncStorage.getItem(STORAGE_KEY)) || (await AsyncStorage.getItem(LEGACY_STORAGE_KEY));
        if (json) {
          const parsed = JSON.parse(json);
          const items = Array.isArray(parsed) ? parsed : [];
          setBookings(items.map(parseBooking));
          // If we loaded from legacy key, normalize storage to v2 on next save.
          if (json && !(await AsyncStorage.getItem(STORAGE_KEY))) {
            await AsyncStorage.removeItem(LEGACY_STORAGE_KEY).catch(() => {});
          }
        }
      } catch (e) {
        console.warn('Failed to load bookings:', e);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const toStore = bookings.map((b) => ({
      id: b.id,
      barberName: b.barberName,
      date: b.date instanceof Date ? b.date.toISOString() : b.date,
      time: b.time instanceof Date ? b.time.toISOString() : b.time,
      clientName: b.clientName ?? null,
      clientEmail: b.clientEmail ?? null,
      clientPhone: b.clientPhone ?? null,
      serviceId: b.serviceId ?? null,
      serviceName: b.serviceName ?? null,
      price: b.price ?? null,
      duration: b.duration ?? null,
      synced: b.synced ?? false,
    }));
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(toStore)).catch((e) =>
      console.warn('Failed to save bookings:', e)
    );
  }, [loaded, bookings]);

  async function syncByEmail(email) {
    if (!email) return;
    lastSyncedEmailRef.current = email;
    setSyncing(true);
    setSyncError(null);
    try {
      const data = await fetchMyBookings(email);
      const rows = Array.isArray(data) ? data : data?.rows ?? [];
      const serverBookings = rows.map((r) => ({
        id: String(r.id ?? ''),
        barberName: r.service ?? r.serviceName ?? 'Service',
        date: parseServerDate(r.date),
        time: parseServerTimeSlot(r.time_slot),
        clientName: bookings.find((b) => b.clientEmail === email)?.clientName ?? null,
        clientEmail: email,
        clientPhone: bookings.find((b) => b.clientEmail === email)?.clientPhone ?? null,
        serviceId: r.service_id ?? null,
        serviceName: r.service ?? null,
        price: r.price ?? null,
        duration: null,
        synced: true,
      }));

      const pending = bookings.filter((b) => !b.synced);
      const keyFor = (b) =>
        `${b.clientEmail || email}|${formatLocalDate(b.date)}|${formatLocalTime(b.time)}|${b.serviceId}`;

      const serverKeys = new Set(
        serverBookings.filter((s) => s.id).map((s) => keyFor(s))
      );

      // Replace local pending items that the server already has (same slot),
      // so we never display duplicates.
      const pendingRemaining = pending.filter((p) => !serverKeys.has(keyFor(p)));

      const final = [...serverBookings.filter((s) => s.id), ...pendingRemaining];
      setBookings(final.sort((a, b) => b.date.getTime() - a.date.getTime()));
    } catch (e) {
      console.warn('Failed to sync bookings:', e?.message || e);
      setSyncError(e?.data?.message || e?.message || 'Network error while syncing');
    } finally {
      setSyncing(false);
    }
  }

  useEffect(() => {
    if (!loaded) return;
    if (!primaryEmail) return;
    if (lastSyncedEmailRef.current === primaryEmail) return;
    syncByEmail(primaryEmail);
  }, [loaded, primaryEmail]);

  async function addBooking(input) {
    const localId = `local_${Date.now()}`;
    const newBooking = {
      id: localId,
      barberName: input.serviceName,
      date: input.date,
      time: input.time,
      clientName: input.clientName ?? null,
      clientEmail: input.clientEmail,
      clientPhone: input.clientPhone ?? null,
      serviceId: input.serviceId,
      serviceName: input.serviceName,
      price: input.price,
      duration: input.duration,
      synced: false,
    };

    setBookings((prev) => [...prev, newBooking]);

    try {
      const payload = {
        serviceName: input.serviceId,
        price: String(input.price),
        duration: String(input.duration),
        phone: String(input.clientPhone),
        email: input.clientEmail,
        date: formatLocalDate(input.date),
        time: formatLocalTime(input.time),
        name: input.clientName,
      };

      const res = await createMobileBooking(payload);
      const serverBooking = res?.booking;
      if (!serverBooking?.id) throw new Error('Booking created but no booking id returned');

      const serverId = String(serverBooking.id);
      const confirmedBooking = {
        ...newBooking,
        id: serverId,
        synced: true,
        barberName: input.serviceName,
        date: input.date,
        time: input.time,
        serviceName: input.serviceName,
      };
      setBookings((prev) =>
        prev.map((b) =>
          b.id === localId ? confirmedBooking : b
        )
      );

      await syncByEmail(input.clientEmail);

      const aiMessage = await handlePostBooking({
        ...confirmedBooking,
        barberName: 'Rickey',
      });
      return { ok: true, id: serverId, aiMessage };
    } catch (e) {
      const status = e?.status;
      const data = e?.data;

      // For deterministic server rejections (slot taken / invalid payload),
      // remove the local optimistic item to keep the UI consistent.
      if (status === 409 && data?.error === 'SLOT_TAKEN') {
        setBookings((prev) => prev.filter((b) => b.id !== localId));
      } else if (status === 400) {
        setBookings((prev) => prev.filter((b) => b.id !== localId));
      } else {
        // Otherwise (likely offline), keep it so user doesn't lose their booking.
        setBookings((prev) =>
          prev.map((b) => (b.id === localId ? { ...b, syncError: status || 'OFFLINE' } : b))
        );
      }
      throw e;
    }
  }

  function deleteBooking(id) {
    setBookings((prev) => prev.filter((b) => b.id !== id));
  }

  return (
    <BookingsContext.Provider
      value={{
        bookings,
        addBooking,
        deleteBooking,
        loaded,
        syncing,
        syncError,
      }}
    >
      {children}
    </BookingsContext.Provider>
  );
}

export function useBookings() {
  const ctx = useContext(BookingsContext);
  if (!ctx) throw new Error('useBookings must be used within BookingsProvider');
  return ctx;
}
