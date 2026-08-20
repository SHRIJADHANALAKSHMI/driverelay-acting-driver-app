# DriveRelay Dispatch UI and Notifications Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the reported mobile navigation, vehicle dropdown, map, dispatch visibility, notification, and invalid handover behaviors.

**Architecture:** AuthContext owns role navigation. Existing API notifications remain durable, while mobile foreground socket/polling and native local notifications provide timely dispatch alerts. TripMapView remains the single map boundary with a safe fallback.

**Tech Stack:** Expo 54, React Native 0.81, React Navigation 7, TypeScript, Socket.IO, Express/Drizzle.

**Spec:** `docs/superpowers/specs/2026-08-19-driverelay-dispatch-ui-notifications-design.md`

## Global Constraints

- Keep the implementation scoped to DriveRelay mobile and minimal supporting API/shared contracts.
- Do not claim native map or closed-app push verification without a rebuilt native client.
- Preserve unrelated existing worktree changes.

### Task 1: Navigation and transition regression shields

- [ ] Add pure tests for post-auth route selection and valid handover progression.
- [ ] Remove imperative tab replacement from LoginScreen and use AuthContext state.
- [ ] Change driver action rendering so inspection/handover states are sequential.

### Task 2: Vehicle dropdown and booking map

- [ ] Improve the visible vehicle control to match the requested dropdown affordance.
- [ ] Always render the route map/preview in booking review from selected coordinates.
- [ ] Preserve accessible labels and fallback behavior when native maps are missing.

### Task 3: Persistent driver dispatch alerts

- [ ] Add a reusable mobile dispatch alert hook using API polling, app focus, and socket events.
- [ ] Load `/notifications`/dispatch data on driver home and requests screens.
- [ ] Add native local-notification integration only if the installed Expo dependency supports it; otherwise retain an explicit fallback.

### Task 4: Verification

- [ ] Run focused mobile tests and TypeScript.
- [ ] Run shared/API tests and inspect the final diff for unrelated changes.
- [ ] Report runtime-only limits explicitly.
