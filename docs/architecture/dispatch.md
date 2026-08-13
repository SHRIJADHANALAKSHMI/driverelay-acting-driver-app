# DriveRelay — Intelligent Dispatch Architecture

## Overview

The dispatch engine is a core differentiator. It does NOT simply assign the nearest driver. It evaluates multiple factors and produces a ranked list of candidates.

## Scoring Formula

```
Driver Score = Σ (Factor Score × Weight)

Factors:
  Pickup Distance Score    × W1 (default: 0.25)
  Availability Score       × W2 (default: 0.15)
  Verification Score       × W3 (default: 0.15)
  Rating Score             × W4 (default: 0.15)
  Reliability Score        × W5 (default: 0.10)
  Destination Compat.      × W6 (default: 0.10)
  Experience Score         × W7 (default: 0.10)
```

All weights are configurable by admin.

## Factor Definitions

### Pickup Distance Score (0-100)
Based on straight-line distance from driver's current location to pickup point.
- 0-5 km → 100
- 5-10 km → 80
- 10-20 km → 60
- 20-50 km → 30
- 50+ km → 10

### Availability Score (0-100)
- Currently available, no pending jobs → 100
- Available, next job in 4+ hours → 80
- Available, next job in 2-4 hours → 50
- Not available → 0

### Verification Score (0-100)
- Fully verified (all documents) → 100
- Partially verified → 50
- Not verified → 0 (filtered out)

### Rating Score (0-100)
- 4.5+ → 100
- 4.0-4.5 → 80
- 3.5-4.0 → 60
- 3.0-3.5 → 40
- Below 3.0 → 20

### Reliability Score (0-100)
Based on cancellation rate.
- 0-2% → 100
- 2-5% → 80
- 5-10% → 50
- 10-20% → 30
- 20%+ → 10

### Destination Compatibility (0-100)
For vehicle delivery: Does the driver serve the destination area?
- Destination in primary service area → 100
- Destination in extended area → 60
- Destination outside area → 20

### Experience Score (0-100)
Based on completed trips.
- 100+ trips → 100
- 50-100 → 80
- 20-50 → 60
- 5-20 → 40
- 0-5 → 20

## Dispatch Flow

```
Booking Created
       ↓
Vehicle Validated
       ↓
Inspection Validated
       ↓
Eligible Drivers Found (status=VERIFIED, available=true)
       ↓
Drivers Filtered (service area, vehicle compatibility)
       ↓
Drivers Scored & Ranked
       ↓
Best Candidate Selected
       ↓
Driver Request Sent (with timeout)
       ↓
Accept → Assignment Confirmed
Reject / Timeout → Next Candidate
       ↓
All Exhausted → NO_DRIVERS_AVAILABLE
```

## Audit Trail

Every dispatch decision is recorded:
- Which drivers were considered
- What scores they received
- Why they were filtered out
- Who was selected
- What the response was
- Timeout events

This creates a complete audit trail for dispute resolution.
