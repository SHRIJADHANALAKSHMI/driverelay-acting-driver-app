import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { api } from './api';
import { getSocket } from './socket';

// ─── Expo Go guard ────────────────────────────────────────────────────────────
// expo-notifications remote push was removed from Expo Go in SDK 53.
// We check appOwnership at runtime so the module is safe to import in Expo Go;
// all Notifications.* calls are skipped and no error is thrown.
const isExpoGo = Constants.appOwnership === 'expo';

const DISPATCH_CATEGORY = 'DRIVER_DISPATCH_OFFER';

export function useDispatchAlerts(enabled: boolean): void {
  const seenIds = useRef(new Set<string>());
  const activeRef = useRef(true);

  useEffect(() => {
    // Skip entirely when running inside Expo Go (SDK 53+: push not supported)
    if (!enabled || isExpoGo) return;

    // Register notification handler once inside the effect (not at module level)
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });

    let mounted = true;
    const configure = async () => {
      let permission = await Notifications.getPermissionsAsync();
      if (permission.status !== 'granted') permission = await Notifications.requestPermissionsAsync();
      if (permission.status !== 'granted') return;
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('driver-dispatch', {
          name: 'Driver job requests',
          importance: Notifications.AndroidImportance.MAX,
          sound: 'default',
        });
      }
      await Notifications.setNotificationCategoryAsync(DISPATCH_CATEGORY, [
        { identifier: 'accept', buttonTitle: 'Accept', options: { opensAppToForeground: true } },
        { identifier: 'reject', buttonTitle: 'Reject', options: { opensAppToForeground: true, isDestructive: true } },
      ]);
      try {
        const projectId = Constants.expoConfig?.extra?.eas?.projectId || (Constants as any).easConfig?.projectId;
        const pushToken = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
        await api.post('/notifications/push-token', { token: pushToken, platform: Platform.OS });
      } catch {
        // Push registration is unavailable in Expo Go or before an EAS project is configured.
      }
    };

    const showNewOffers = async () => {
      if (!activeRef.current || !mounted) return;
      try {
        const [dispatchResponse, notificationResponse] = await Promise.all([
          api.get('/bookings/dispatch'),
          api.get('/notifications'),
        ]);
        const requests = dispatchResponse.data.data || [];
        const offers = (notificationResponse.data.data || []).filter((n: any) => n.type === 'DISPATCH_OFFER');
        for (const request of requests) {
          const id = String(request.id);
          if (seenIds.current.has(id)) continue;
          seenIds.current.add(id);
          const notification = offers.find((item: any) => String(item.referenceId) === String(request.bookingId));
          await Notifications.scheduleNotificationAsync({
            content: {
              title: notification?.title || 'New booking offer',
              body: notification?.body || `${request.pickupAddress} → ${request.destinationAddress}`,
              sound: 'default',
              categoryIdentifier: DISPATCH_CATEGORY,
              data: { dispatchId: id },
            },
            trigger: null,
          });
        }
      } catch {
        // Polling remains best-effort; the durable notification feed is still available.
      }
    };

    void configure();
    void showNewOffers();
    const interval = setInterval(showNewOffers, 6000);
    const appState = (next: AppStateStatus) => {
      activeRef.current = next === 'active';
      if (activeRef.current) void showNewOffers();
    };
    const subscription = AppState.addEventListener('change', appState);
    let socketCleanup: (() => void) | undefined;
    void getSocket().then((socket) => {
      const onDispatch = () => void showNewOffers();
      socket.on('dispatch:offer', onDispatch);
      socketCleanup = () => socket.off('dispatch:offer', onDispatch);
    }).catch(() => { });

    return () => {
      mounted = false;
      clearInterval(interval);
      subscription.remove();
      socketCleanup?.();
    };
  }, [enabled]);

  useEffect(() => {
    // Skip in Expo Go — notification response listener is also unsupported
    if (!enabled || isExpoGo) return;
    const response = Notifications.addNotificationResponseReceivedListener(async ({ actionIdentifier, notification }) => {
      const dispatchId = notification.request.content.data?.dispatchId;
      if (!dispatchId || !['accept', 'reject'].includes(actionIdentifier)) return;
      try {
        await api.post(`/bookings/dispatch/${String(dispatchId)}/${actionIdentifier}`);
      } catch {
        // The driver can retry from the Requests tab if the offer expired meanwhile.
      }
    });
    return () => response.remove();
  }, [enabled]);
}
