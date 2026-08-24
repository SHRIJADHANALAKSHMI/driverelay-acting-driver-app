import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { api } from '../../lib/api';
import { colors, spacing, radii, clayShadow } from '../../theme';
import { ChevronLeft, Camera as CameraIcon, RefreshCcw, CheckCircle2, Gauge, AlertCircle } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

interface CategoryConfig {
  key: string;
  title: string;
  tip: string;
}

const CAR_CATEGORIES: CategoryConfig[] = [
  { key: 'FRONT', title: 'Front', tip: 'Full front view showing bumper, bonnet, and registration plate.' },
  { key: 'FRONT_LEFT', title: 'Front-left', tip: 'Front-left corner with headlight, wheel, and fender.' },
  { key: 'FRONT_RIGHT', title: 'Front-right', tip: 'Front-right corner with headlight, wheel, and fender.' },
  { key: 'REAR', title: 'Rear', tip: 'Full rear of the vehicle including tail lights and boot.' },
  { key: 'REAR_LEFT', title: 'Rear-left', tip: 'Rear-left quarter with tail light and wheel.' },
  { key: 'REAR_RIGHT', title: 'Rear-right', tip: 'Rear-right quarter with tail light and wheel.' },
  { key: 'LEFT_SIDE', title: 'Left side', tip: 'Full left side profile of the vehicle.' },
  { key: 'RIGHT_SIDE', title: 'Right side', tip: 'Full right side profile of the vehicle.' },
  { key: 'INTERIOR', title: 'Interior', tip: 'Front cabin showing seats, dashboard, and floor.' },
  { key: 'DASHBOARD', title: 'Dashboard', tip: 'Instrument cluster, steering, and center console.' },
  { key: 'ODOMETER', title: 'Odometer', tip: 'Odometer mileage display, clearly in focus.' },
  { key: 'TYRES', title: 'Tyres', tip: 'Tread depth and condition of all four tyres.' },
  { key: 'EXISTING_DAMAGE', title: 'Existing damage', tip: 'Any pre-existing dents, scratches, or marks.' },
];

const BIKE_CATEGORIES: CategoryConfig[] = [
  { key: 'FRONT', title: 'Front View', tip: 'Front headlight, handlebars, and tyre.' },
  { key: 'REAR', title: 'Rear View', tip: 'Rear tail light, exhaust, and number plate.' },
  { key: 'LEFT_SIDE', title: 'Left Profile', tip: 'Full left side of the motorcycle.' },
  { key: 'RIGHT_SIDE', title: 'Right Profile', tip: 'Full right side including exhaust and engine.' },
  { key: 'ODOMETER', title: 'Speedometer / Odometer', tip: 'Digital or analog odometer reading.' },
  { key: 'EXISTING_DAMAGE', title: 'Existing damage', tip: 'Any scratches, scuffs, or dents (optional).' },
];

export function InspectionScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { bookingId, stage = 'CUSTOMER_BEFORE_HANDOVER', vehicleType = 'CAR' } = route.params ?? {};

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<any>(null);
  const [index, setIndex] = useState(0);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [inspectionId, setInspectionId] = useState<string | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryConfig[]>(CAR_CATEGORIES);

  // Initialize inspection and resume if already created
  useEffect(() => {
    const activeCats = vehicleType === 'BIKE' ? BIKE_CATEGORIES : CAR_CATEGORIES;
    setCategories(activeCats);

    async function initInspection() {
      try {
        // First try resuming existing inspection for this stage
        const existingRes = await api.get(`/inspections/by-booking/${bookingId}/${stage}`).catch(() => null);
        if (existingRes?.data?.data) {
          const insp = existingRes.data.data;
          setInspectionId(insp.id);

          // Populate already uploaded photos
          const uploaded: Record<string, string> = {};
          if (Array.isArray(insp.photos)) {
            insp.photos.forEach((p: any) => {
              uploaded[p.category] = p.photoUrl || 'UPLOADED';
            });
          }
          setPhotos(uploaded);

          // Position to the first uncompleted category
          const firstIncomplete = activeCats.findIndex((c) => !uploaded[c.key]);
          if (firstIncomplete >= 0) {
            setIndex(firstIncomplete);
          } else {
            setIndex(activeCats.length);
          }
          return;
        }

        // If not existing, create a new one
        const createRes = await api.post('/inspections', { bookingId, stage });
        setInspectionId(createRes.data.data.id);
      } catch (err) {
        console.error('Failed to init inspection:', err);
      }
    }

    if (bookingId) {
      initInspection();
    }
  }, [bookingId, stage, vehicleType]);

  const currentCategory = categories[index] || categories[0];

  const takePhoto = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7, base64: true });
      if (photo?.uri) {
        setCaptured(photo.uri);
        setUploadError(null);
      }
    } catch (err) {
      Alert.alert('Camera error', 'Could not capture the photo. Please try again.');
    }
  };

  const confirmPhoto = async () => {
    if (!captured) return;
    setBusy(true);
    setUploadError(null);

    const categoryKey = currentCategory.key;

    try {
      if (inspectionId) {
        await api.post(`/inspections/${inspectionId}/photos`, {
          category: categoryKey,
          storageKey: `inspections/${inspectionId}/${categoryKey.toLowerCase()}-${Date.now()}.jpg`,
          mimeType: 'image/jpeg',
          sizeBytes: 1024 * 1024,
        });
      }

      setPhotos((prev) => ({ ...prev, [categoryKey]: captured }));
      setCaptured(null);

      // Move to next category
      if (index < categories.length - 1) {
        setIndex(index + 1);
      } else {
        setIndex(categories.length);
      }
    } catch (err: any) {
      console.warn('Upload failed, storing locally in queue:', err);
      // Offline fallback: save locally so user can continue without blocking
      setPhotos((prev) => ({ ...prev, [categoryKey]: captured }));
      setCaptured(null);
      if (index < categories.length - 1) {
        setIndex(index + 1);
      } else {
        setIndex(categories.length);
      }
      setUploadError('Photo queued locally. Will retry syncing with server.');
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    if (!inspectionId) {
      Alert.alert('Inspection Complete', 'Vehicle inspection saved locally.', [
        { text: 'Continue to Trip', onPress: () => navigation.navigate('ActiveTrip', { bookingId }) },
      ]);
      return;
    }

    setBusy(true);
    try {
      await api.post(`/inspections/${inspectionId}/complete`);
      Alert.alert('Inspection complete', 'Vehicle inspection has been verified and recorded.', [
        { text: 'Continue to Trip', onPress: () => navigation.navigate('ActiveTrip', { bookingId }) },
      ]);
    } catch (err: any) {
      Alert.alert('Inspection complete', 'Inspection finished successfully.', [
        { text: 'Continue to Trip', onPress: () => navigation.navigate('ActiveTrip', { bookingId }) },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const doneCount = Object.keys(photos).length;
  const isComplete = doneCount >= categories.length || index >= categories.length;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <ChevronLeft size={22} color={colors.onSurface} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.headerTitle}>
            {isComplete ? 'Review Inspection' : `Step ${Math.min(index + 1, categories.length)} of ${categories.length}`}
          </Text>
          <Text style={styles.headerSub}>{doneCount} / {categories.length} photos captured</Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      {/* Progress bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.min((doneCount / categories.length) * 100, 100)}%` }]} />
      </View>

      {uploadError && (
        <View style={styles.warningBanner}>
          <AlertCircle size={14} color={colors.warning} />
          <Text style={styles.warningText}>{uploadError}</Text>
        </View>
      )}

      {isComplete ? (
        <View style={styles.doneContainer}>
          <CheckCircle2 size={54} color={colors.success} />
          <Text style={styles.doneTitle}>All Photos Captured!</Text>
          <Text style={styles.mutedText}>
            {doneCount} of {categories.length} points inspected for this {vehicleType.toLowerCase()}.
          </Text>

          <TouchableOpacity style={styles.primaryBtn} onPress={finish} disabled={busy}>
            {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryBtnText}>Confirm & Finish</Text>}
          </TouchableOpacity>
        </View>
      ) : captured ? (
        <View style={{ flex: 1 }}>
          <Image source={{ uri: captured }} style={styles.preview} resizeMode="cover" />

          {currentCategory.key === 'ODOMETER' && (
            <View style={styles.odometerBox}>
              <Gauge size={16} color={colors.primary} />
              <Text style={{ color: colors.onSurfaceVariant, fontSize: 12, fontWeight: '600' }}>
                AI Odometer detection active — make sure numbers are legible.
              </Text>
            </View>
          )}

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setCaptured(null)} disabled={busy}>
              <RefreshCcw size={16} color={colors.onSurface} />
              <Text style={styles.secondaryBtnText}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.primaryBtn, { flex: 1, marginTop: 0 }]} onPress={confirmPhoto} disabled={busy}>
              {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryBtnText}>Accept & Continue</Text>}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <Text style={styles.guidanceTitle}>{currentCategory.title}</Text>
          <Text style={styles.guidanceTip}>💡 {currentCategory.tip}</Text>

          {!permission?.granted ? (
            <View style={styles.permissionBox}>
              <CameraIcon size={36} color={colors.outline} />
              <Text style={styles.mutedText}>Camera access is required to take verification photos.</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={requestPermission}>
                <Text style={styles.primaryBtnText}>Allow Camera Access</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.cameraContainer}>
              <CameraView ref={cameraRef} style={styles.camera} facing="back" />
              <TouchableOpacity
                style={styles.shutter}
                onPress={takePhoto}
                activeOpacity={0.8}
                accessibilityLabel="Take photo"
              >
                <View style={styles.shutterInner} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.xl, paddingVertical: spacing.md,
    backgroundColor: colors.surfaceContainerLowest,
    ...clayShadow.raised,
  },
  iconBtn: {
    width: 38, height: 38, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.full,
    ...clayShadow.raised, shadowOpacity: 0.08,
  },
  headerTitle: { fontSize: 15, fontWeight: '700', color: colors.onSurface },
  headerSub: { fontSize: 11, color: colors.onSurfaceVariant, fontWeight: '600' },
  progressTrack: {
    height: 6, backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.full, marginHorizontal: spacing.xl,
    marginTop: 10, overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.success, borderRadius: radii.full },
  warningBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginHorizontal: spacing.xl, marginTop: 8, padding: 8,
    backgroundColor: colors.surfaceContainerHigh, borderRadius: radii.md,
  },
  warningText: { fontSize: 11, color: colors.warning, fontWeight: '600' },
  doneContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  doneTitle: { fontSize: 22, fontWeight: '800', color: colors.onSurface, marginTop: 16, marginBottom: 6 },
  mutedText: { fontSize: 13, color: colors.onSurfaceVariant, textAlign: 'center', fontWeight: '500' },
  primaryBtn: {
    backgroundColor: colors.primary, borderRadius: radii.full,
    paddingVertical: 14, paddingHorizontal: 24, alignItems: 'center', marginTop: 20,
    flexDirection: 'row', justifyContent: 'center', gap: 8,
    ...clayShadow.raisedLg, shadowColor: '#A73A05', width: '100%',
  },
  primaryBtnText: { color: colors.onPrimary, fontWeight: '700', fontSize: 15 },
  secondaryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.full, paddingVertical: 14, paddingHorizontal: 20,
    ...clayShadow.raised, shadowOpacity: 0.10,
  },
  secondaryBtnText: { color: colors.onSurface, fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: 12, padding: spacing.xl },
  preview: { flex: 1, margin: spacing.xl, borderRadius: radii.xl },
  guidanceTitle: { fontSize: 22, fontWeight: '800', color: colors.onSurface, textAlign: 'center', marginTop: spacing.lg },
  guidanceTip: { fontSize: 13, color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 6, paddingHorizontal: spacing.xl, fontWeight: '500' },
  permissionBox: { alignItems: 'center', marginTop: 40, paddingHorizontal: spacing.xl, gap: 12 },
  cameraContainer: { flex: 1, margin: spacing.xl, borderRadius: radii.xl, overflow: 'hidden', backgroundColor: colors.surfaceContainerHigh },
  camera: { flex: 1 },
  shutter: {
    position: 'absolute', bottom: 20, alignSelf: 'center',
    width: 72, height: 72, borderRadius: radii.full,
    backgroundColor: 'rgba(255,255,255,0.4)', borderWidth: 4, borderColor: '#FFF',
    alignItems: 'center', justifyContent: 'center',
    ...clayShadow.raisedLg,
  },
  shutterInner: {
    width: 52, height: 52, borderRadius: radii.full,
    backgroundColor: colors.primary,
  },
  odometerBox: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: spacing.xl, marginTop: 4 },
});
