# DriveRelay — Real-time Tracking Architecture

## Overview

Live vehicle tracking during trips uses a combination of mobile GPS capture, WebSocket communication, and server-side location storage.

## Data Flow

```
Driver Mobile (GPS)
       ↓
Location Update (HTTP POST or WebSocket)
       ↓
API Server
       ├── Store in TiDB (trip_locations)
       └── Broadcast via Socket.io
              ↓
Customer Web/Mobile (Map Update)
```

## Location Update Frequency

| Context | Interval | Distance |
|---|---|---|
| Active trip (foreground) | 5 seconds | 10 meters |
| Active trip (background) | 10 seconds | 20 meters |
| No active trip | Disabled | Disabled |

## Location Data

Each location point:
```json
{
  "lat": 11.0168,
  "lng": 76.9558,
  "accuracy": 8.5,
  "speed": 45.2,
  "heading": 125.0,
  "altitude": 420.0,
  "timestamp": "2026-08-13T10:30:15Z"
}
```

## Location Freshness

The UI must display location freshness:
- "Live" (< 10 seconds)
- "Updated 18 seconds ago"
- "Updated 2 minutes ago"
- "Location unavailable" (> 5 minutes)

## Edge Cases

| Scenario | Handling |
|---|---|
| GPS disabled | Prompt user to enable |
| Poor GPS accuracy | Show accuracy indicator, don't discard |
| Background app (Android) | Foreground service notification |
| Background app (iOS) | Background location mode |
| Network loss | Queue locations locally, upload on reconnect |
| Battery restrictions | Adjust update frequency |
| Delayed updates | Show staleness indicator |

## Route Intelligence

### Before Trip
- Calculate recommended route (Google Maps Directions API)
- Planned distance and duration
- Store as route_snapshot (type: PLANNED)

### During Trip
- Accumulate GPS distance (haversine between consecutive points)
- Detect route deviation
- Track stops (speed = 0 for > 3 minutes)
- Calculate current progress percentage

### After Trip
- Store actual route as route_snapshot (type: ACTUAL)
- Compare planned vs actual distance
- GPS distance vs odometer distance reconciliation

## Distance Reconciliation

```
Planned Distance:     507 km
GPS Distance:         521 km
Odometer Distance:    521 km
GPS Difference:       +14 km (+2.8%)
Odometer Difference:  0 km (0%)
Status:               CONSISTENT
```

Thresholds:
- CONSISTENT: < 5% difference
- MINOR_DIFFERENCE: 5-15% difference
- SIGNIFICANT_DIFFERENCE: > 15% difference
- UNABLE_TO_VERIFY: Missing data
