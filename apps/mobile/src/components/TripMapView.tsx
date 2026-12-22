import React from 'react';
import { NativeModules, View, Text, StyleSheet, Platform } from 'react-native';
import { MapPin, Navigation, Car } from 'lucide-react-native';
import { colors, radii, clayShadow } from '../theme';

interface TripMapViewProps {
  pickupLat?: number | null;
  pickupLng?: number | null;
  pickupAddress?: string;
  destinationLat?: number | null;
  destinationLng?: number | null;
  destinationAddress?: string;
  driverLat?: number | null;
  driverLng?: number | null;
  driverName?: string;
  height?: number;
}

export function TripMapView({
  pickupLat = 13.0827,
  pickupLng = 80.2707,
  pickupAddress = 'Pickup Location',
  destinationLat = 13.0405,
  destinationLng = 80.2337,
  destinationAddress = 'Destination Location',
  driverLat,
  driverLng,
  driverName,
  height = 200,
}: TripMapViewProps) {
  // Expo Go can bundle the JavaScript package without including its native
  // TurboModule. Check the module before creating Fabric map components so a
  // missing native binary degrades to the route preview instead of crashing.
  const hasNativeMapsModule = Boolean(NativeModules?.RNMapsAirModule);

  // Check if react-native-maps is available in the native runtime
  let MapView: any = null;
  let Marker: any = null;
  let Polyline: any = null;

  if (hasNativeMapsModule) {
    try {
      const Maps = require('react-native-maps');
      MapView = Maps.default || Maps.MapView;
      Marker = Maps.Marker;
      Polyline = Maps.Polyline;
    } catch (e) {
      MapView = null;
    }
  }

  const pLat = pickupLat && pickupLat !== 0 ? pickupLat : 13.0827;
  const pLng = pickupLng && pickupLng !== 0 ? pickupLng : 80.2707;
  const dLat = destinationLat && destinationLat !== 0 ? destinationLat : 13.0405;
  const dLng = destinationLng && destinationLng !== 0 ? destinationLng : 80.2337;
  const drLat = driverLat && driverLat !== 0 ? driverLat : (pLat + dLat) / 2;
  const drLng = driverLng && driverLng !== 0 ? driverLng : (pLng + dLng) / 2;

  const midLat = (pLat + dLat) / 2;
  const midLng = (pLng + dLng) / 2;
  const latDelta = Math.max(Math.abs(pLat - dLat) * 1.5, 0.05);
  const lngDelta = Math.max(Math.abs(pLng - dLng) * 1.5, 0.05);

  if (MapView && Marker) {
    return (
      <View style={[styles.mapContainer, { height }]}>
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: midLat,
            longitude: midLng,
            latitudeDelta: latDelta,
            longitudeDelta: lngDelta,
          }}
        >
          {/* Pickup Marker */}
          <Marker
            coordinate={{ latitude: pLat, longitude: pLng }}
            title="Pickup"
            description={pickupAddress}
            pinColor={colors.primary}
          />

          {/* Destination Marker */}
          <Marker
            coordinate={{ latitude: dLat, longitude: dLng }}
            title="Destination"
            description={destinationAddress}
            pinColor="#DC2626"
          />

          {/* Live Driver Marker */}
          {driverLat != null && driverLng != null && (
            <Marker
              coordinate={{ latitude: drLat, longitude: drLng }}
              title={driverName || 'Driver'}
              description="Live Position"
              pinColor={colors.secondary}
            />
          )}

          {/* Route line */}
          {Polyline && (
            <Polyline
              coordinates={[
                { latitude: pLat, longitude: pLng },
                ...(driverLat != null ? [{ latitude: drLat, longitude: drLng }] : []),
                { latitude: dLat, longitude: dLng },
              ]}
              strokeColor={colors.primary}
              strokeWidth={3}
            />
          )}
        </MapView>
      </View>
    );
  }

  // Fallback visual route preview for environments without native map tiles
  return (
    <View style={[styles.fallbackContainer, { height }]}>
      <View style={styles.fallbackHeader}>
        <View style={styles.liveIndicator}>
          <View style={styles.livePulse} />
          <Text style={styles.liveText}>GPS Route & Tracking</Text>
        </View>
      </View>

      <View style={styles.fallbackRoute}>
        <View style={styles.pointRow}>
          <View style={[styles.pointCircle, { backgroundColor: colors.primary }]}>
            <MapPin size={14} color="#FFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.pointLabel}>Pickup</Text>
            <Text style={styles.pointAddress} numberOfLines={1}>
              {pickupAddress}
            </Text>
          </View>
        </View>

        <View style={styles.routeConnector}>
          <View style={styles.connectorLine} />
          {driverLat != null && (
            <View style={styles.driverBadge}>
              <Car size={12} color="#FFF" />
              <Text style={styles.driverBadgeText}>{driverName || 'Driver en route'}</Text>
            </View>
          )}
        </View>

        <View style={styles.pointRow}>
          <View style={[styles.pointCircle, { backgroundColor: colors.danger }]}>
            <Navigation size={14} color="#FFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.pointLabel}>Destination</Text>
            <Text style={styles.pointAddress} numberOfLines={1}>
              {destinationAddress}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: {
    borderRadius: radii.xl,
    overflow: 'hidden',
    marginBottom: 16,
    ...clayShadow.raised,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  fallbackContainer: {
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.xl,
    padding: 16,
    marginBottom: 16,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  fallbackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  livePulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  liveText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.onSurface,
  },
  fallbackRoute: {
    gap: 4,
    marginVertical: 6,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pointCircle: {
    width: 26,
    height: 26,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.onSurfaceVariant,
    textTransform: 'uppercase',
  },
  pointAddress: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.onSurface,
  },
  routeConnector: {
    paddingLeft: 12,
    marginVertical: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  connectorLine: {
    width: 2,
    height: 24,
    backgroundColor: colors.outline,
  },
  driverBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  driverBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFF',
  },
});
