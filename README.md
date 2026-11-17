> [!NOTE]
> The system is deployed on Render at https://six91-itcs258-691-itcs258-project-group-2.onrender.com/.

# 0. Sample Data for Quick Testing
```json
{
    // ===== Admin One (U001) Register and Login =====
    // "name": "Admin One",
    "email": "admin1@mail.com", // for login
    "password": "pass123" // for login
    // "role": "Admin"

    // ===== Regular (user) (U029) Register and Login =====
    // "name": "User 29",
    // "email": "user29@mail.com", // for login
    // "password": "pass123" // for login
    // "role": "Regular"

    // ===== Create Booking =====
    // "room_id": "R049",
    // "check_in_datetime": "2026-12-13T13:13:13+00:00",
    // "check_out_datetime": "2026-12-14T14:14:14+00:00"
    // "status": "Cancelled" // only for users to cancel a booking
    
    // ===== Update Booking for Admin =====
    // "check_in_datetime": "2026-03-03T03:03:03+00:00",
    // "check_out_datetime": "2026-09-09T09:09:09+00:00",
    // "status": "Paid"
}
```

# 1. Project Overview and Architecture

## 1.1 Technical Stack
- **Programming Language:** TypeScript
- **Backend Framework:** NestJS
- **Database:** Supabase (PostgreSQL) with Prisma ORM
- **Authentication:** JWT (JSON Web Token)
- **API Documentation:** Swagger UI with OpenAPI
- **Caching and Rate Limiting:** Redis
- **Testing:** Jest and Supertest
- **Containerization:** Docker and Docker Compose
- **Deployment:** Render

## 1.2 System Architecture Diagram

```mermaid
flowchart TD

subgraph group_clientlayer["Clients and testing"]
  node_clients(("API clients<br/>Web, Mobile, Postman, cURL"))
  node_swagger["Swagger UI / OpenAPI<br/>/api-docs"]
  node_tests["Test suite<br/>Jest + Supertest: unit, integration, E2E"]
end

subgraph group_infra["Containerization and deployment"]
  node_render["Render<br/>production web service"]
  node_compose["Docker Compose<br/>app 8080 to 3000, Redis 6379"]
  node_github["GitHub Actions CI/CD<br/>build, test, prisma generate"]
end

subgraph group_entry["HTTP entrypoints"]
  node_app["NestJS app<br/>[app.module.ts]"]
  node_health["Health endpoint<br/>/health<br/>[app.controller.ts]"]
end

subgraph group_runtime["Application runtime (global pipeline)"]
  node_throttler["Throttler guard<br/>100 requests / 15 min"]
  node_errors["Exception filter<br/>[all-exceptions.filter.ts]"]
  node_validation["Validation pipe<br/>class-validator + class-transformer"]
end

subgraph group_identity["Authentication and Authorization"]
  node_authapi["Auth API<br/>/auth/register, /auth/login, /auth/update/:id<br/>[auth.controller.ts]"]
  node_authlogic["Auth service<br/>[auth.service.ts]"]
  node_jwtguard["JWT guard<br/>[jwt.auth.guard.ts]"]
  node_passport["Passport JWT strategy<br/>secret check + bcrypt<br/>[jwt.strategy.ts]"]
  node_rolesguard["Role guard<br/>Admin / Regular<br/>[roles.guard.ts]"]
  node_usersapi["Users API<br/>/users"]
  node_userslogic["User service<br/>[users.service.ts]"]
end

subgraph group_domain["Hotel operations"]
  node_roomsapi["Rooms API<br/>/rooms, search, active, activate, deactivate"]
  node_roomslogic["Room service<br/>[rooms.service.ts]"]
  node_bookingsapi["Bookings API<br/>/bookings"]
  node_bookingslogic["Booking service"]
  node_notificationsapi["Notifications API<br/>/notifications"]
  node_notificationslogic["Notification service"]
end

subgraph group_persistence["Persistence and cache"]
  node_prisma["Prisma service<br/>@prisma/client + adapter-pg<br/>[prisma.service.ts]"]
  node_pooler["Supabase PgBouncer pooler<br/>port 6543 / DATABASE_URL"]
  node_direct["Direct connection<br/>port 5432 / DIRECT_URL"]
  node_postgres[("PostgreSQL<br/>Supabase")]
  node_cachemanager["Cache manager<br/>cache-manager-redis-yet"]
  node_redis[("Redis cache<br/>hotel-redis:6379")]
  node_memory[("Memory fallback<br/>used when Redis is down")]
end

subgraph group_tables["Tables (schema.prisma)"]
  node_t_users[("users<br/>user_id PK, email unique<br/>password bcrypt, role")]
  node_t_room[("room<br/>room_id PK, capacity<br/>price_per_night, is_active")]
  node_t_booking[("booking<br/>booking_id PK, check-in/out<br/>status")]
  node_t_notif[("notification_event<br/>event_id PK, event_type<br/>booking_id FK, user_id FK")]
end

node_clients -->|"sends HTTP"| node_app
node_swagger -->|"explores API"| node_app
node_tests -->|"automated HTTP tests"| node_app

node_github -.->|"CI/CD"| node_render
node_render -.->|"hosts"| node_app
node_compose -.->|"orchestrates"| node_app
node_compose -.->|"orchestrates"| node_redis

node_app -->|"registers module"| node_authapi
node_app -->|"registers module"| node_usersapi
node_app -->|"registers module"| node_roomsapi
node_app -->|"registers module"| node_bookingsapi
node_app -->|"registers module"| node_notificationsapi
node_app -->|"registers controller"| node_health
node_app -->|"installs guard"| node_throttler
node_app -->|"installs filter"| node_errors
node_app -->|"installs pipe"| node_validation

node_throttler --> node_errors
node_errors --> node_validation
node_validation --> node_jwtguard
node_jwtguard -.->|"validates token"| node_passport
node_jwtguard -->|"then checks role"| node_rolesguard
node_jwtguard -->|"protects"| node_usersapi & node_roomsapi & node_bookingsapi & node_notificationsapi
node_rolesguard -->|"enforces roles"| node_usersapi & node_roomsapi & node_bookingsapi & node_notificationsapi
node_jwtguard -->|"loads identity"| node_userslogic

node_health -->|"checks connection"| node_prisma
node_authapi -->|"delegates to"| node_authlogic
node_authlogic -->|"reads and writes"| node_prisma
node_usersapi -->|"delegates to"| node_userslogic
node_userslogic -->|"reads and writes"| node_prisma
node_roomsapi -->|"delegates to"| node_roomslogic
node_roomslogic -->|"queries"| node_prisma
node_bookingsapi -->|"delegates to"| node_bookingslogic
node_bookingslogic -->|"queries"| node_prisma
node_notificationsapi -->|"delegates to"| node_notificationslogic
node_notificationslogic -->|"queries"| node_prisma

node_app -->|"imports module"| node_prisma
node_prisma -->|"pooled queries"| node_pooler
node_prisma -.->|"migrations"| node_direct
node_pooler --> node_postgres
node_direct -.-> node_postgres
node_postgres -->|"stores"| node_t_users & node_t_room & node_t_booking & node_t_notif

node_app -->|"configures cache"| node_cachemanager
node_roomsapi -.->|"CacheInterceptor"| node_cachemanager
node_cachemanager -->|"stores entries"| node_redis
node_cachemanager -.->|"fallback cache"| node_memory

click node_app "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/app.module.ts"
click node_health "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/app.controller.ts"
click node_authapi "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/auth/auth.controller.ts"
click node_authlogic "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/auth/auth.service.ts"
click node_jwtguard "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/auth/guards/jwt.auth.guard.ts"
click node_passport "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/auth/strategies/jwt.strategy.ts"
click node_rolesguard "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/auth/guards/roles.guard.ts"
click node_usersapi "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/api/users/users.controller.ts"
click node_userslogic "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/api/users/users.service.ts"
click node_roomsapi "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/api/rooms/rooms.controller.ts"
click node_roomslogic "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/api/rooms/rooms.service.ts"
click node_bookingsapi "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/api/bookings/bookings.controller.ts"
click node_bookingslogic "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/api/bookings/bookings.service.ts"
click node_notificationsapi "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/api/notifications/notifications.controller.ts"
click node_notificationslogic "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/api/notifications/notifications.service.ts"
click node_errors "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/common/filters/all-exceptions.filter.ts"
click node_prisma "https://github.com/waris-sri/691-itcs258-691-itcs258-project-group-2/blob/main/hotel-booking-system/src/prisma/prisma.service.ts"

classDef toneNeutral fill:#f8fafc,stroke:#334155,stroke-width:1.5px,color:#0f172a
classDef toneBlue fill:#dbeafe,stroke:#2563eb,stroke-width:1.5px,color:#172554
classDef toneAmber fill:#fef3c7,stroke:#d97706,stroke-width:1.5px,color:#78350f
classDef toneMint fill:#dcfce7,stroke:#16a34a,stroke-width:1.5px,color:#14532d
classDef toneRose fill:#ffe4e6,stroke:#e11d48,stroke-width:1.5px,color:#881337
classDef toneIndigo fill:#e0e7ff,stroke:#4f46e5,stroke-width:1.5px,color:#312e81
classDef toneTeal fill:#ccfbf1,stroke:#0f766e,stroke-width:1.5px,color:#134e4a
class node_app,node_health,node_clients,node_swagger,node_tests toneBlue
class node_roomsapi,node_roomslogic,node_bookingsapi,node_bookingslogic,node_notificationsapi,node_notificationslogic toneAmber
class node_authapi,node_authlogic,node_jwtguard,node_passport,node_rolesguard,node_usersapi,node_userslogic toneMint
class node_errors,node_throttler,node_validation toneRose
class node_prisma,node_pooler,node_direct,node_postgres,node_cachemanager,node_redis,node_memory,node_t_users,node_t_room,node_t_booking,node_t_notif toneIndigo
class node_render,node_compose,node_github toneTeal

```

# 2. How to Run in Development

## 2.1 With Docker

### Run the following command to start Redis server in Docker
```bash
docker network create hotel-net
docker run -d --name hotel-redis --network hotel-net -p 127.0.0.1:6379:6379 redis:alpine
```

### Then, run the following command to start the project's server in Docker
```bash
# Change the current directory to `hotel-booking-system/` first.
docker build -t project-hotel_booking .
docker run -d --name hotel-api --network hotel-net -p 127.0.0.1:8080:3000 --env-file .env project-hotel_booking
```

### Example commands to log in
> [!NOTE]
> - `-L`: follows HTTP redirection
> - `-X`: specifies HTTP method

**For Windows:**

> [!NOTE]
> Always use the `--%` flag to stop parsing tokens.

```bash
curl.exe --% -L -X POST http://localhost:8080/users/login -H "Content-Type: application/json" -d "{\"email\": \"admin1@mail.com\", \"password\": \"pass123\"}"
```

**For macOS/Linux:**

```bash
curl -L -X POST http://localhost:8080/users/login -H "Content-Type: application/json" -d "{\"email\": \"admin1@mail.com\", \"password\": \"pass123\"}"
```

## 2.2 Without Docker (Local)

> [!NOTE]
> This will run the system without Redis and falls back to using in-memory cache instead, since Redis is usually run in a Docker container.

* `cd` to `hotel-booking-system/`.
* Run `npm i` to install potential missing dependencies.
* Run `npm run start`.

# 3. API Usage Examples and Documentation

## 3.1 If you ran with Docker

* If haven't already, perform the steps in Section 3.1 to run the project with Docker.
* When the build is done and up running, go to `http://localhost:8080/api-docs/` in your browser.

## 3.2 If you ran without Docker (locally)

* `cd` to `hotel-booking-system/`.
* Run `npm i` to install potential missing dependencies.
* Run `npm run start`.
* In your browser, go to `http://localhost:3000/api-docs/`.

# 4. API Testing Document

* `cd` to `hotel-booking-system/`.
* To run unit and integration tests, run `npm run test`.
* * To run end-to-end (E2E) tests, run `npm run test:e2e`.

# 5. System Architecture and Deployment

> [!NOTE]
> Optional fields are marked with `?`.

### Table: `booking`

| Field                | Required (Y) | Type             | Notes                                                                     |
|----------------------|--------------|------------------|---------------------------------------------------------------------------|
| `booking_id`         | Y            | `VarChar(25)`    | _(PK)_ **System-generated** (`B001`, `B002`, ...)                         |
| `check_in_datetime`  | Y            | `Timestamptz(6)` | Check-in time <br> Format: 2026-09-03 11:00:00+00                         |
| `check_out_datetime` | Y            | `Timestamptz(6)` | Check-out time <br> Format: 2026-09-03 11:00:00+00                        |
| `status`             |              | `room_status?`   | `Pending`, `Approved`, `Cancelled`, `Paid` <br> Default: `Pending`        |
| `created_at`         |              | `Timestamptz(6)?`| **System-generated** (default `now()`)                                    |
| `user_id`            |              | `VarChar(25)?`   | _(FK)_ → `users.user_id`                                                  |
| `room_id`            |              | `VarChar(25)?`   | _(FK)_ → `room.room_id`                                                   |

### Table: `notification_event`

| Field        | Required (Y) | Type                      | Notes                                              |
|--------------|--------------|---------------------------|----------------------------------------------------|
| `event_id`   | Y            | `VarChar(25)`             | _(PK)_ **System-generated** (`N001`, `N002`, ...)  |
| `event_type` | Y            | `notification_event_type` | `Created`, `Cancelled`, `Status_Changed`           |
| `message`    | Y            | `VarChar(255)`            | Notification message                               |
| `created_at` |              | `Timestamptz(6)?`         | **System-generated** (default `now()`)             |
| `booking_id` |              | `VarChar(25)?`            | _(FK)_ → `booking.booking_id`                      |
| `user_id`    |              | `VarChar(25)?`            | _(FK)_ → `users.user_id`                           |

### Table: `room`

| Field             | Required (Y) | Type            | Notes                                              |
|-------------------|--------------|-----------------|----------------------------------------------------|
| `room_id`         | Y            | `VarChar(25)`   | _(PK)_ **System-generated** (`R001`, `R002`, ...)  |
| `name`            |              | `VarChar(255)?` | Room name                                          |
| `capacity`        | Y            | `Int`           | Maximum number of guests                           |
| `price_per_night` | Y            | `Int`           | Room price per night                               |
| `description`     |              | `VarChar(255)?` | Optional room description                          |
| `image_url`       |              | `VarChar(255)?` | Optional image URL                                 |
| `is_active`       |              | `Boolean?`      | Default: `true`                                    |

### Table: `users`

| Field       | Required (Y) | Type              | Notes                                              |
|-------------|--------------|-------------------|----------------------------------------------------|
| `user_id`   | Y            | `VarChar(25)`     | _(PK)_ **System-generated** (`U001`, `U002`, ...)  |
| `name`      | Y            | `VarChar(50)`     | Name Surname                                       |
| `email`     | Y            | `VarChar(50)`     | Email (unique)                                  |
| `password`  | Y            | `VarChar(255)`    | Password                                           |
| `role`      |              | `user_type?`      | `Admin`, `Regular`                                 |
| `create_at` |              | `Timestamptz(6)?` | **System-generated** (default `now()`)             |

## 5.1 ERD

<img width="70%" height="auto" alt="ERD" src="https://github.com/user-attachments/assets/0f40000f-547b-4009-9319-44a5983385f7" />
