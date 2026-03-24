import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const DEFAULT_BARBER_NAME = 'Rickey';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

/**
 * Generates a smart confirmation message. Prepared for OpenAI API integration.
 * @param {{ barberName?: string, date: Date, time: Date, serviceName?: string }} opts
 * @returns {Promise<string>} Smart confirmation message
 */
export async function generateSmartConfirmationMessage({ barberName, date, time, serviceName }) {
  // TODO: Connect to OpenAI API for dynamic messages
  // const response = await fetch(API_URL + '/api/chat/booking-confirmation', { ... });
  const name = barberName || DEFAULT_BARBER_NAME;
  const timeStr = time instanceof Date
    ? time.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : String(time);
  const dateStr = date instanceof Date
    ? date.toLocaleDateString()
    : String(date);
  return `You're booked with ${name} at ${timeStr} on ${dateStr}. See you soon!`;
}

/**
 * Sends a local notification when booking is confirmed.
 */
export async function sendBookingConfirmationNotification({ barberName, date, time, serviceName }) {
  if (Platform.OS === 'web') return;
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let final = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      final = status;
    }
    if (final !== 'granted') return;

    const name = barberName || DEFAULT_BARBER_NAME;
    const timeStr = time instanceof Date
      ? time.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      : String(time);
    const dateStr = date instanceof Date
      ? date.toLocaleDateString()
      : String(date);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Booking confirmed',
        body: `${serviceName || 'Appointment'} with ${name} • ${dateStr} at ${timeStr}`,
        data: { type: 'booking-confirmed' },
      },
      trigger: null,
    });
  } catch (e) {
    if (__DEV__) console.warn('[postBooking] Notification failed:', e?.message);
  }
}

/**
 * Handles all post-booking actions: notification + AI message.
 * Runs automatically after booking is saved.
 */
export async function handlePostBooking(booking) {
  try {
    const barberName = booking.barberName || DEFAULT_BARBER_NAME;
    const date = booking.date instanceof Date ? booking.date : new Date(booking.date);
    const time = booking.time instanceof Date ? booking.time : new Date(booking.time);
    const serviceName = booking.serviceName || 'Appointment';

    await sendBookingConfirmationNotification({ barberName, date, time, serviceName });
    const aiMessage = await generateSmartConfirmationMessage({ barberName, date, time, serviceName });
    return aiMessage;
  } catch (e) {
    if (__DEV__) console.warn('[postBooking] handlePostBooking failed:', e?.message);
    const d = booking.date instanceof Date ? booking.date : new Date(booking.date);
    const t = booking.time instanceof Date ? booking.time : new Date(booking.time);
    return `You're booked at ${t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} on ${d.toLocaleDateString()}. See you soon!`;
  }
}
