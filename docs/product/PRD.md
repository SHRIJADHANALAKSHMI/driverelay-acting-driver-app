# DriveRelay — Product Requirements Document

## Product Vision

DriveRelay is a **trusted digital custody and intelligent dispatch platform for customer-owned vehicles**. It allows vehicle owners to hire verified temporary/on-demand drivers to drive their own vehicles — for vehicle delivery between cities or personal/family driver needs.

**Core Promise: Hand over the keys. Keep control.**

---

## Use Cases

### 1. Vehicle Delivery
A vehicle owner needs their vehicle transported between cities (e.g., Coimbatore → Chennai) while they travel separately. A verified driver picks up the vehicle, drives it to the destination with full inspection, tracking, and AI-powered condition reporting.

### 2. Personal / Family Driver
A vehicle owner needs a temporary driver for their own car — family temple visits, errands, events. Same trust layer: verified driver, inspection, tracking, report.

---

## Core Pillars

1. **Verified Driver** — Identity and license verification before any assignment
2. **Intelligent Dispatch** — Multi-factor scoring (not just nearest driver)
3. **Guided Vehicle Inspection** — 13-point standardized photo inspection
4. **AI Photo Analysis** — Image quality validation, odometer OCR, condition comparison
5. **Live Vehicle Tracking** — Real-time GPS with route intelligence
6. **Route Intelligence** — Planned vs actual route with GPS/odometer reconciliation
7. **Digital Handover Evidence** — Timestamped, GPS-tagged inspection records
8. **AI-Generated Trip Report** — Comprehensive condition comparison and trip analysis

---

## Product Positioning

> This is NOT another driver booking application.
> This is a digital chain of trust for customer-owned vehicles.

The platform's value is not connecting a customer to a driver — it is creating an auditable evidence trail: who drove, what condition, where it went, how far, and what changed.

---

## MVP Scope

### Included in MVP
- Customer authentication and registration
- Driver authentication and registration
- Driver verification workflow
- Vehicle registration and management
- Booking creation (vehicle delivery + personal driver)
- Guided 13-point photo inspection (3 stages)
- Image quality validation
- Odometer OCR
- Intelligent dispatch (multi-factor scoring)
- Driver acceptance/rejection
- Live GPS tracking
- Route calculation and distance analysis
- Final inspection and before/after comparison
- AI vehicle condition analysis
- AI-generated trip report
- Customer web dashboard
- Driver web dashboard
- Admin dashboard
- Android application
- iOS application
- TiDB Cloud database
- Vercel web deployment
- Render backend deployment

### Excluded from MVP
- Insurance integration
- Legal forensic certification
- Advanced predictive maintenance
- Autonomous driving
- International expansion
- OBD integration
- Advanced fleet optimization
- Complex corporate billing
- Video analysis
- Voice assistant / Chatbot
- Advanced fraud detection

---

## Inspection Categories (13 required)

1. Front
2. Front-left
3. Front-right
4. Rear
5. Rear-left
6. Rear-right
7. Left side
8. Right side
9. Interior
10. Dashboard
11. Odometer
12. Tyres
13. Existing damage

---

## Three Inspection Stages

| Stage | Who | When | Purpose |
|---|---|---|---|
| A | Customer | Before handover | Establish initial condition |
| B | Driver | At handover | Verify and confirm condition |
| C | Driver | At destination | Final condition + AI comparison |

---

## Booking State Machine

```
DRAFT → REQUESTED → SEARCHING_DRIVER → DRIVER_ASSIGNED →
DRIVER_EN_ROUTE → DRIVER_ARRIVED → INSPECTION_PENDING →
INSPECTION_COMPLETED → HANDOVER_PENDING → VEHICLE_HANDED_OVER →
TRIP_STARTED → TRIP_IN_PROGRESS → DESTINATION_REACHED →
FINAL_INSPECTION_PENDING → FINAL_INSPECTION_COMPLETED →
TRIP_COMPLETED → REPORT_PROCESSING → REPORT_READY
```

Additional terminal states: CANCELLED, DISPUTED

No arbitrary state transitions allowed. All transitions are validated.

---

## AI Language Rules

The AI system MUST NOT produce:
- "Driver definitely damaged the vehicle"
- "Vehicle has 100% no damage"

The AI system MUST produce:
- "A possible new scratch was detected in the lower-right bumper region."
- "No significant visual difference was detected."
- "The available photographs are insufficient to determine whether a new change occurred."

AI reports are informational, not legal/forensic determinations.
