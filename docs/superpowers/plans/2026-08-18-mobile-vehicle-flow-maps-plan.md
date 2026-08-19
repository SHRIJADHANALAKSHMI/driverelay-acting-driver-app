# DriveRelay Mobile Vehicle Flow and Maps Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Rework the mobile Add Vehicle wizard around category-filtered Indian vehicle data, preserve API persistence, and resolve or clearly diagnose the Expo/native maps crash.

**Architecture:** Keep the existing mobile screen and API boundaries. Use the existing shared vehicle catalog as the single make/model source, add pure catalog helpers for UI state and backend type mapping, and keep the wizard’s four-step presentation in `CustomerScreens.tsx`. Treat maps as an Expo runtime/dependency integration problem and verify the native path independently.

**Tech Stack:** Expo, React Native, TypeScript, React Navigation, Axios, `react-native-maps`, Vitest/available TypeScript checks.

**Spec:** Approved in chat on 2026-08-18.

## Global Constraints

- Work only on the mobile implementation and directly required shared catalog/dependency metadata.
- Preserve existing API vehicle persistence through `/vehicles`.
- Use exactly four UI categories: Two Wheeler, Four Wheeler, Commercial Vehicle, Others.
- Do not leave stale make/model state after category changes.
- Do not claim the maps crash is fixed without native-runtime verification evidence.
- Preserve unrelated existing changes in `.token-optimizer/wiki/*`.

---

### Task 1: Add catalog helpers and focused tests

**Files:**

- Create: `apps/mobile/src/data/vehicleCatalog.ts`
- Create: `apps/mobile/src/data/vehicleCatalog.test.ts`
- Modify: `packages/shared/src/vehicle-catalog.ts` only if model coverage is needed

**Interfaces:**

- `VehicleCategory = 'two_wheeler' | 'four_wheeler' | 'commercial' | 'others'`
- `getVehicleType(category): 'BIKE' | 'CAR' | 'COMMERCIAL' | 'OTHER'`
- `getManufacturers(category): string[]`
- `getModels(category, make): string[]`
- `isCatalogMake(category, make): boolean`

- [ ] Write failing tests for exact category mapping, category-filtered manufacturers, Royal Enfield model lookup, and custom-make fallback.
- [ ] Run the focused test command and confirm failure from missing helpers.
- [ ] Implement helpers using `VEHICLE_CATALOG`; return copied arrays and empty arrays for Others/custom makes.
- [ ] Run focused tests and confirm pass.
- [ ] Add missing seed models only for manufacturers exposed as curated choices.

### Task 2: Rework the Add Vehicle wizard

**Files:**

- Modify: `apps/mobile/src/screens/customer/CustomerScreens.tsx`

**Interfaces:**

- Form state stores `vehicleCategory` separately and derives backend `vehicleType` at submit.
- Curated make selection is represented by the selected make string and resolved through `isCatalogMake`.

- [ ] Add category state and reset make/model when category changes.
- [ ] Replace the five legacy category tiles with exactly four requested categories.
- [ ] Add a make search field when a fixed-category manufacturer list is active.
- [ ] Render free-text manufacturer only for Others, with fallback input for fixed categories.
- [ ] Render selectable model chips for catalog makes with models; retain a free-text model field otherwise.
- [ ] Keep fuel/transmission state selectors, step navigation, and registration step intact.
- [ ] Submit mapped backend `vehicleType`, preserving make/model/fuel/transmission and existing API flow.
- [ ] Add a lightweight vehicle preview in the wizard if the current screen does not already show one.

### Task 3: Mobile placeholder/data wiring cleanup

**Files:**

- Modify: `apps/mobile/src/screens/customer/CustomerScreens.tsx`
- Modify: `apps/mobile/src/screens/main/InspectionCameraScreen.tsx` only for explicit backend wording/handling
- Modify: `apps/mobile/src/contexts/AuthContext.tsx` only if profile refresh requires it

- [ ] Verify My Vehicles, Book, Trips, and Profile actions against existing API endpoints.
- [ ] Remove silent failure where it prevents users from understanding a failed load; retain safe empty states.
- [ ] Keep inspection upload fallback explicitly marked as backend-dependent rather than presenting mock storage as production data.
- [ ] Do not invent APIs; record missing backend functionality in the final report.

### Task 4: Diagnose and correct maps integration

**Files:**

- Modify: `apps/mobile/package.json` and lockfile only if dependency alignment is confirmed
- Modify: `apps/mobile/app.json` only if Expo configuration requires it
- Modify: `apps/mobile/src/components/TripMapView.tsx` only for a verified provider/runtime fix

- [ ] Compare package manifest and lockfile, run Expo dependency diagnostics, and inspect installed maps package metadata.
- [ ] Confirm whether the available runtime is Expo Go, a custom dev client, or a native build.
- [ ] Verify all map consumers and provider configuration.
- [ ] Apply one evidence-based fix: align dependencies, add required Expo config, or document the required native rebuild.
- [ ] Run the strongest available map/build verification and report limitations precisely.

### Task 5: Verify and hand off

**Files:**

- No additional production files.

- [ ] Run focused catalog tests.
- [ ] Run mobile TypeScript/build checks.
- [ ] Run repository checks that are available without changing unrelated files.
- [ ] Review diff and acceptance criteria.
- [ ] Report changed files, test evidence, actual maps root cause/status, and backend follow-ups.
