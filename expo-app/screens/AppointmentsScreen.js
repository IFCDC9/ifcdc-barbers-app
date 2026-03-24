import { StyleSheet, Text, View, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBookings } from '../context/BookingsContext';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../theme';

export default function AppointmentsScreen() {
  const { bookings, deleteBooking, loaded, syncing, syncError } = useBookings();

  const formatDate = (d) => {
    if (d instanceof Date) return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    if (typeof d === 'string') return new Date(d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    return String(d);
  };

  const formatTime = (t) => {
    if (t instanceof Date) return t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (typeof t === 'string') return new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return String(t);
  };

  const handleDelete = (item) => {
    if (item.synced) {
      Alert.alert('Already synced', 'To cancel appointments on the server, sign in with an account that has permissions.');
      return;
    }
    Alert.alert(
      'Remove appointment?',
      `${item.barberName}\n${formatDate(item.date)} at ${formatTime(item.time)}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => deleteBooking(item.id) },
      ]
    );
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <View style={styles.dateBadge}>
          <Text style={styles.dateDay}>
            {item.date instanceof Date ? item.date.getDate() : new Date(item.date).getDate()}
          </Text>
          <Text style={styles.dateMonth}>
            {item.date instanceof Date
              ? item.date.toLocaleDateString(undefined, { month: 'short' })
              : new Date(item.date).toLocaleDateString(undefined, { month: 'short' })}
          </Text>
        </View>
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.barberName}>{item.barberName || 'No barber'}</Text>
        <Text style={styles.detail}>{formatDate(item.date)}</Text>
        <Text style={styles.timeText}>{formatTime(item.time)}</Text>
      </View>
      <TouchableOpacity
        style={styles.deleteBtn}
        onPress={() => handleDelete(item)}
        activeOpacity={0.7}
        disabled={item.synced}
      >
        <Text style={[styles.deleteBtnText, item.synced && { opacity: 0.6 }]}>
          {item.synced ? 'Synced' : 'Remove'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  if (!loaded) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]} edges={['bottom']}>
        <ActivityIndicator size="large" color={COLORS.gold} />
        <Text style={styles.loadingText}>Loading appointments...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Appointments</Text>
        <Text style={styles.headerCount}>{bookings.length} total</Text>
      </View>
      {syncing && (
        <View style={styles.syncRow}>
          <ActivityIndicator size="small" color={COLORS.gold} />
          <Text style={styles.syncText}>Syncing appointments...</Text>
        </View>
      )}
      {!syncing && syncError && (
        <View style={styles.syncErrorRow}>
          <Text style={styles.syncErrorText}>{syncError}</Text>
        </View>
      )}
      <FlatList
        data={bookings}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyTitle}>No appointments yet</Text>
            <Text style={styles.emptyText}>
              Book your first cut from the home screen
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  headerTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
  },
  headerCount: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  loadingText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textMuted,
    marginTop: SPACING.md,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  syncText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  syncErrorRow: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  syncErrorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.danger,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl * 2,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  cardLeft: { marginRight: SPACING.md },
  dateBadge: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.goldDim,
    borderWidth: 1,
    borderColor: COLORS.goldMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDay: {
    ...TYPOGRAPHY.h3,
    color: COLORS.gold,
    lineHeight: 20,
  },
  dateMonth: {
    ...TYPOGRAPHY.small,
    color: COLORS.gold,
  },
  cardContent: { flex: 1 },
  barberName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.gold,
    marginBottom: 4,
  },
  detail: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  timeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text,
    marginTop: 2,
  },
  deleteBtn: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.dangerMuted,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  deleteBtnText: {
    ...TYPOGRAPHY.small,
    fontWeight: '600',
    color: COLORS.danger,
  },
  empty: {
    alignItems: 'center',
    paddingTop: SPACING.xl * 2,
  },
  emptyIcon: { fontSize: 48, marginBottom: SPACING.md },
  emptyTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textMuted,
    marginBottom: SPACING.sm,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textDim,
    textAlign: 'center',
  },
});
