# DriveRelay Dispatch UI and Notifications Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the reported mobile navigation, vehicle dropdown, map, dispatch visibility, notification, and invalid handover behaviors.

**Architecture:** AuthContext owns role navigation. Existing API notifications remain durable, while mobile foreground socket/polling and native local notifications provide timely dispatch alerts. TripMapView remains the single map boundary with a safe fallback.

**Tech Stack:** Expo 57, React Native 0.81+, React Navigation 7, TypeScript, Socket.IO, Express/Drizzle.

**Spec:** `docs/superpowers/specs/2026-08-19-driverelay-dispatch-ui-notifications-design.md`

## Expo SDK version note (resolved 2026-12-22)

The mobile manifest, lockfile, and installed tree had drifted. The lockfile is the source of
truth: `expo@57.0.12` with unified `57.x` versions for Expo modules (e.g. `expo-camera`
locked at `57.0.1`, `expo-task-manager@57.0.12`) and `react-native@0.86.2`. The
`apps/mobile/package.json` ranges still describe an SDK 54 manifest (`expo ~54.0.37`,
`react-native 0.81.5`, `expo-camera ^17`, `expo-location ~19`, `expo-notifications ~0.32`,
`expo-secure-store ~15`, `expo-font ~14`, `expo-status-bar ~3`), and parts of
`node_modules` match the old SDK 54 set. Before any dependency change, run
`npm install --legacy-peer-deps` inside `apps/mobile` to realign the manifest and tree to
SDK 57, and consult the versioned SDK 57 docs (https://docs.expo.dev/versions/v57.0.0/) as
required by `apps/mobile/AGENTS.md`. Do not trust the old "SDK 54" references in docs.

## Global Constraints

- Keep the implementation scoped to DriveRelay mobile and minimal supporting API/shared contracts.
- Do not claim native map or closed-app push verification without a rebuilt native client.
- Preserve unrelated existing worktree changes.

### Task 1: Navigation and transition regression shields

- [x] Add pure tests for post-auth route selection and valid handover progression.
- [x] Remove imperative tab replacement from LoginScreen and use AuthContext state.
- [x] Change driver action rendering so inspection/handover states are sequential.

### Task 2: Vehicle dropdown and booking map

- [x] Improve the visible vehicle control to match the requested dropdown affordance.
- [x] Always render the route map/preview in booking review from selected coordinates.
- [x] Preserve accessible labels and fallback behavior when native maps are missing.

### Task 3: Persistent driver dispatch alerts

- [x] Add a reusable mobile dispatch alert hook using API polling, app focus, and socket events.
- [x] Load `/notifications`/dispatch data on driver home and requests screens.
- [x] Add native local-notification integration only if the installed Expo dependency supports it; otherwise retain an explicit fallback.

### Task 4: Verification

- [x] Run focused mobile tests and TypeScript.
- [x] Run shared/API tests and inspect the final diff for unrelated changes.
- [x] Report runtime-only limits explicitly.

## Verification record (2026-12-22)

- `apps/mobile`: `npm test` → 7 files / 16 tests passed; `npm run typecheck` clean.
- `services/api`: vitest → 3 files / 5 tests passed; `tsc --noEmit` clean.
- `packages/shared`: vitest → 1 file / 1 test passed (converted from `node:test` to vitest);
  `tsc --noEmit` clean; `test` script + vitest devDependency added so `turbo run test`
  covers it.
- `apps/web`: `test` script now `vitest run --passWithNoTests` (web has no suites yet);
  `tsc --noEmit` clean.
- Mobile suites were converted from `node:test` style to vitest style and a mobile
  `test`/`typecheck` script plus `vitest` devDependency were added so `turbo run test`
  includes mobile.
- Driver home now also loads `/notifications` and renders the latest alerts (dispatch
  offers deep-link to the Requests tab).
- Theme tokens were rethemed away from teal/terracotta to the off-white + coral/lavender
  palette (`apps/mobile/src/theme.ts`, `apps/web/src/styles/index.css`,
  `apps/web/src/pages/public/HomePage.tsx` hex literals, `apps/mobile/app.json` adaptive
  icon background, plus stray hardcoded literals in `App.tsx`, `LoginScreen.tsx`,
  `ScreenShell.tsx`, `TripMapView.tsx`).

## Runtime-only limits (explicit)

- No TiDB credentials in this environment: dispatch/socket/notification endpoints were
  verified by route mounting and typecheck only; the end-to-end booking → dispatch →
  accept flow still needs a live database run.
- Expo Go cannot exercise `expo-notifications` push or native maps: the hook keeps an
  explicit Expo Go guard, and native map/push behavior requires a rebuilt dev client.
- Dead stub routers remain in the tree (`services/api/src/bookings/bookings.router.ts`,
  `drivers/drivers.router.ts`, `auth/auth.router.ts`); the mounted routers are the
  `*.controller.ts` implementations. Removal is a separate cleanup commit.
