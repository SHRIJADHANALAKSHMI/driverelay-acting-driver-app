import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { api } from '../../lib/api';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Camera, X } from 'lucide-react-native';
import { colors, radii, clayShadow } from '../../theme';

const CATEGORIES = [
  'Front', 'Front-left', 'Front-right', 'Rear', 'Rear-left', 
  'Rear-right', 'Left side', 'Right side', 'Interior', 
  'Dashboard', 'Odometer', 'Tyres', 'Existing damage'
];

export function InspectionCameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [inspection, setInspection] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const cameraRef = useRef<CameraView>(null);
  
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { inspectionId } = route.params;

  useEffect(() => {
    fetchInspection();
  }, [inspectionId]);

  const fetchInspection = async () => {
    try {
      const res = await api.get(`/inspections/${inspectionId}`);
      setInspection(res.data.data);
    } catch (err: any) {
      if (err.response?.status === 404) {
        setLoadError('Inspection session was not found. Please return to the trip and start the inspection again.');
      } else {
        console.error('Failed to fetch inspection', err);
        setLoadError('Could not load the inspection session.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Camera size={36} color={colors.outline} />
        <Text style={styles.permissionText}>Camera access is needed to capture vehicle photos.</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={requestPermission}>
          <Text style={styles.btnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (loadError || !inspection) {
    return (
      <View style={styles.center}>
        <Text style={styles.permissionText}>{loadError || 'Inspection unavailable.'}</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.btnText}>Return to Trip</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Find next uncompleted category
  const nextCategory = CATEGORIES.find(cat => !inspection.completedCategories.includes(cat));

  if (!nextCategory) {
    return (
      <View style={styles.center}>
        <Text style={styles.allDoneText}>All Photos Captured! ✓</Text>
        <Text style={styles.allDoneSub}>{inspection.completedCategories.length} / 13 completed</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.btnText}>Return to Trip</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const takePicture = async () => {
    if (!cameraRef.current || uploading) return;
    
    setUploading(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.5,
        base64: true,
      });

      if (!photo) throw new Error('Failed to take photo');

      const form = new FormData();
      form.append('category', nextCategory);
      form.append('photo', {
        uri: photo.uri,
        name: `${nextCategory.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.jpg`,
        type: 'image/jpeg',
      } as any);
      const uploadResponse = await api.post(`/inspections/${inspectionId}/photos/upload`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const stored = uploadResponse.data.data;

      await api.post(`/inspections/${inspectionId}/photos`, {
        category: nextCategory,
        storageKey: stored.key,
        mimeType: 'image/jpeg',
        sizeBytes: photo.base64 ? photo.base64.length : 1024,
      });

      // Optimistically update
      setInspection({
        ...inspection,
        completedCategories: [...inspection.completedCategories, nextCategory]
      });

    } catch (err: any) {
      Alert.alert('Upload Failed', err.response?.data?.error?.message || err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <X size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>13-Point AI Inspection</Text>
        <View style={{ width: 24 }} />
      </View>

      <CameraView style={styles.camera} facing="back" ref={cameraRef}>
        <View style={styles.overlay}>
          <View style={styles.instructionBox}>
            <Text style={styles.instructionLabel}>Current Target</Text>
            <Text style={styles.instructionTarget}>{nextCategory}</Text>
            <Text style={styles.instructionProgress}>{inspection.completedCategories.length} / 13 Completed</Text>
          </View>

          {/* Target Box Overlay */}
          <View style={styles.targetBox} />

          <View style={styles.controls}>
            {uploading ? (
              <ActivityIndicator size="large" color="#fff" />
            ) : (
              <TouchableOpacity style={styles.captureBtn} onPress={takePicture}>
                <View style={styles.captureBtnInner} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 28,
    gap: 12,
  },
  permissionText: {
    textAlign: 'center',
    fontSize: 15,
    color: colors.onSurfaceVariant,
    fontWeight: '500',
    lineHeight: 22,
  },
  allDoneText: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.success,
    textAlign: 'center',
  },
  allDoneSub: {
    fontSize: 14,
    color: colors.onSurfaceVariant,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    paddingTop: 60,
    backgroundColor: 'rgba(0,0,0,0.85)',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'space-between',
  },
  instructionBox: {
    backgroundColor: `${colors.primary}E6`, // primary with 90% opacity
    margin: 20,
    marginTop: 120,
    padding: 18,
    borderRadius: radii.xl,
    alignItems: 'center',
  },
  instructionLabel: {
    color: colors.primaryFixed,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  instructionTarget: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
    marginVertical: 6,
    letterSpacing: -0.3,
  },
  instructionProgress: {
    color: colors.secondaryContainer,
    fontSize: 13,
    fontWeight: '600',
  },
  targetBox: {
    width: 240,
    height: 240,
    borderWidth: 2.5,
    borderColor: `${colors.primaryContainer}CC`,
    borderRadius: radii.xl,
    borderStyle: 'dashed',
    alignSelf: 'center',
  },
  controls: {
    padding: 32,
    paddingBottom: 64,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  captureBtn: {
    width: 84,
    height: 84,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.primaryContainer,
  },
  captureBtnInner: {
    width: 62,
    height: 62,
    borderRadius: radii.full,
    backgroundColor: '#fff',
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    paddingHorizontal: 32,
    borderRadius: radii.full,
    alignItems: 'center',
    ...clayShadow.raisedLg,
    shadowColor: '#A73A05',
  },
  btnText: {
    color: colors.onPrimary,
    fontWeight: '700',
    fontSize: 15,
  },
});
