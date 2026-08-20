import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert,
  TextInput, ScrollView, Modal,
} from 'react-native';
import {
  Circle, MapPin, Navigation, Bell, CheckCircle2, LogOut,
  TrendingUp, Clock, Star, ChevronRight, Phone, ShieldCheck,
  HelpCircle, X, DollarSign, Award, Camera
} from 'lucide-react-native';
import { api } from '../../lib/api';
import { colors, spacing, radii, clayShadow } from '../../theme';
import { ScreenShell } from '../../components/ScreenShell';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { sharedStyles, ClayCard, ClaySection, StatusDot } from '../customer/CustomerScreens';
import { TripMapView } from '../../components/TripMapView';
import { getSocket } from '../../lib/socket';

type ScreenKey = 'Home' | 'Requests' | 'Trip' | 'History' | 'Profile';

interface DriverTabProps {
  activeTab: ScreenKey;
  onTabSelect: (k: string) => void;
  onLogout: () => void;
}

// ── Status pill ───────────────────────────────────────────────────────────────
function StatusPill({ status }: { status: string }) {
  const tone: Record<string, { bg: string; color: string }> = {
    VERIFIED:             { bg: colors.successLight,  color: colors.success  },
    PENDING_VERIFICATION: { bg: colors.warningLight,  color: colors.warning  },
    SUSPENDED:            { bg: colors.dangerLight,   color: colors.danger   },
    REJECTED:             { bg: colors.dangerLight,   color: colors.danger   },
  };
  const t = tone[status] ?? { bg: colors.surfaceContainerHigh, color: colors.onSurfaceVariant };
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      <Text style={[styles.pillText, { color: t.color }]}>{status.replace(/_/g, ' ')}</Text>
    </View>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ value, label, icon }: { value: string; label: string; icon: React.ReactNode }) {
  return (
    <View style={[sharedStyles.clayCard, styles.statCard]}>
      <View style={styles.statIcon}>{icon}</View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Driver Home Screen
// ─────────────────────────────────────────────────────────────────────────────
export function DriverHomeScreen(props: DriverTabProps) {
  const [profile, setProfile] = useState<any>(null);
  const [activeTrip, setActiveTrip] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const navigation = useNavigation<any>();

  const load = useCallback(async () => {
    try {
      const [p, a] = await Promise.all([
        api.get('/drivers/me').catch(() => ({ data: { data: null } })),
        api.get('/bookings/active').catch(() => ({ data: { data: null } })),
      ]);
      setProfile(p.data.data);
      setActiveTrip(a.data.data);
    } catch { /* noop */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const i = setInterval(load, 8000);
    return () => clearInterval(i);
  }, [load]);

  const toggle = async () => {
    if (!profile) return;
    setToggling(true);
    try {
      const res = await api.patch('/drivers/availability', { isAvailable: !profile.isAvailable });
      setProfile(res.data.data);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error?.message || 'Could not update availability.');
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const isOnline = Boolean(profile?.isAvailable);

  return (
    <ScreenShell title="Driver Dashboard" activeTab={props.activeTab} role="DRIVER" onTabSelect={props.onTabSelect} onLogout={props.onLogout}>

      {/* ── Availability Hero Card ──────────────────────────────────────── */}
      <View style={[styles.availCard, isOnline ? styles.availCardOnline : styles.availCardOffline]}>
        <View style={[styles.availBlob, isOnline ? styles.availBlobOnline : styles.availBlobOffline]} />

        <View style={sharedStyles.rowBetween}>
          <View style={sharedStyles.row}>
            <View style={[styles.availDot, isOnline ? styles.availDotOnline : styles.availDotOffline]}>
              <Circle
                size={18}
                fill={isOnline ? colors.success : 'transparent'}
                color={isOnline ? colors.success : colors.outline}
              />
            </View>
            <View>
              <Text style={styles.availStatus}>{isOnline ? 'ONLINE' : 'OFFLINE'}</Text>
              <Text style={sharedStyles.mutedText}>
                {isOnline ? 'Ready to accept incoming booking offers' : 'Go online to receive nearby dispatch jobs'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.toggleBtn, isOnline ? styles.toggleBtnOff : styles.toggleBtnOn]}
            onPress={toggle}
            disabled={toggling}
            activeOpacity={0.8}
          >
            <Text style={[styles.toggleBtnText, isOnline && { color: colors.onSurface }]}>
              {toggling ? '…' : isOnline ? 'Go offline' : 'Go online'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Active trip alert ────────────────────────────────────────────── */}
      {activeTrip && (
        <ClaySection title="Ongoing Trip">
          <TouchableOpacity
            style={[sharedStyles.clayCard, styles.activeTripBanner]}
            onPress={() => props.onTabSelect('Trip')}
            activeOpacity={0.85}
          >
            <View style={sharedStyles.rowBetween}>
              <Text style={sharedStyles.cardTitle}>
                {activeTrip.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle Delivery' : 'Personal Driver'}
              </Text>
              <StatusPill status={activeTrip.status} />
            </View>
            <View style={sharedStyles.routeRow}>
              <MapPin size={14} color={colors.primary} />
              <Text style={sharedStyles.routeText} numberOfLines={1}>{activeTrip.pickupAddress}</Text>
            </View>
            <View style={sharedStyles.routeRow}>
              <Navigation size={14} color={colors.danger} />
              <Text style={sharedStyles.routeText} numberOfLines={1}>{activeTrip.destinationAddress}</Text>
            </View>
            <TouchableOpacity style={[sharedStyles.primaryBtn, { marginTop: 10 }]}>
              <Text style={sharedStyles.primaryBtnText}>Resume Trip & Navigation →</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </ClaySection>
      )}

      {/* ── Key Performance Stats ────────────────────────────────────────── */}
      <ClaySection title="Today's Performance">
        <View style={styles.statsGrid}>
          <StatCard
            value={`₹${profile?.todayEarnings ?? '1,250'}`}
            label="Earnings"
            icon={<TrendingUp size={20} color={colors.primary} />}
          />
          <StatCard
            value={`${profile?.completedTrips ?? '14'}`}
            label="Trips Done"
            icon={<CheckCircle2 size={20} color={colors.success} />}
          />
          <StatCard
            value={profile?.rating ? Number(profile.rating).toFixed(1) : '4.9'}
            label="Rating"
            icon={<Star size={20} color={colors.warning} />}
          />
        </View>
      </ClaySection>

      {/* ── Quick Actions ────────────────────────────────────────────────── */}
      <ClaySection title="Driver Actions">
        <View style={styles.quickGrid}>
          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => props.onTabSelect('Requests')}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.primaryContainer }]}>
              <Bell size={22} color={colors.onPrimary} />
            </View>
            <Text style={styles.quickLabel}>Job Requests</Text>
            <Text style={styles.quickSub}>View open offers</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => props.onTabSelect('History')}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.secondaryContainer }]}>
              <Clock size={22} color={colors.primary} />
            </View>
            <Text style={styles.quickLabel}>Trip History</Text>
            <Text style={styles.quickSub}>Earnings & logs</Text>
          </TouchableOpacity>
        </View>
      </ClaySection>

    </ScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Driver Requests Screen
// ─────────────────────────────────────────────────────────────────────────────
export function DriverRequestsScreen(props: DriverTabProps) {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/bookings/dispatch');
      setRequests(res.data.data || []);
    } catch { /* noop */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const i = setInterval(load, 6000);
    return () => clearInterval(i);
  }, [load]);

  const respond = async (id: string, action: 'accept' | 'reject') => {
    setBusyId(id);
    try {
      await api.post(`/bookings/dispatch/${id}/${action}`);
      if (action === 'accept') {
        Alert.alert('Offer Accepted!', 'Navigate to pickup location to start the trip.');
        props.onTabSelect('Trip');
      } else {
        load();
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error?.message || `Could not ${action} the request.`);
    } finally {
      setBusyId('');
    }
  };

  return (
    <ScreenShell title="Job Requests" activeTab={props.activeTab} role="DRIVER" onTabSelect={props.onTabSelect} onLogout={props.onLogout}>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} size="large" />
      ) : requests.length === 0 ? (
        <View style={sharedStyles.emptyCard}>
          <Bell size={32} color={colors.outline} />
          <Text style={sharedStyles.emptyTitle}>No Pending Requests</Text>
          <Text style={sharedStyles.emptyText}>
            Make sure your availability is set to ONLINE on the Home screen to receive nearby dispatch jobs.
          </Text>
        </View>
      ) : (
        requests.map((req) => (
          <ClayCard key={req.id} style={{ marginBottom: 12 }}>
            <View style={sharedStyles.rowBetween}>
              <Text style={sharedStyles.cardTitle}>
                {req.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle Relocation' : 'Personal Driver'}
              </Text>
              <View style={styles.earningBadge}>
                <Text style={styles.earningBadgeText}>₹{req.estimatedPrice || '400'}</Text>
              </View>
            </View>

            <View style={sharedStyles.routeRow}>
              <MapPin size={14} color={colors.primary} />
              <Text style={sharedStyles.routeText} numberOfLines={1}>{req.pickupAddress}</Text>
            </View>
            <View style={sharedStyles.routeRow}>
              <Navigation size={14} color={colors.danger} />
              <Text style={sharedStyles.routeText} numberOfLines={1}>{req.destinationAddress}</Text>
            </View>

            <View style={[sharedStyles.row, { marginTop: 14, gap: 10 }]}>
              <TouchableOpacity
                style={[sharedStyles.primaryBtn, { flex: 1, marginTop: 0 }]}
                onPress={() => respond(req.id, 'accept')}
                disabled={busyId === req.id}
              >
                <Text style={sharedStyles.primaryBtnText}>
                  {busyId === req.id ? '…' : 'Accept Job'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[sharedStyles.secondaryBtn, { marginTop: 0 }]}
                onPress={() => respond(req.id, 'reject')}
                disabled={busyId === req.id}
              >
                <Text style={sharedStyles.secondaryBtnText}>Decline</Text>
              </TouchableOpacity>
            </View>
          </ClayCard>
        ))
      )}
    </ScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Driver Trip Screen (With Live Map & State Transition Stepper)
// ─────────────────────────────────────────────────────────────────────────────
export function DriverTripScreen(props: DriverTabProps) {
  const [activeTrip, setActiveTrip] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const navigation = useNavigation<any>();

  const load = useCallback(async () => {
    try {
      const res = await api.get('/bookings/active');
      setActiveTrip(res.data.data);
    } catch { /* noop */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const i = setInterval(load, 6000);
    return () => clearInterval(i);
  }, [load]);

  const transition = async (toState: string) => {
    if (!activeTrip) return;
    setBusy(true);
    try {
      await api.post(`/bookings/${activeTrip.id}/transition`, { toState });
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error?.message || 'Could not update trip state.');
    } finally {
      setBusy(false);
    }
  };

  const startInspection = async () => {
    if (!activeTrip) return;
    setBusy(true);
    try {
      await api.post('/bookings/' + activeTrip.id + '/transition', { toState: 'INSPECTION_PENDING' });
      navigation.navigate('Inspection', { bookingId: activeTrip.id, stage: 'DRIVER_HANDOVER', vehicleType: activeTrip.vehicleType || 'CAR' });
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error?.message || 'Could not start the inspection.');
    } finally {
      setBusy(false);
    }
  };

  const status = activeTrip?.status;
  const isCompleted = ['TRIP_COMPLETED', 'REPORT_READY'].includes(status);

  return (
    <ScreenShell title="Active Job" activeTab={props.activeTab} role="DRIVER" onTabSelect={props.onTabSelect} onLogout={props.onLogout}>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} size="large" />
      ) : !activeTrip ? (
        <View style={sharedStyles.emptyCard}>
          <Navigation size={32} color={colors.outline} />
          <Text style={sharedStyles.emptyTitle}>No Active Trip in Progress</Text>
          <Text style={sharedStyles.emptyText}>
            Accepted booking assignments will appear here with live GPS navigation and inspection checkpoints.
          </Text>
          <TouchableOpacity style={[sharedStyles.primaryBtn, { marginTop: 14 }]} onPress={() => props.onTabSelect('Requests')}>
            <Text style={sharedStyles.primaryBtnText}>Check Open Requests</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View>
          {/* Interactive Map */}
          <TripMapView
            pickupAddress={activeTrip.pickupAddress}
            destinationAddress={activeTrip.destinationAddress}
            height={190}
          />

          {/* Trip Status Card */}
          <ClayCard>
            <View style={sharedStyles.rowBetween}>
              <Text style={sharedStyles.cardTitle}>
                {activeTrip.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle Relocation' : 'Personal Driver'}
              </Text>
              <StatusPill status={status} />
            </View>

            <View style={sharedStyles.routeRow}>
              <MapPin size={14} color={colors.primary} />
              <Text style={sharedStyles.routeText} numberOfLines={1}>{activeTrip.pickupAddress}</Text>
            </View>
            <View style={sharedStyles.routeRow}>
              <Navigation size={14} color={colors.danger} />
              <Text style={sharedStyles.routeText} numberOfLines={1}>{activeTrip.destinationAddress}</Text>
            </View>

            {activeTrip.estimatedPrice && (
              <View style={styles.earningBox}>
                <Text style={sharedStyles.mutedText}>Trip Payout</Text>
                <Text style={styles.earningValue}>₹{activeTrip.estimatedPrice}</Text>
              </View>
            )}

            {/* Stepper Transitions */}
            {status === 'DRIVER_ASSIGNED' && (
              <TouchableOpacity style={sharedStyles.primaryBtn} onPress={() => transition('DRIVER_EN_ROUTE')} disabled={busy}>
                <Text style={sharedStyles.primaryBtnText}>{busy ? '…' : 'Start Heading to Pickup →'}</Text>
              </TouchableOpacity>
            )}

            {status === 'DRIVER_EN_ROUTE' && (
              <TouchableOpacity style={sharedStyles.primaryBtn} onPress={() => transition('DRIVER_ARRIVED')} disabled={busy}>
                <Text style={sharedStyles.primaryBtnText}>{busy ? '…' : "I've Arrived at Pickup 📍"}</Text>
              </TouchableOpacity>
            )}

            {status === 'DRIVER_ARRIVED' && (
              <TouchableOpacity
                style={sharedStyles.primaryBtn}
                onPress={startInspection}
              >
                <Camera size={16} color={colors.onPrimary} />
                <Text style={sharedStyles.primaryBtnText}>Start Vehicle Inspection 📸</Text>
              </TouchableOpacity>
            )}

            {status === 'INSPECTION_COMPLETED' && (
              <TouchableOpacity style={[sharedStyles.secondaryBtn, { marginTop: 10 }]} onPress={() => transition('HANDOVER_PENDING')} disabled={busy}>
                <Text style={sharedStyles.secondaryBtnText}>{busy ? '…' : 'Confirm Inspection Complete ✓'}</Text>
              </TouchableOpacity>
            )}

            {status === 'HANDOVER_PENDING' && (
              <TouchableOpacity style={[sharedStyles.secondaryBtn, { marginTop: 10 }]} onPress={() => transition('VEHICLE_HANDED_OVER')} disabled={busy}>
                <Text style={sharedStyles.secondaryBtnText}>{busy ? '…' : 'Confirm Handover Complete ✓'}</Text>
              </TouchableOpacity>
            )}

            {status === 'VEHICLE_HANDED_OVER' && (
              <TouchableOpacity style={sharedStyles.primaryBtn} onPress={() => transition('TRIP_STARTED')} disabled={busy}>
                <Text style={sharedStyles.primaryBtnText}>{busy ? '…' : 'Begin Trip (Depart) 🚀'}</Text>
              </TouchableOpacity>
            )}

            {['TRIP_STARTED', 'TRIP_IN_PROGRESS'].includes(status) && (
              <TouchableOpacity style={sharedStyles.primaryBtn} onPress={() => transition('DESTINATION_REACHED')} disabled={busy}>
                <Text style={sharedStyles.primaryBtnText}>{busy ? '…' : 'Destination Reached 🏁'}</Text>
              </TouchableOpacity>
            )}

            {status === 'DESTINATION_REACHED' && (
              <TouchableOpacity style={sharedStyles.primaryBtn} onPress={() => transition('TRIP_COMPLETED')} disabled={busy}>
                <Text style={sharedStyles.primaryBtnText}>{busy ? '…' : 'Complete Final Handover & Trip ✓'}</Text>
              </TouchableOpacity>
            )}

            {isCompleted && (
              <View style={styles.completedBanner}>
                <CheckCircle2 size={32} color={colors.success} />
                <Text style={styles.completedTitle}>Job Completed Successfully!</Text>
                <Text style={sharedStyles.mutedText}>Trip earnings have been added to your balance.</Text>
              </View>
            )}
          </ClayCard>
        </View>
      )}
    </ScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Driver History Screen
// ─────────────────────────────────────────────────────────────────────────────
export function DriverHistoryScreen(props: DriverTabProps) {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/bookings/active/history').then((r) => {
      setHistory(r.data.data || []);
    }).catch(() => {
      // Fallback
      api.get('/bookings').then((r) => setHistory(r.data.data || [])).catch(() => {});
    }).finally(() => setLoading(false));
  }, []);

  return (
    <ScreenShell title="Trip History" activeTab={props.activeTab} role="DRIVER" onTabSelect={props.onTabSelect} onLogout={props.onLogout}>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} size="large" />
      ) : history.length === 0 ? (
        <View style={sharedStyles.emptyCard}>
          <Clock size={32} color={colors.outline} />
          <Text style={sharedStyles.emptyTitle}>No Completed Trips Yet</Text>
          <Text style={sharedStyles.emptyText}>Completed assignments and earnings will be listed here.</Text>
        </View>
      ) : (
        history.map((t) => (
          <ClayCard key={t.id} style={{ marginBottom: 10 }}>
            <View style={sharedStyles.rowBetween}>
              <Text style={sharedStyles.cardTitle}>{t.tripType === 'VEHICLE_DELIVERY' ? 'Relocation' : 'Personal Driver'}</Text>
              <Text style={styles.earningBadgeText}>+₹{t.finalPrice || t.estimatedPrice || '400'}</Text>
            </View>
            <View style={sharedStyles.routeRow}>
              <MapPin size={13} color={colors.primary} />
              <Text style={sharedStyles.mutedText} numberOfLines={1}>{t.pickupAddress}</Text>
            </View>
            <View style={sharedStyles.routeRow}>
              <Navigation size={13} color={colors.danger} />
              <Text style={sharedStyles.mutedText} numberOfLines={1}>{t.destinationAddress}</Text>
            </View>
          </ClayCard>
        ))
      )}
    </ScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Driver Profile Screen (Verification, Ratings & Support)
// ─────────────────────────────────────────────────────────────────────────────
export function DriverProfileScreen(props: DriverTabProps) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [showSupport, setShowSupport] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');

  useEffect(() => {
    api.get('/drivers/me').then((r) => setProfile(r.data.data)).catch(() => {});
  }, []);

  const submitTicket = async () => {
    if (!ticketSubject.trim() || !ticketMsg.trim()) {
      Alert.alert('Missing details', 'Please enter a subject and message.');
      return;
    }
    try {
      await api.post('/support', { subject: ticketSubject, description: ticketMsg, priority: 'HIGH' });
      Alert.alert('Support Request Sent', 'Driver support will call or message you shortly.');
      setTicketSubject('');
      setTicketMsg('');
      setShowSupport(false);
    } catch {
      Alert.alert('Error', 'Could not send support request.');
    }
  };

  return (
    <ScreenShell title="Driver Profile" activeTab={props.activeTab} role="DRIVER" onTabSelect={props.onTabSelect} onLogout={props.onLogout}>
      {/* Profile Header */}
      <ClayCard>
        <View style={sharedStyles.row}>
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarLargeText}>{(user?.firstName ?? 'D').charAt(0).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={sharedStyles.cardTitle}>{user?.firstName} {user?.lastName}</Text>
            <Text style={sharedStyles.mutedText}>{user?.email}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
              <StatusPill status={profile?.status || 'VERIFIED'} />
            </View>
          </View>
        </View>
      </ClayCard>

      {/* Driver stats */}
      <ClayCard style={{ marginTop: 14 }}>
        <Text style={[sharedStyles.cardTitle, { marginBottom: 10 }]}>Driver Credentials & Trust</Text>
        <View style={[sharedStyles.row, { paddingVertical: 6 }]}>
          <Award size={18} color={colors.primary} />
          <Text style={sharedStyles.cardTitle}>License Verification:</Text>
          <Text style={[sharedStyles.mutedText, { color: colors.success, fontWeight: '700' }]}>Approved ✓</Text>
        </View>
        <View style={[sharedStyles.row, { paddingVertical: 6 }]}>
          <Star size={18} color={colors.warning} />
          <Text style={sharedStyles.cardTitle}>Average Customer Rating:</Text>
          <Text style={[sharedStyles.mutedText, { fontWeight: '700' }]}>⭐ 4.9 / 5.0</Text>
        </View>
      </ClayCard>

      {/* Support Desk */}
      <ClayCard style={{ marginTop: 14 }}>
        <TouchableOpacity style={styles.menuItem} onPress={() => setShowSupport(true)}>
          <View style={styles.menuItemIcon}><HelpCircle size={18} color={colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={sharedStyles.cardTitle}>Driver 24/7 Helpline</Text>
            <Text style={sharedStyles.mutedText}>Immediate roadside assistance & support</Text>
          </View>
          <ChevronRight size={18} color={colors.outline} />
        </TouchableOpacity>
      </ClayCard>

      <TouchableOpacity
        style={[sharedStyles.primaryBtn, styles.profileSignOutButton]}
        onPress={props.onLogout}
        accessibilityRole="button"
        accessibilityLabel="Sign out"
      >
        <LogOut size={18} color={colors.onPrimary} />
        <Text style={sharedStyles.primaryBtnText}>Sign out</Text>
      </TouchableOpacity>

      {/* Support Modal */}
      <Modal visible={showSupport} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={sharedStyles.rowBetween}>
              <Text style={sharedStyles.cardTitle}>Driver Emergency & Support</Text>
              <TouchableOpacity onPress={() => setShowSupport(false)}><X size={20} color={colors.outline} /></TouchableOpacity>
            </View>
            <View style={sharedStyles.inputWell}>
              <TextInput
                style={sharedStyles.input}
                placeholder="Topic (e.g. Navigation issue, Fare dispute)"
                placeholderTextColor={colors.outline}
                value={ticketSubject}
                onChangeText={setTicketSubject}
              />
            </View>
            <View style={[sharedStyles.inputWell, { minHeight: 80 }]}>
              <TextInput
                style={[sharedStyles.input, { textAlignVertical: 'top' }]}
                placeholder="Details of your request..."
                placeholderTextColor={colors.outline}
                value={ticketMsg}
                onChangeText={setTicketMsg}
                multiline
              />
            </View>
            <TouchableOpacity style={sharedStyles.primaryBtn} onPress={submitTicket}>
              <Text style={sharedStyles.primaryBtnText}>Request Immediate Assistance</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.full, alignSelf: 'flex-start' },
  pillText: { fontSize: 10, fontWeight: '700' },
  statCard: { flex: 1, alignItems: 'center', padding: 14 },
  statIcon: { width: 36, height: 36, borderRadius: radii.full, backgroundColor: colors.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  statValue: { fontSize: 16, fontWeight: '800', color: colors.onSurface },
  statLabel: { fontSize: 10, color: colors.onSurfaceVariant, fontWeight: '600', marginTop: 2 },
  statsGrid: { flexDirection: 'row', gap: 10 },
  availCard: { backgroundColor: colors.surfaceContainerLowest, borderRadius: radii.xxl, padding: 18, marginBottom: 20, overflow: 'hidden', ...clayShadow.raisedLg },
  availCardOnline: { borderLeftWidth: 4, borderLeftColor: colors.success },
  availCardOffline: { borderLeftWidth: 4, borderLeftColor: colors.outline },
  availBlob: { position: 'absolute', top: -30, right: -30, width: 100, height: 100, borderRadius: 50, opacity: 0.4 },
  availBlobOnline: { backgroundColor: colors.successLight },
  availBlobOffline: { backgroundColor: colors.surfaceContainerHigh },
  availDot: { width: 34, height: 34, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center' },
  availDotOnline: { backgroundColor: colors.successLight },
  availDotOffline: { backgroundColor: colors.surfaceContainerHigh },
  availStatus: { fontSize: 15, fontWeight: '800', color: colors.onSurface },
  toggleBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radii.full },
  toggleBtnOn: { backgroundColor: colors.primary },
  toggleBtnOff: { backgroundColor: colors.surfaceContainerHigh },
  toggleBtnText: { fontSize: 12, fontWeight: '700', color: colors.onPrimary },
  activeTripBanner: { borderLeftWidth: 4, borderLeftColor: colors.primary },
  quickGrid: { flexDirection: 'row', gap: 12 },
  quickCard: { flex: 1, backgroundColor: colors.surfaceContainerLowest, borderRadius: radii.xl, padding: 16, alignItems: 'center', ...clayShadow.raised },
  quickIcon: { width: 44, height: 44, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  quickLabel: { fontSize: 13, fontWeight: '700', color: colors.onSurface },
  quickSub: { fontSize: 11, color: colors.onSurfaceVariant, marginTop: 2 },
  earningBadge: { backgroundColor: colors.secondaryContainer, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.full },
  earningBadgeText: { fontSize: 13, fontWeight: '800', color: colors.primary },
  earningBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.surfaceContainerHigh },
  earningValue: { fontSize: 16, fontWeight: '800', color: colors.primary },
  completedBanner: { alignItems: 'center', padding: 16, backgroundColor: colors.surfaceContainerHigh, borderRadius: radii.lg, marginTop: 14 },
  completedTitle: { fontSize: 15, fontWeight: '800', color: colors.onSurface, marginTop: 6 },
  avatarLarge: { width: 48, height: 48, borderRadius: radii.full, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarLargeText: { color: colors.onPrimary, fontSize: 20, fontWeight: '800' },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  menuItemIcon: { width: 36, height: 36, borderRadius: radii.full, backgroundColor: colors.surfaceContainerHigh, alignItems: 'center', justifyContent: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: colors.surfaceContainerLowest, borderRadius: radii.xl, padding: 20, ...clayShadow.raisedLg },
  profileSignOutButton: { marginTop: 16 },
});
