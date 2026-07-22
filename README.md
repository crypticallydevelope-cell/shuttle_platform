# Enterprise Shuttle Management Platform — Backend Core (Phase 1)

This is the **foundation layer** of the platform described in the master prompt:
a multi-tenant NestJS + PostgreSQL + Prisma backend covering auth/RBAC,
organizations & subscriptions, staff/driver/vehicle/route management, and a
concurrency-safe booking engine with live-tracking sockets. The four
client apps (Owner Panel, Org Dashboard, Driver App, Passenger App) are not
included yet — see **Roadmap** below.

## What's implemented

- **Multi-tenancy**: every tenant-owned row carries `organizationId`; a
  `TenantGuard` blocks cross-tenant access at the request layer and every
  service query filters by `organizationId` as well (defense in depth).
- **Auth**: register/login, JWT access tokens (15 min) + rotating, hashed
  refresh tokens (30 days) stored server-side so they can be revoked.
- **RBAC**: `PLATFORM_OWNER`, `ORG_ADMIN`, `DISPATCHER`, `DRIVER`, `PASSENGER`
  enforced via `@Roles()` + `RolesGuard`.
- **Organizations**: create/suspend/activate/delete, subscription plans
  (Trial/Premium/Enterprise) with expiry + renewal, and a helper method
  (`expireOverdueSubscriptions`) meant to run on a daily cron.
- **Drivers, Vehicles, Routes, Pickup Points, Schedules**: full CRUD,
  tenant-scoped.
- **Booking engine**: passenger books a route + departure time → the
  service finds-or-creates the concrete `Trip`, then inside a DB
  transaction checks remaining seats against vehicle capacity and either
  `CONFIRM`s or `WAITLIST`s the booking, preventing overbooking under
  concurrent requests. Cancelling a confirmed seat auto-promotes the
  oldest waitlisted booking on that trip.
- **Live tracking**: a Socket.IO gateway (`/tracking` namespace) with
  per-organization-per-trip rooms so drivers broadcast GPS and passengers
  subscribe, without leaking data across tenants.
- **Swagger** docs at `/api/docs`, global validation, Helmet, rate limiting.

## Not yet built (see Roadmap)

Notifications (FCM), analytics/reporting endpoints, support tickets logic,
audit-log write-through on every mutation, file/photo uploads (S3/GCS),
the four client applications, CI/CD, and automated tests.

## Running it locally

Requires Docker (for Postgres + Redis) and Node 20+.

```bash
cp .env.example .env
docker compose up -d postgres redis

npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm run start:dev
```

API: `http://localhost:3000/api/v1`
Swagger: `http://localhost:3000/api/docs`

Seeded logins (password `Passw0rd!` for both):
- `owner@shuttleplatform.com` — Platform Owner
- `admin@demo-hotel.com` — Org Admin for the "Demo Grand Hotel" tenant

### Typical flow to try out the booking engine

1. `POST /auth/login` as the org admin → get an access token.
2. `POST /organizations/:orgId/pickup-points` — create 2+ points.
3. `POST /organizations/:orgId/vehicles` — add a vehicle.
4. `POST /organizations/:orgId/users` with `role: DRIVER` → then
   `POST /organizations/:orgId/drivers` to create the driver profile,
   then `PATCH /organizations/:orgId/vehicles/:id` to assign it.
5. `POST /organizations/:orgId/routes` with the stops in order.
6. `POST /auth/register` as a passenger for that `organizationId`.
7. `POST /organizations/:orgId/bookings` as the passenger, with the
   route id, pickup/destination point ids, and a departure time — watch
   it create a `Trip` and confirm the seat.

## Roadmap (suggested phases)

1. **This phase** — backend core (done).
2. **Notifications + Analytics APIs** — FCM push, trip-reminder jobs via
   BullMQ, occupancy/revenue/driver-performance aggregation endpoints.
3. **Organization Dashboard (Web)** — React/Next.js admin consuming this
   API: driver/vehicle/route management, live map, bookings table.
4. **Platform Owner Panel (Web)** — tenant management, global analytics,
   subscription billing screens.
5. **Passenger App (Flutter)** — booking flow, live tracking map, QR
   boarding pass.
6. **Driver App (Flutter)** — assigned trips, navigation, boarding list,
   SOS, offline mode.
7. **Hardening** — unit/integration/e2e tests, CI/CD, audit-log
   middleware on all mutations, load testing, deployment guide.

Each phase is a substantial project on its own — happy to start any of
them next; just say which.

## Architecture notes

- **Why Trip is separate from Route+Booking**: a `Route` is the reusable
  template (stops, schedule); a `Trip` is one dated occurrence with a
  specific vehicle/driver and a running `seatsBooked` counter. This is
  what lets the booking engine do a single atomic capacity check instead
  of re-summing all bookings on every request.
- **Why refresh tokens are hashed and stored in the DB**: lets a
  compromised device be revoked (`/auth/logout`) without waiting for
  natural expiry, and supports "log out of all devices" (delete all rows
  for a user) later.
- **Subscription enforcement**: kept as a service-level check (in
  `BookingsService.create` and `AuthService.login`) rather than a global
  guard, because the master prompt requires different behavior per
  action — passengers can still view history, but not book, once expired.
