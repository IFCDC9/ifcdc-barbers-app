import { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  Alert,
  ActivityIndicator,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useBookings } from '../context/BookingsContext';
import { useNotificationPermissions } from '../hooks/useNotifications';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../theme';

import { fetchServices } from '../api/ifcdcApi';

const MIN_NAME_LENGTH = 2;
const MIN_PHONE_LENGTH = 7;
const DEFAULT_DURATION_MINUTES = 30;

export default function BookingScreen({ navigation }) {
  const { addBooking } = useBookings();
  useNotificationPermissions();

  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [serviceError, setServiceError] = useState(null);
  const [selectedServiceId, setSelectedServiceId] = useState(null);

  const selectedService = services.find((s) => s.id === selectedServiceId) || null;

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');

  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    (async () => {
      try {
        setLoadingServices(true);
        const list = await fetchServices();
        const normalized = Array.isArray(list) ? list : [];
        setServices(normalized);
        if (normalized.length > 0) setSelectedServiceId(normalized[0].id);
      } catch (e) {
        setServiceError(e?.message || 'Failed to load services');
        setServices([]);
      } finally {
        setLoadingServices(false);
      }
    })();
  }, []);

  const validate = () => {
    const next = {};

    const nameTrimmed = clientName.trim();
    if (!nameTrimmed) next.clientName = 'Please enter your name';
    else if (nameTrimmed.length < MIN_NAME_LENGTH)
      next.clientName = `Name must be at least ${MIN_NAME_LENGTH} characters`;

    const emailTrimmed = clientEmail.trim();
    if (!emailTrimmed) next.clientEmail = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) next.clientEmail = 'Please enter a valid email';

    const phoneTrimmed = clientPhone.trim();
    if (!phoneTrimmed) next.clientPhone = 'Phone is required';
    else if (phoneTrimmed.length < MIN_PHONE_LENGTH) next.clientPhone = `Phone must be at least ${MIN_PHONE_LENGTH} digits`;

    if (!selectedServiceId) next.selectedServiceId = 'Select a service';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onDateChange = (_event, selectedDate) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) setDate(selectedDate);
  };

  const onTimeChange = (_event, selectedTime) => {
    setShowTimePicker(Platform.OS === 'ios');
    if (selectedTime) setTime(selectedTime);
  };

  const handleConfirm = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const result = await addBooking({
        serviceName: selectedService?.name,
        serviceId: selectedService?.id,
        price: selectedService?.fullPrice,
        duration: DEFAULT_DURATION_MINUTES,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientPhone: clientPhone.trim(),
        date,
        time,
      });

      const aiMessage = result?.aiMessage || `${selectedService?.name}\n${date.toLocaleDateString()} at ${time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      Alert.alert('Booking confirmed', aiMessage, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      const status = e?.status;
      const data = e?.data;
      if (status === 409 && data?.error === 'SLOT_TAKEN') {
        Alert.alert('That slot is taken', data?.message || 'Please choose a different date/time.');
      } else {
        Alert.alert('Booking failed', data?.message || e?.message || 'Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>New Appointment</Text>
          <Text style={styles.hint}>Pick a service, then schedule</Text>

          <Text style={styles.label}>Service</Text>
          {loadingServices ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={COLORS.gold} />
              <Text style={styles.loadingText}>Loading services...</Text>
            </View>
          ) : serviceError ? (
            <Text style={styles.errorText}>{serviceError}</Text>
          ) : (
            <View style={styles.serviceList}>
              {services.map((s) => {
                const isSelected = s.id === selectedServiceId;
                return (
                  <TouchableOpacity
                    key={s.id}
                    style={[styles.serviceItem, isSelected && styles.serviceItemSelected]}
                    activeOpacity={0.85}
                    onPress={() => {
                      setSelectedServiceId(s.id);
                      if (errors.selectedServiceId) setErrors({});
                    }}
                  >
                    <View style={styles.serviceRow}>
                      <Text style={[styles.serviceName, isSelected && styles.serviceNameSelected]}>{s.name}</Text>
                      <Text style={[styles.servicePrice, isSelected && styles.servicePriceSelected]}>${Number(s.fullPrice).toFixed(0)}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
          {errors.selectedServiceId && <Text style={styles.errorText}>{errors.selectedServiceId}</Text>}

          <Text style={styles.label}>Your Name</Text>
          <TextInput
            style={[styles.input, errors.clientName && styles.inputError]}
            value={clientName}
            onChangeText={(v) => {
              setClientName(v);
              if (errors.clientName) setErrors({});
            }}
            placeholder="e.g. Alex Johnson"
            placeholderTextColor={COLORS.textDim}
            autoCapitalize="words"
          />
          {errors.clientName && <Text style={styles.errorText}>{errors.clientName}</Text>}

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={[styles.input, errors.clientEmail && styles.inputError]}
            value={clientEmail}
            onChangeText={(v) => {
              setClientEmail(v);
              if (errors.clientEmail) setErrors({});
            }}
            placeholder="you@example.com"
            placeholderTextColor={COLORS.textDim}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          {errors.clientEmail && <Text style={styles.errorText}>{errors.clientEmail}</Text>}

          <Text style={styles.label}>Phone</Text>
          <TextInput
            style={[styles.input, errors.clientPhone && styles.inputError]}
            value={clientPhone}
            onChangeText={(v) => {
              setClientPhone(v);
              if (errors.clientPhone) setErrors({});
            }}
            placeholder="e.g. 5551234567"
            placeholderTextColor={COLORS.textDim}
            autoCapitalize="none"
            keyboardType="phone-pad"
          />
          {errors.clientPhone && <Text style={styles.errorText}>{errors.clientPhone}</Text>}

          <Text style={styles.label}>Date</Text>
          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setShowDatePicker(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.pickerText}>{date.toLocaleDateString()}</Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={onDateChange}
              minimumDate={new Date()}
            />
          )}

          <Text style={styles.label}>Time</Text>
          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setShowTimePicker(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.pickerText}>
              {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </TouchableOpacity>
          {showTimePicker && (
            <DateTimePicker
              value={time}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={onTimeChange}
            />
          )}

          <TouchableOpacity
            style={[styles.confirmButton, submitting && styles.confirmButtonDisabled]}
            onPress={handleConfirm}
            activeOpacity={0.9}
            disabled={submitting || loadingServices || !selectedServiceId}
          >
            {submitting ? (
              <ActivityIndicator color={COLORS.background} size="small" />
            ) : (
              <Text style={styles.confirmButtonText}>Confirm Booking</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl * 2,
  },
  title: {
    ...TYPOGRAPHY.h2,
    color: COLORS.gold,
    marginBottom: SPACING.xs,
  },
  hint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginBottom: SPACING.lg,
  },
  label: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    color: COLORS.text,
    fontSize: 16,
    marginBottom: SPACING.sm,
  },
  inputError: { borderColor: COLORS.danger },
  errorText: {
    ...TYPOGRAPHY.small,
    color: COLORS.danger,
    marginBottom: SPACING.md,
  },
  pickerButton: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  pickerText: { color: COLORS.text, fontSize: 16 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.md },
  loadingText: { color: COLORS.textMuted, ...TYPOGRAPHY.caption },

  serviceList: { gap: SPACING.sm, marginBottom: SPACING.md },
  serviceItem: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  serviceItemSelected: { borderColor: COLORS.goldMuted, backgroundColor: 'rgba(212, 175, 55, 0.08)' },
  serviceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: SPACING.sm },
  serviceName: { color: COLORS.text, ...TYPOGRAPHY.body, fontWeight: '700' },
  serviceNameSelected: { color: COLORS.gold },
  servicePrice: { color: COLORS.textMuted, ...TYPOGRAPHY.caption },
  servicePriceSelected: { color: COLORS.gold },

  confirmButton: {
    backgroundColor: COLORS.gold,
    paddingVertical: SPACING.md + 4,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  confirmButtonDisabled: { opacity: 0.7 },
  confirmButtonText: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
    color: COLORS.background,
  },
});
