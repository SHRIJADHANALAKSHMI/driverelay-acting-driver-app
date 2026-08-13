# DriveRelay — Mobile Architecture

## Technology

- **Framework**: React Native with Expo (SDK 53)
- **Language**: TypeScript
- **Navigation**: React Navigation (stack + tab)
- **State**: React Context + AsyncStorage
- **Camera**: expo-camera
- **Location**: expo-location + expo-task-manager
- **Notifications**: expo-notifications
- **Secure Storage**: expo-secure-store

## Role-Based Experience

The mobile app serves both customers and drivers from a single codebase.

### Customer Screens
Splash → Onboarding → Login/Register → Home → Vehicle List → Add Vehicle →
Create Booking → Select Destination → Inspection → Camera → Photo Review →
Inspection Summary → Searching Driver → Driver Assigned → Live Tracking →
Trip Complete → AI Report → History → Notifications → Profile → Support

### Driver Screens
Splash → Login/Register → Verification → Availability → Job Requests →
Job Details → Accept/Reject → Navigation → Arrived → Handover Inspection →
Handover → Trip Started → Live Trip → Trip Pause → Destination →
Final Inspection → Trip Completion → Report → History → Earnings →
Performance → Profile → Support

## Background Location Tracking

Using `expo-location` + `expo-task-manager`:

```javascript
// Defined at module scope
TaskManager.defineTask(LOCATION_TASK_NAME, ({ data, error }) => {
  const { locations } = data;
  // Queue location for upload
});

// Started when trip begins
Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
  accuracy: Location.Accuracy.BestForNavigation,
  timeInterval: 5000,
  distanceInterval: 10,
  foregroundService: {
    notificationTitle: "DriveRelay",
    notificationBody: "Tracking your trip location",
  },
});
```

### Platform Configuration
```json
{
  "expo": {
    "plugins": [
      ["expo-location", {
        "isIosBackgroundLocationEnabled": true,
        "isAndroidBackgroundLocationEnabled": true
      }]
    ]
  }
}
```

## Offline Support

Inspection photos survive connectivity issues:
```
Capture → Local Queue → Upload → Server Confirmation → Mark Synced
```

Location events are queued when offline and uploaded when connectivity returns.

## Permissions

| Permission | Platform | When |
|---|---|---|
| Camera | Both | Inspection photo capture |
| Location (foreground) | Both | Trip tracking |
| Location (background) | Both | Driver trip tracking |
| Notifications | Both | Trip updates |
| Photo Library | Both | Photo review |
