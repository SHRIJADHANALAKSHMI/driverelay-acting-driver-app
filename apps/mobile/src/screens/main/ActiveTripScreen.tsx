import React, { useState, useEffect, useCallback } from 'react';
import * as Location from 'expo-location';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import { getSocket, disconnectSocket } from '../../lib/socket';
import { MapPin, Navigation, Camera as CameraIcon, Play, Square, CheckCircle, Phone, ShieldCheck, ChevronLeft } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { colors, spacing, radii, clayShadow } from '../../theme';
import { sharedStyles } from '../customer/CustomerScreens';
import { TripMapView } from '../../components/TripMapView';
import { useAuth } from '../../contexts/AuthContext';

export function ActiveTripScreen() {
  const [activeTrip, setActiveTrip] = useState<any>(null);
  const [inspection, setInspection] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [driverLocation, setDriverLocation] = useState<{ lat: number; lng: number } | null>(null);
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const paramBookingId = route.params?.bookingId;

  const fetchActiveTrip = useCallback(async () => {
    try {
      let res;
      if (paramBookingId) {
        res = await api.get(`/bookings/${paramBookingId}`);
      } else {
        res = await api.get('/bookings/active');
      }

      if (res?.data?.data) {
        setActiveTrip(res.data.data);

        // Check if there is an inspection for this trip
        if (['DRIVER_ASSIGNED', 'DRIVER_EN_ROUTE', 'DRIVER_ARRIVED', 'VEHICLE_HANDED_OVER'].includes(res.data.data.status)) {
          try {
            const inspRes = await api.get(`/inspections/by-booking/${res.data.data.id}/CUSTOMER_BEFORE_HANDOVER`).catch(() => null);
            if (inspRes?.data?.data) {
              setInspection(inspRes.data.data);
            }
          } catch { /* noop */ }
        }
      }
    } catch (err) {
      console.error('Error fetching active trip:', err);
    } finally {
      setLoading(false);
    }
  }, [paramBookingId]);

  useEffect(() => {
    fetchActiveTrip();
    const interval = setInterval(fetchActiveTrip, 6000);
    return () => clearInterval(interval);
  }, [fetchActiveTrip]);

  // Socket listener for live driver location updates
  useEffect(() => {
    let socketInstance: any = null;
    getSocket().then((s) => {
      socketInstance = s;
      s.on('location_updated', (data: any) => {
        if (data && data.lat && data.lng) {
          setDriverLocation({ lat: data.lat, lng: data.lng });
        }
      });
      s.on('trip_updated', () => {
        fetchActiveTrip();
      });
    }).catch(() => { });

    return () => {
      if (socketInstance) {
        socketInstance.off('location_updated');
        socketInstance.off('trip_updated');
      }
    };
  }, [fetchActiveTrip]);

  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;
    if (!user?.roles.includes('DRIVER') || !activeTrip) return;

    (async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted' || cancelled) return;
      const socket = await getSocket();
      subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 },
        (location) => {
          const { latitude: lat, longitude: lng, speed, heading } = location.coords;
          setDriverLocation({ lat, lng });
          socket.emit('driver_location_update', {
            bookingId: activeTrip.id,
            lat,
            lng,
            speed: speed ?? 0,
            heading: heading ?? 0,
          });
        },
      );
    })().catch((error) => console.error('Unable to start driver GPS tracking:', error));

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [activeTrip, user?.roles]);

  const handleCancelTrip = () => {
    if (!activeTrip) return;
    Alert.alert(
      'Cancel Trip',
      'Are you sure you want to cancel this booking?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.post(`/bookings/${activeTrip.id}/transition`, { toState: 'CANCELLED' });
              Alert.alert('Trip Cancelled', 'Your booking has been cancelled.');
              navigation.goBack();
            } catch (err: any) {
              Alert.alert('Error', err.response?.data?.error?.message || 'Could not cancel the trip.');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!activeTrip) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <ChevronLeft size={22} color={colors.onSurface} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Live Trip</Text>
          <View style={{ width: 38 }} />
        </View>
        <View style={[sharedStyles.emptyCard, { margin: 20 }]}>
          <Text style={sharedStyles.emptyTitle}>No active trip</Text>
          <Text style={sharedStyles.emptyText}>You do not have any ongoing trip right now.</Text>
          <TouchableOpacity style={[sharedStyles.primaryBtn, { marginTop: 16 }]} onPress={() => navigation.goBack()}>
            <Text style={sharedStyles.primaryBtnText}>Return to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const pLat = Number(activeTrip.pickupLat) || 13.0827;
  const pLng = Number(activeTrip.pickupLng) || 80.2707;
  const dLat = Number(activeTrip.destinationLat) || 13.0405;
  const dLng = Number(activeTrip.destinationLng) || 80.2337;

  return (
    <SafeAreaView style={styles.safe}>
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ChevronLeft size={22} color={colors.onSurface} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 8 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {activeTrip.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle Delivery' : 'Personal Driver'}
          </Text>
          <Text style={styles.headerSub}>ID: {activeTrip.id.substring(0, 8)}</Text>
        </View>
        <View style={styles.statusPill}>
          <Text style={styles.statusPillText} numberOfLines={1}>{activeTrip.status.replace(/_/g, ' ')}</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ── Interactive Map ──────────────────────────────────────────────── */}
        <TripMapView
          pickupLat={pLat}
          pickupLng={pLng}
          pickupAddress={activeTrip.pickupAddress}
          destinationLat={dLat}
          destinationLng={dLng}
          destinationAddress={activeTrip.destinationAddress}
          driverLat={driverLocation?.lat}
          driverLng={driverLocation?.lng}
          driverName={activeTrip.driverName || 'Driver'}
          height={210}
        />

        {/* ── Driver Profile Card ─────────────────────────────────────────── */}
        {activeTrip.driverId || activeTrip.driverName ? (
          <View style={[sharedStyles.clayCard, { marginBottom: 14 }]}>
            <View style={sharedStyles.row}>
              <View style={styles.driverAvatar}>
                <Text style={styles.driverAvatarText}>
                  {(activeTrip.driverName || 'D').charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[sharedStyles.cardTitle, { textTransform: 'capitalize' }]}>{activeTrip.driverName}</Text>
                <Text style={sharedStyles.mutedText}>
                  ⭐ {activeTrip.driverRating ? Number(activeTrip.driverRating).toFixed(1) : '5.0'} · Verified Driver
                </Text>
              </View>
              <TouchableOpacity
                style={styles.callBtn}
                onPress={() => Alert.alert('Contact Driver', `Connecting to driver at ${activeTrip.driverPhone || 'the driver contact details are not available yet'}`)}
              >
                <Phone size={16} color={colors.onPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={[sharedStyles.clayCard, { marginBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
            <ActivityIndicator size="small" color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={sharedStyles.cardTitle}>Matching with nearby drivers...</Text>
              <Text style={sharedStyles.mutedText}>We'll notify you as soon as a verified driver accepts.</Text>
            </View>
          </View>
        )}

        {/* ── Route Details ───────────────────────────────────────────────── */}
        <View style={[sharedStyles.clayCard, { marginBottom: 14 }]}>
          <Text style={[sharedStyles.cardTitle, { marginBottom: 12 }]}>Trip Details</Text>
          <View style={sharedStyles.routeRow}>
            <MapPin size={16} color={colors.primary} strokeWidth={2.5} />
            <View style={{ flex: 1 }}>
              <Text style={styles.locationLabel}>Pickup</Text>
              <Text style={sharedStyles.cardTitle}>{activeTrip.pickupAddress}</Text>
            </View>
          </View>
          {activeTrip.vehicleLabel && (
            <Text style={[sharedStyles.mutedText, { marginTop: 12 }]}>Vehicle: {activeTrip.vehicleLabel}</Text>
          )}

          <View style={styles.routeDivider} />
          <View style={sharedStyles.routeRow}>
            <Navigation size={16} color={colors.danger} strokeWidth={2.5} />
            <View style={{ flex: 1 }}>
              <Text style={styles.locationLabel}>Destination</Text>
              <Text style={sharedStyles.cardTitle}>{activeTrip.destinationAddress}</Text>
            </View>
          </View>

          {activeTrip.estimatedPrice && (
            <View style={styles.priceRow}>
              <Text style={sharedStyles.mutedText}>Estimated Fare</Text>
              <Text style={styles.priceText}>₹{activeTrip.estimatedPrice}</Text>
            </View>
          )}
        </View>

        {/* ── AI Vehicle Inspection Button ─────────────────────────────────── */}
        <View style={[sharedStyles.clayCard, { marginBottom: 14 }]}>
          <View style={sharedStyles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={sharedStyles.cardTitle}>AI Vehicle Inspection</Text>
              <Text style={sharedStyles.mutedText}>
                {inspection?.isComplete ? '✓ Initial inspection completed' : 'Pre-trip photos to protect your vehicle'}
              </Text>
            </View>
            <ShieldCheck size={24} color={inspection?.isComplete ? colors.success : colors.primary} />
          </View>

          {/* Photo progress */}
          {!inspection?.isComplete && (
            <View style={styles.inspProgressRow}>
              <CameraIcon size={13} color={colors.onSurfaceVariant} />
              <Text style={styles.inspProgressText}>
                {inspection?.photos?.length ?? 0} / 13 photos captured
              </Text>
            </View>
          )}

          {inspection?.isComplete ? (
            <View style={styles.inspDoneRow}>
              <Text style={styles.inspDoneText}>✅ Inspection complete — vehicle condition recorded</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[sharedStyles.primaryBtn, { marginTop: 12 }]}
              onPress={() => navigation.navigate('Inspection', {
                bookingId: activeTrip.id,
                stage: 'CUSTOMER_BEFORE_HANDOVER',
                vehicleType: activeTrip.vehicleType || 'CAR',
              })}
              activeOpacity={0.85}
            >
              <CameraIcon size={16} color={colors.onPrimary} />
              <Text style={sharedStyles.primaryBtnText}>Open Camera Inspection</Text>
            </TouchableOpacity>
          )}
        </View>

        {user?.roles.includes('DRIVER') && (
          <View style={[sharedStyles.clayCard, { marginBottom: 20 }]}>
            <Text style={styles.locationLabel}>Live GPS</Text>
            <Text style={sharedStyles.mutedText}>
              {driverLocation ? 'Your device location is being shared for this active trip.' : 'Waiting for foreground location permission and a GPS fix.'}
            </Text>
          </View>
        )}

        {/* Cancel button */}
        {['REQUESTED', 'SEARCHING_DRIVER', 'DRIVER_ASSIGNED'].includes(activeTrip.status) && (
          <TouchableOpacity style={styles.cancelBtn} onPress={handleCancelTrip}>
            <Text style={styles.cancelBtnText}>Cancel Booking</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // ── Header ───────────────────────────────────────────────────────────────
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.xl, paddingVertical: spacing.md,
    backgroundColor: colors.surfaceContainerLowest,
    ...clayShadow.raised,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.onSurface },
  headerSub: { fontSize: 11, color: colors.onSurfaceVariant, fontWeight: '600' },

  // Status pill — constrained, never bleeds into system status bar
  statusPill: {
    backgroundColor: colors.accentLight,
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: radii.full,
    maxWidth: 130,
  },
  statusPillText: {
    fontSize: 9, fontWeight: '700', color: colors.primary,
    textTransform: 'uppercase', letterSpacing: 0.3,
  },

  scroll: { flex: 1 },
  content: { padding: spacing.xl },

  // ── Driver card ─────────────────────────────────────────────────────────
  driverAvatar: {
    width: 40, height: 40, borderRadius: radii.full,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
    marginRight: 10,
  },
  driverAvatarText: { color: colors.onPrimary, fontSize: 16, fontWeight: '800' },
  callBtn: {
    width: 38, height: 38, borderRadius: radii.full,
    backgroundColor: colors.warning, alignItems: 'center', justifyContent: 'center',
  },

  // ── Location labels ─────────────────────────────────────────────────────
  locationLabel: {
    fontSize: 10, fontWeight: '700', color: colors.onSurfaceVariant,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  routeDivider: {
    height: 1, backgroundColor: colors.surfaceContainerHigh,
    marginVertical: 10, marginLeft: 24,
  },
  priceRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 12, paddingTop: 10, borderTopWidth: 1,
    borderTopColor: colors.surfaceContainerHigh,
  },
  priceText: { fontSize: 17, fontWeight: '800', color: colors.primary },

  // ── Inspection card ─────────────────────────────────────────────────────
  inspProgressRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 8, padding: 8,
    backgroundColor: colors.surfaceContainerHigh, borderRadius: radii.sm,
  },
  inspProgressText: { fontSize: 11, color: colors.onSurfaceVariant, fontWeight: '600' },
  inspDoneRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 10, padding: 10,
    backgroundColor: colors.successLight, borderRadius: radii.sm,
  },
  inspDoneText: { fontSize: 11, color: colors.success, fontWeight: '700', flex: 1 },

  cancelBtn: {
    paddingVertical: 14, alignItems: 'center',
    borderRadius: radii.full, backgroundColor: colors.surfaceContainerHigh,
    marginBottom: 8,
  },
  cancelBtnText: { color: colors.danger, fontWeight: '700', fontSize: 14 },
});
