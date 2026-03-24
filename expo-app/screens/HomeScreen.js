import { StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBookings } from '../context/BookingsContext';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../theme';

export default function HomeScreen({ navigation }) {
  const { bookings } = useBookings();
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.hero}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>PREMIUM CUTS</Text>
        </View>
        <Text style={styles.title}>IFCDC</Text>
        <Text style={styles.titleAccent}>BARBERS</Text>
        <Text style={styles.subtitle}>Book. Cut. Repeat.</Text>
      </View>
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.primaryBtnPressed]}
          onPress={() => navigation.navigate('Booking')}
        >
          <Text style={styles.primaryBtnText}>Book Appointment</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.secondaryBtn, pressed && styles.secondaryBtnPressed]}
          onPress={() => navigation.navigate('Appointments')}
        >
          <Text style={styles.secondaryBtnText}>View Appointments</Text>
          {bookings?.length > 0 && (
            <View style={styles.badgeCount}>
              <Text style={styles.badgeCountText}>{bookings.length}</Text>
            </View>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'space-between',
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: COLORS.goldDim,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    marginBottom: SPACING.lg,
  },
  badgeText: {
    ...TYPOGRAPHY.small,
    color: COLORS.gold,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.text,
    letterSpacing: 4,
  },
  titleAccent: {
    ...TYPOGRAPHY.h1,
    color: COLORS.gold,
    letterSpacing: 6,
    marginTop: -4,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textMuted,
    marginTop: SPACING.md,
    letterSpacing: 1,
  },
  actions: {
    paddingBottom: SPACING.xl,
    gap: SPACING.md,
  },
  primaryBtn: {
    backgroundColor: COLORS.gold,
    paddingVertical: SPACING.md + 4,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  primaryBtnPressed: { opacity: 0.9 },
  primaryBtnText: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
    color: COLORS.background,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.goldMuted,
  },
  secondaryBtnPressed: { opacity: 0.8 },
  secondaryBtnText: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    color: COLORS.gold,
  },
  badgeCount: {
    marginLeft: SPACING.sm,
    backgroundColor: COLORS.gold,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCountText: {
    ...TYPOGRAPHY.small,
    fontWeight: '700',
    color: COLORS.background,
  },
});
