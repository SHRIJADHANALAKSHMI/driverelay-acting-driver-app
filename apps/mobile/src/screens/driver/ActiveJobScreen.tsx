/**
 * ActiveJobScreen — Full-screen map-driven driver workflow
 * Uber / Rapido / ResQNow-style: map background + draggable bottom sheet + status CTA
 */
import React, {
    useCallback, useEffect, useRef, useState,
} from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity,
    Animated, PanResponder, Linking, Alert,
    ActivityIndicator, NativeModules, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import {
    ChevronLeft, Phone, Navigation, MapPin, CheckCircle2,
    AlertTriangle, Clock, IndianRupee, User, ChevronUp,
} from 'lucide-react-native';
import { api } from '../../lib/api';
import { colors, spacing, radii } from '../../theme';

const { height: SCREEN_H } = Dimensions.get('window');

// ─── Bottom-sheet snap points ─────────────────────────────────────────────────
const SHEET_PEEK = 200;  // collapsed — just CTA + key info visible
const SHEET_HALF = 380;  // default expanded
const SHEET_FULL = SCREEN_H * 0.78; // max

// ─── Status → workflow config ─────────────────────────────────────────────────
type TripStatus =
    | 'DRIVER_ASSIGNED'
    | 'DRIVER_EN_ROUTE'
    | 'DRIVER_ARRIVED'
    | 'INSPECTION_PENDING'
    | 'INSPECTION_COMPLETED'
    | 'HANDOVER_PENDING'
    | 'VEHICLE_HANDED_OVER'
    | 'TRIP_STARTED'
    | 'TRIP_IN_PROGRESS'
    | 'DESTINATION_REACHED'
    | 'TRIP_COMPLETED'
    | 'REPORT_READY';

interface WorkflowStep {
    label: string;
    nextState: string;
    phase: 'toPickup' | 'atPickup' | 'inProgress' | 'done';
    icon: string;
}

const WORKFLOW: Partial<Record<TripStatus, WorkflowStep>> = {
    DRIVER_ASSIGNED: { label: 'Start Navigation', nextState: 'DRIVER_EN_ROUTE', phase: 'toPickup', icon: '🧭' },
    DRIVER_EN_ROUTE: { label: 'Mark as Arrived', nextState: 'DRIVER_ARRIVED', phase: 'toPickup', icon: '📍' },
    DRIVER_ARRIVED: { label: 'Start Inspection', nextState: 'INSPECTION_PENDING', phase: 'atPickup', icon: '📸' },
    INSPECTION_COMPLETED: { label: 'Confirm & Hand Over', nextState: 'HANDOVER_PENDING', phase: 'atPickup', icon: '✅' },
    HANDOVER_PENDING: { label: 'Handover Complete', nextState: 'VEHICLE_HANDED_OVER', phase: 'atPickup', icon: '🤝' },
    VEHICLE_HANDED_OVER: { label: 'Begin Trip', nextState: 'TRIP_STARTED', phase: 'inProgress', icon: '🚀' },
    TRIP_STARTED: { label: 'Destination Reached', nextState: 'DESTINATION_REACHED', phase: 'inProgress', icon: '🏁' },
    TRIP_IN_PROGRESS: { label: 'Destination Reached', nextState: 'DESTINATION_REACHED', phase: 'inProgress', icon: '🏁' },
    DESTINATION_REACHED: { label: 'Complete Job', nextState: 'TRIP_COMPLETED', phase: 'done', icon: '✓' },
};

const PHASE_COLORS: Record<string, string> = {
    toPickup: '#F97316',   // orange — heading to customer
    atPickup: '#2563EB',   // blue — at pickup, inspection
    inProgress: '#16A34A',   // green — driving
    done: '#7C3AED',   // purple — completing
};

// ─── Helper: open Google Maps navigation ─────────────────────────────────────
function openGoogleMapsNav(address: string) {
    const encoded = encodeURIComponent(address);
    const url = `https://maps.google.com/?daddr=${encoded}&directionsmode=driving`;
    Linking.openURL(url).catch(() =>
        Alert.alert('Navigation', 'Could not open Google Maps. Please install it on your device.'),
    );
}

// ─── MapView wrapper (native when available, Fallback route card otherwise) ──
function FullMapView({
    pickupLat, pickupLng, pickupAddress,
    destLat, destLng, destAddress,
    driverLat, driverLng,
    status,
}: {
    pickupLat: number; pickupLng: number; pickupAddress: string;
    destLat: number; destLng: number; destAddress: string;
    driverLat?: number | null; driverLng?: number | null;
    status: string;
}) {
    const hasNative = Boolean(NativeModules?.RNMapsAirModule);
    let MapView: any = null;
    let Marker: any = null;
    let Polyline: any = null;

    if (hasNative) {
        try {
            const Maps = require('react-native-maps');
            MapView = Maps.default || Maps.MapView;
            Marker = Maps.Marker;
            Polyline = Maps.Polyline;
        } catch { /* fallback */ }
    }

    const drLat = driverLat ?? (pickupLat + destLat) / 2;
    const drLng = driverLng ?? (pickupLng + destLng) / 2;
    const midLat = (pickupLat + destLat) / 2;
    const midLng = (pickupLng + destLng) / 2;
    const latDelta = Math.max(Math.abs(pickupLat - destLat) * 1.6, 0.05);
    const lngDelta = Math.max(Math.abs(pickupLng - destLng) * 1.6, 0.05);

    const inProgress = ['TRIP_STARTED', 'TRIP_IN_PROGRESS', 'DESTINATION_REACHED'].includes(status);

    if (MapView && Marker) {
        return (
            <MapView
                style={StyleSheet.absoluteFillObject}
                initialRegion={{ latitude: midLat, longitude: midLng, latitudeDelta: latDelta, longitudeDelta: lngDelta }}
                showsUserLocation={false}
                showsTraffic
            >
                {/* Pickup marker */}
                {!inProgress && (
                    <Marker coordinate={{ latitude: pickupLat, longitude: pickupLng }} title="Pickup" description={pickupAddress}>
                        <View style={mapStyles.markerPickup}>
                            <MapPin size={14} color="#fff" />
                        </View>
                    </Marker>
                )}

                {/* Destination marker */}
                <Marker coordinate={{ latitude: destLat, longitude: destLng }} title="Destination" description={destAddress}>
                    <View style={mapStyles.markerDest}>
                        <Navigation size={14} color="#fff" />
                    </View>
                </Marker>

                {/* Live driver marker */}
                {driverLat != null && (
                    <Marker coordinate={{ latitude: drLat, longitude: drLng }} title="You">
                        <View style={mapStyles.markerDriver}>
                            <View style={mapStyles.markerDriverInner} />
                        </View>
                    </Marker>
                )}

                {/* Route polyline */}
                {Polyline && (
                    <Polyline
                        coordinates={[
                            ...(driverLat != null ? [{ latitude: drLat, longitude: drLng }] : []),
                            ...(!inProgress ? [{ latitude: pickupLat, longitude: pickupLng }] : []),
                            { latitude: destLat, longitude: destLng },
                        ]}
                        strokeColor={colors.primary}
                        strokeWidth={4}
                        lineDashPattern={inProgress ? undefined : [12, 6]}
                    />
                )}
            </MapView>
        );
    }

    // ── Fallback: illustrated route card ─────────────────────────────────────
    return (
        <View style={mapStyles.fallback}>
            <View style={mapStyles.fallbackCard}>
                {/* Live GPS badge */}
                <View style={mapStyles.gpsBadge}>
                    <View style={mapStyles.gpsDot} />
                    <Text style={mapStyles.gpsText}>GPS Active</Text>
                </View>

                {/* Route illustration */}
                <View style={mapStyles.fallbackRoute}>
                    <View style={mapStyles.routeRow}>
                        <View style={[mapStyles.routeCircle, { backgroundColor: colors.primary }]}>
                            <MapPin size={12} color="#fff" />
                        </View>
                        <Text style={mapStyles.routeAddr} numberOfLines={2}>{pickupAddress}</Text>
                    </View>
                    <View style={mapStyles.routeLine} />
                    <View style={mapStyles.routeRow}>
                        <View style={[mapStyles.routeCircle, { backgroundColor: '#DC2626' }]}>
                            <Navigation size={12} color="#fff" />
                        </View>
                        <Text style={mapStyles.routeAddr} numberOfLines={2}>{destAddress}</Text>
                    </View>
                </View>
            </View>
        </View>
    );
}

const mapStyles = StyleSheet.create({
    fallback: { flex: 1, backgroundColor: '#E8F4FD', alignItems: 'center', justifyContent: 'center' },
    fallbackCard: {
        width: '85%', padding: 20, backgroundColor: '#fff',
        borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, elevation: 8,
    },
    gpsBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 },
    gpsDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#16A34A' },
    gpsText: { fontSize: 12, fontWeight: '700', color: '#16A34A' },
    fallbackRoute: { gap: 4 },
    routeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    routeCircle: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    routeAddr: { flex: 1, fontSize: 13, fontWeight: '600', color: '#1F2937' },
    routeLine: { width: 2, height: 28, backgroundColor: '#D1D5DB', marginLeft: 13, marginVertical: 2 },
    markerPickup: {
        width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 2, borderColor: '#fff',
        shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, elevation: 6,
    },
    markerDest: {
        width: 32, height: 32, borderRadius: 16, backgroundColor: '#DC2626',
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 2, borderColor: '#fff',
        shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, elevation: 6,
    },
    markerDriver: {
        width: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 3, borderColor: '#fff',
        shadowColor: colors.primary, shadowOpacity: 0.5, shadowRadius: 6, elevation: 8,
    },
    markerDriverInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' },
});

// ─── Step progress indicator ──────────────────────────────────────────────────
function StepDots({ status }: { status: string }) {
    const steps: { s: string[]; label: string }[] = [
        { s: ['DRIVER_ASSIGNED', 'DRIVER_EN_ROUTE'], label: 'En Route' },
        { s: ['DRIVER_ARRIVED', 'INSPECTION_PENDING', 'INSPECTION_COMPLETED', 'HANDOVER_PENDING', 'VEHICLE_HANDED_OVER'], label: 'At Pickup' },
        { s: ['TRIP_STARTED', 'TRIP_IN_PROGRESS', 'DESTINATION_REACHED'], label: 'Driving' },
        { s: ['TRIP_COMPLETED', 'REPORT_READY'], label: 'Done' },
    ];
    const activeIdx = steps.findIndex(step => step.s.includes(status));
    return (
        <View style={dotStyles.row}>
            {steps.map((step, i) => {
                const done = i < activeIdx;
                const active = i === activeIdx;
                return (
                    <React.Fragment key={step.label}>
                        <View style={dotStyles.step}>
                            <View style={[dotStyles.dot, done && dotStyles.dotDone, active && dotStyles.dotActive]}>
                                {done && <CheckCircle2 size={10} color="#fff" />}
                            </View>
                            <Text style={[dotStyles.label, active && dotStyles.labelActive]}>{step.label}</Text>
                        </View>
                        {i < steps.length - 1 && (
                            <View style={[dotStyles.line, i < activeIdx && dotStyles.lineDone]} />
                        )}
                    </React.Fragment>
                );
            })}
        </View>
    );
}

const dotStyles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, marginBottom: 16 },
    step: { alignItems: 'center', gap: 4 },
    dot: {
        width: 20, height: 20, borderRadius: 10,
        backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center',
    },
    dotDone: { backgroundColor: '#16A34A' },
    dotActive: { backgroundColor: colors.primary, shadowColor: colors.primary, shadowOpacity: 0.4, shadowRadius: 6, elevation: 4 },
    label: { fontSize: 9, fontWeight: '600', color: '#9CA3AF' },
    labelActive: { color: colors.primary, fontWeight: '800' },
    line: { flex: 1, height: 2, backgroundColor: '#E5E7EB', marginBottom: 14 },
    lineDone: { backgroundColor: '#16A34A' },
});

// ─── Main component ───────────────────────────────────────────────────────────
interface ActiveJobScreenProps {
    activeTab: string;
    onTabSelect: (k: string) => void;
    onLogout: () => void;
}

export function ActiveJobScreen(props: ActiveJobScreenProps) {
    const [activeTrip, setActiveTrip] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [driverLoc, setDriverLoc] = useState<{ lat: number; lng: number } | null>(null);

    // Bottom-sheet animation
    const sheetY = useRef(new Animated.Value(SCREEN_H - SHEET_HALF)).current;
    const lastY = useRef(SCREEN_H - SHEET_HALF);

    const snapTo = useCallback((target: number) => {
        Animated.spring(sheetY, { toValue: target, useNativeDriver: true, damping: 20, stiffness: 200 }).start();
        lastY.current = target;
    }, [sheetY]);

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6,
            onPanResponderMove: (_, g) => {
                const next = lastY.current + g.dy;
                if (next >= SCREEN_H - SHEET_FULL && next <= SCREEN_H - SHEET_PEEK) {
                    sheetY.setValue(next);
                }
            },
            onPanResponderRelease: (_, g) => {
                const current = lastY.current + g.dy;
                if (g.dy < -40) snapTo(SCREEN_H - SHEET_FULL);
                else if (g.dy > 40) snapTo(SCREEN_H - SHEET_PEEK);
                else {
                    // snap to nearest
                    const distances = [SCREEN_H - SHEET_PEEK, SCREEN_H - SHEET_HALF, SCREEN_H - SHEET_FULL];
                    const nearest = distances.reduce((a, b) => Math.abs(a - current) < Math.abs(b - current) ? a : b);
                    snapTo(nearest);
                }
            },
        }),
    ).current;

    // ── Data loading ────────────────────────────────────────────────────────────
    const load = useCallback(async () => {
        try {
            const res = await api.get('/bookings/active');
            setActiveTrip(res.data.data);
        } catch { /* noop */ }
        finally { setLoading(false); }
    }, []);

    useEffect(() => {
        load();
        const i = setInterval(load, 5000);
        return () => clearInterval(i);
    }, [load]);

    // ── Live GPS tracking ───────────────────────────────────────────────────────
    useEffect(() => {
        if (!activeTrip) return;
        let watcher: Location.LocationSubscription | null = null;

        (async () => {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') return;
            watcher = await Location.watchPositionAsync(
                { accuracy: Location.Accuracy.High, timeInterval: 4000, distanceInterval: 10 },
                async (loc) => {
                    const { latitude: lat, longitude: lng } = loc.coords;
                    setDriverLoc({ lat, lng });
                    // Push to backend (best-effort)
                    try {
                        await api.post(`/bookings/${activeTrip.id}/location`, { lat, lng });
                    } catch { /* noop */ }
                },
            );
        })();

        return () => { watcher?.remove(); };
    }, [activeTrip?.id]);

    // ── State transitions ───────────────────────────────────────────────────────
    const transition = useCallback(async (toState: string) => {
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
    }, [activeTrip, load]);

    const status: TripStatus = activeTrip?.status as TripStatus;
    const step = WORKFLOW[status];
    const isCompleted = ['TRIP_COMPLETED', 'REPORT_READY'].includes(status);
    const phaseColor = step ? PHASE_COLORS[step.phase] : colors.primary;

    const pLat = Number(activeTrip?.pickupLat) || 11.0168;
    const pLng = Number(activeTrip?.pickupLng) || 76.9558;
    const dLat = Number(activeTrip?.destinationLat) || 11.1085;
    const dLng = Number(activeTrip?.destinationLng) || 77.3411;

    // ── Empty state ─────────────────────────────────────────────────────────────
    if (loading) {
        return (
            <View style={s.centered}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={s.loadingText}>Loading active job…</Text>
            </View>
        );
    }

    if (!activeTrip) {
        return (
            <SafeAreaView style={s.emptyWrap}>
                <View style={s.emptyContent}>
                    <View style={s.emptyIcon}>
                        <Navigation size={32} color={colors.primary} />
                    </View>
                    <Text style={s.emptyTitle}>No Active Job</Text>
                    <Text style={s.emptyBody}>
                        Accepted bookings will appear here with live GPS and state tracking.
                    </Text>
                    <TouchableOpacity style={s.emptyBtn} onPress={() => props.onTabSelect('Requests')}>
                        <Text style={s.emptyBtnText}>View Open Requests</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    // ── Main map layout ─────────────────────────────────────────────────────────
    return (
        <View style={s.root}>
            {/* Full-screen map */}
            <View style={StyleSheet.absoluteFillObject}>
                <FullMapView
                    pickupLat={pLat} pickupLng={pLng} pickupAddress={activeTrip.pickupAddress}
                    destLat={dLat} destLng={dLng} destAddress={activeTrip.destinationAddress}
                    driverLat={driverLoc?.lat} driverLng={driverLoc?.lng}
                    status={status}
                />
            </View>

            {/* ── Minimal top bar ─────────────────────────────────────────────── */}
            <SafeAreaView edges={['top']} style={s.topBar}>
                <TouchableOpacity style={s.backBtn} onPress={() => props.onTabSelect('Home')}>
                    <ChevronLeft size={20} color="#1F2937" />
                </TouchableOpacity>

                <View style={s.topPill}>
                    <View style={[s.topPillDot, { backgroundColor: phaseColor }]} />
                    <Text style={s.topPillText}>
                        {status?.replace(/_/g, ' ') ?? 'Active Job'}
                    </Text>
                </View>

                {/* Open Google Maps button */}
                <TouchableOpacity
                    style={s.navBtn}
                    onPress={() => openGoogleMapsNav(
                        ['TRIP_STARTED', 'TRIP_IN_PROGRESS', 'DESTINATION_REACHED'].includes(status)
                            ? activeTrip.destinationAddress
                            : activeTrip.pickupAddress
                    )}
                >
                    <Navigation size={18} color={colors.primary} />
                </TouchableOpacity>
            </SafeAreaView>

            {/* ── Draggable bottom sheet ───────────────────────────────────────── */}
            <Animated.View
                style={[s.sheet, { transform: [{ translateY: sheetY }] }]}
            >
                {/* Drag handle */}
                <View {...panResponder.panHandlers} style={s.handleArea}>
                    <View style={s.handle} />
                    <ChevronUp size={14} color="#9CA3AF" style={{ marginTop: -4 }} />
                </View>

                {/* Customer info row */}
                <View style={s.customerRow}>
                    <View style={s.customerAvatar}>
                        <User size={18} color="#fff" />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={s.customerName} numberOfLines={1}>
                            {activeTrip.customerName ?? 'Customer'}
                        </Text>
                        <Text style={s.customerMeta}>
                            {activeTrip.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle Relocation' : 'Personal Driver'}
                        </Text>
                    </View>
                    {/* Call button */}
                    <TouchableOpacity
                        style={s.callBtn}
                        onPress={() =>
                            Alert.alert('Contact Customer', activeTrip.customerPhone
                                ? `Calling ${activeTrip.customerPhone}`
                                : 'Customer contact not available.')
                        }
                    >
                        <Phone size={16} color="#fff" />
                    </TouchableOpacity>
                </View>

                {/* Progress stepper */}
                <StepDots status={status} />

                {/* Route row */}
                <View style={s.routeBlock}>
                    <View style={s.routeIcons}>
                        <View style={s.dotPickup} />
                        <View style={s.routeConnector} />
                        <View style={s.dotDest} />
                    </View>
                    <View style={s.routeAddresses}>
                        <View style={s.routeAddr}>
                            <Text style={s.routeAddrLabel}>PICKUP</Text>
                            <Text style={s.routeAddrText} numberOfLines={2}>{activeTrip.pickupAddress}</Text>
                        </View>
                        <View style={s.routeAddr}>
                            <Text style={s.routeAddrLabel}>DESTINATION</Text>
                            <Text style={s.routeAddrText} numberOfLines={2}>{activeTrip.destinationAddress}</Text>
                        </View>
                    </View>
                </View>

                {/* ETA + payout strip */}
                <View style={s.metaStrip}>
                    <View style={s.metaItem}>
                        <Clock size={14} color={colors.primary} />
                        <Text style={s.metaText}>~{Math.round((Math.abs(pLat - dLat) + Math.abs(pLng - dLng)) * 110)} min</Text>
                    </View>
                    <View style={s.metaDivider} />
                    <View style={s.metaItem}>
                        <IndianRupee size={14} color="#16A34A" />
                        <Text style={[s.metaText, { color: '#16A34A', fontWeight: '800' }]}>
                            {activeTrip.estimatedPrice ?? '—'}
                        </Text>
                    </View>
                    {driverLoc && (
                        <>
                            <View style={s.metaDivider} />
                            <View style={s.metaItem}>
                                <View style={s.gpsLiveDot} />
                                <Text style={s.metaText}>GPS Live</Text>
                            </View>
                        </>
                    )}
                </View>

                {/* ── Primary CTA ──────────────────────────────────────────────── */}
                <View style={s.ctaArea}>
                    {isCompleted ? (
                        <View style={s.completedBanner}>
                            <CheckCircle2 size={24} color="#16A34A" />
                            <Text style={s.completedText}>Job Completed · Earnings credited</Text>
                        </View>
                    ) : step ? (
                        <>
                            {/* Navigate button (shown while heading to locations) */}
                            {(status === 'DRIVER_ASSIGNED' || status === 'DRIVER_EN_ROUTE') && (
                                <TouchableOpacity
                                    style={s.navOpenBtn}
                                    onPress={() => openGoogleMapsNav(activeTrip.pickupAddress)}
                                >
                                    <Navigation size={16} color={colors.primary} />
                                    <Text style={s.navOpenBtnText}>Open Navigation</Text>
                                </TouchableOpacity>
                            )}

                            <TouchableOpacity
                                style={[s.ctaBtn, { backgroundColor: phaseColor }, busy && s.ctaBtnBusy]}
                                onPress={() => transition(step.nextState)}
                                disabled={busy}
                                activeOpacity={0.85}
                            >
                                {busy ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={s.ctaBtnText}>{step.icon}  {step.label}</Text>
                                )}
                            </TouchableOpacity>
                        </>
                    ) : (
                        <View style={s.waitBanner}>
                            <AlertTriangle size={16} color="#F59E0B" />
                            <Text style={s.waitText}>Waiting for next step…</Text>
                        </View>
                    )}
                </View>
            </Animated.View>
        </View>
    );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#E8F4FD' },

    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF7ED' },
    loadingText: { marginTop: 12, fontSize: 14, color: '#6B7280' },

    // ── Empty state ─────────────────────────────────────────────────────────────
    emptyWrap: { flex: 1, backgroundColor: '#FFF7ED' },
    emptyContent: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
    emptyIcon: {
        width: 72, height: 72, borderRadius: 36,
        backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
    },
    emptyTitle: { fontSize: 20, fontWeight: '800', color: '#1F2937', marginBottom: 10 },
    emptyBody: { fontSize: 14, color: '#6B7280', textAlign: 'center', lineHeight: 20, marginBottom: 28 },
    emptyBtn: {
        backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 14,
        borderRadius: radii.full,
    },
    emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

    // ── Top bar ─────────────────────────────────────────────────────────────────
    topBar: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: spacing.lg, paddingBottom: spacing.sm,
    },
    backBtn: {
        width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff',
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, elevation: 6,
    },
    topPill: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 8,
        borderRadius: radii.full,
        shadowColor: '#000', shadowOpacity: 0.10, shadowRadius: 8, elevation: 4,
    },
    topPillDot: { width: 8, height: 8, borderRadius: 4 },
    topPillText: { fontSize: 12, fontWeight: '700', color: '#1F2937' },
    navBtn: {
        width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff',
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, elevation: 6,
    },

    // ── Bottom Sheet ─────────────────────────────────────────────────────────────
    sheet: {
        position: 'absolute', left: 0, right: 0, bottom: 0,
        height: SCREEN_H,           // tall enough to fill screen well when fully open
        backgroundColor: '#fff',
        borderTopLeftRadius: 28, borderTopRightRadius: 28,
        paddingHorizontal: spacing.xl,
        paddingBottom: 40,
        shadowColor: '#000', shadowOpacity: 0.20, shadowRadius: 24, elevation: 24,
    },
    handleArea: { alignItems: 'center', paddingTop: 12, paddingBottom: 4 },
    handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#D1D5DB', marginBottom: 4 },

    // Customer row
    customerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
    customerAvatar: {
        width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary,
        alignItems: 'center', justifyContent: 'center',
    },
    customerName: { fontSize: 16, fontWeight: '800', color: '#111827' },
    customerMeta: { fontSize: 12, color: '#6B7280', fontWeight: '600', marginTop: 2 },
    callBtn: {
        width: 40, height: 40, borderRadius: 20, backgroundColor: '#F59E0B',
        alignItems: 'center', justifyContent: 'center',
    },

    // Route
    routeBlock: { flexDirection: 'row', gap: 10, marginBottom: 16 },
    routeIcons: { alignItems: 'center', paddingTop: 4, width: 16 },
    dotPickup: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary, borderWidth: 2, borderColor: '#fff', shadowColor: colors.primary, shadowOpacity: 0.4, shadowRadius: 4, elevation: 3 },
    routeConnector: { flex: 1, width: 2, backgroundColor: '#E5E7EB', marginVertical: 4, borderRadius: 1 },
    dotDest: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#DC2626', borderWidth: 2, borderColor: '#fff', shadowColor: '#DC2626', shadowOpacity: 0.4, shadowRadius: 4, elevation: 3 },
    routeAddresses: { flex: 1, justifyContent: 'space-between', gap: 12 },
    routeAddr: {},
    routeAddrLabel: { fontSize: 9, fontWeight: '800', color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 2 },
    routeAddrText: { fontSize: 13, fontWeight: '700', color: '#1F2937', lineHeight: 18 },

    // Meta strip
    metaStrip: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        backgroundColor: '#F9FAFB', borderRadius: 12, padding: 12, gap: 12, marginBottom: 20,
    },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    metaText: { fontSize: 13, fontWeight: '700', color: '#374151' },
    metaDivider: { width: 1, height: 16, backgroundColor: '#E5E7EB' },
    gpsLiveDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#16A34A' },

    // CTA
    ctaArea: { gap: 10 },
    ctaBtn: {
        borderRadius: radii.full, paddingVertical: 16,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, elevation: 8,
    },
    ctaBtnBusy: { opacity: 0.7 },
    ctaBtnText: { fontSize: 16, fontWeight: '800', color: '#fff', letterSpacing: 0.3 },
    navOpenBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        borderWidth: 1.5, borderColor: colors.primary, borderRadius: radii.full,
        paddingVertical: 12,
    },
    navOpenBtnText: { fontSize: 14, fontWeight: '700', color: colors.primary },
    completedBanner: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        backgroundColor: '#F0FDF4', borderRadius: 14, padding: 16,
    },
    completedText: { fontSize: 14, fontWeight: '700', color: '#16A34A' },
    waitBanner: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        backgroundColor: '#FFFBEB', borderRadius: 14, padding: 14,
    },
    waitText: { fontSize: 13, fontWeight: '600', color: '#92400E' },
});
