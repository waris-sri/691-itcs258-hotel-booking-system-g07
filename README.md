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
---
config:
  flowchart:
    htmlLabels: false
---
flowchart TD
    %% ------------------------------------------------------------------------
    %% CLIENT & TESTING LAYER
    %% ------------------------------------------------------------------------
    subgraph ClientLayer ["1. Client & Testing Layer"]
        ClientApplications["Client Applications<br/>(Web, Mobile, Postman, cURL)"]
        SwaggerUI["Swagger UI / OpenAPI Documentation<br/>(/api-docs)"]
        TestRunner["Testing Suite<br/>(Jest & Supertest - Unit, Integration, and E2E)"]
    end

    %% ------------------------------------------------------------------------
    %% INFRASTRUCTURE & RUNTIME PLATFORM
    %% ------------------------------------------------------------------------
    subgraph InfrastructureLayer ["2. Containerization & Deployment Layer"]
        RenderPlatform["Render Cloud Platform<br/>(Production Web Service)"]
        DockerCompose["Docker & Docker Compose<br/>(Application Port: 8080 to 3000 | Redis Port: 6379)"]
        GitHubActions["GitHub Actions CI/CD Pipeline<br/>(Build, Test, and Prisma Generate)"]
    end

    %% ------------------------------------------------------------------------
    %% NESTJS APPLICATION CORE
    %% ------------------------------------------------------------------------
    subgraph ApplicationLayer ["3. NestJS Application Layer (TypeScript)"]
        
        subgraph Pipeline ["Global Middleware & Inbound Pipeline"]
            AllExceptionsFilter["AllExceptionsFilter<br/>(Global Exception Handling)"]
            ValidationPipe["ValidationPipe<br/>(class-validator & class-transformer)"]
            ThrottlerGuard["ThrottlerGuard<br/>(Global Rate Limiting: 100 requests / 15 minutes)"]
        end

        subgraph SecurityLayer ["Authentication & Authorization"]
            JwtAuthGuardAndRolesGuard["JwtAuthGuard & RolesGuard<br/>(Admin and Regular Roles Enforced)"]
            PassportJwtStrategy["Passport JWT Strategy<br/>(JWT Secret Verification & bcrypt)"]
        end

        subgraph Controllers ["API Controllers (HTTP Request Handling)"]
            AuthController["AuthController<br/>(/auth/register, /auth/login, /auth/update/:id)"]
            UsersController["UsersController<br/>(/users)"]
            RoomsController["RoomsController<br/>(/rooms, search, active, deactivate, activate)"]
            BookingsController["BookingsController<br/>(/bookings)"]
            NotificationsController["NotificationsController<br/>(/notifications)"]
            AppController["AppController<br/>(/health check)"]
        end

        subgraph Services ["Service Layer (Business Logic)"]
            AuthService["AuthService"]
            UsersService["UsersService"]
            RoomsService["RoomsService"]
            BookingsService["BookingsService"]
            NotificationsService["NotificationsService"]
        end

        subgraph DataAccessLayer ["Data Access & ORM"]
            PrismaService["PrismaService<br/>(@prisma/client & @prisma/adapter-pg)"]
        end
    end

    %% ------------------------------------------------------------------------
    %% CACHING LAYER
    %% ------------------------------------------------------------------------
    subgraph CachingLayer ["4. Caching & Memory Layer"]
        RedisServer[("Redis Server<br/>(hotel-redis:6379)")]
        CacheManager["CacheManager<br/>(CacheModule with cache-manager-redis-yet)"]
        MemoryFallback["MemoryFallback<br/>(In-Memory Cache Fallback when Redis is unavailable)"]
    end

    %% ------------------------------------------------------------------------
    %% DATABASE & PERSISTENCE LAYER
    %% ------------------------------------------------------------------------
    subgraph DatabaseLayer ["5. Supabase (PostgreSQL) Database Layer"]
        SupabasePgBouncerPooler["Supabase PgBouncer Connection Pooler<br/>(Port 6543 / DATABASE_URL)"]
        DirectPostgreSqlConnection["Direct PostgreSQL Connection<br/>(Port 5432 / DIRECT_URL)"]

        subgraph DatabaseTables ["PostgreSQL Tables (schema.prisma)"]
            TableUsers[("<strong>users</strong><br/>• user_id (PK)<br/>• email (Unique)<br/>• password (bcrypt)<br/>• role (Admin / Regular)")]
            TableRooms[("<strong>room</strong><br/>• room_id (PK)<br/>• capacity, price_per_night<br/>• is_active")]
            TableBookings[("<strong>booking</strong><br/>• booking_id (PK)<br/>• check_in_datetime, check_out_datetime<br/>• status (Pending / Approved / Cancelled / Paid)")]
            TableNotificationEvents[("<strong>notification_event</strong><br/>• event_id (PK)<br/>• event_type (Created / Cancelled / Status_Changed)<br/>• booking_id (FK), user_id (FK)")]
        end
    end

    %% ------------------------------------------------------------------------
    %% INBOUND FLOW
    %% ------------------------------------------------------------------------
    ClientApplications -->|HTTP Requests| ThrottlerGuard
    SwaggerUI -->|API Exploratory Requests| ThrottlerGuard
    TestRunner -->|Automated E2E HTTP Testing| ThrottlerGuard

    %% Pipeline Execution
    ThrottlerGuard --> AllExceptionsFilter
    AllExceptionsFilter --> ValidationPipe
    ValidationPipe --> JwtAuthGuardAndRolesGuard
    JwtAuthGuardAndRolesGuard -.->|Validate Claims & Secret| PassportJwtStrategy

    %% Routing to Controllers
    JwtAuthGuardAndRolesGuard --> AuthController
    JwtAuthGuardAndRolesGuard --> UsersController
    JwtAuthGuardAndRolesGuard --> RoomsController
    JwtAuthGuardAndRolesGuard --> BookingsController
    JwtAuthGuardAndRolesGuard --> NotificationsController
    Pipeline --> AppController

    %% Controllers to Services
    AuthController --> AuthService
    UsersController --> UsersService
    RoomsController --> RoomsService
    BookingsController --> BookingsService
    NotificationsController --> NotificationsService

    %% Caching Interactions
    RoomsController -.->|CacheInterceptor| CacheManager
    CacheManager -->|Store and Retrieve Cache Entries| RedisServer
    CacheManager -.->|Graceful Fallback| MemoryFallback

    %% Services to Data Access
    AuthService --> PrismaService
    UsersService --> PrismaService
    RoomsService --> PrismaService
    BookingsService --> PrismaService
    NotificationsService --> PrismaService

    %% Data Access to Supabase PostgreSQL
    PrismaService -->|Pooled Queries via PgBouncer| SupabasePgBouncerPooler
    PrismaService -.->|Direct TCP Connection for Migrations| DirectPostgreSqlConnection

    %% Supabase internal table mappings
    SupabasePgBouncerPooler --> TableUsers
    SupabasePgBouncerPooler --> TableRooms
    SupabasePgBouncerPooler --> TableBookings
    SupabasePgBouncerPooler --> TableNotificationEvents

    %% Infrastructure orchestration
    GitHubActions -.->|Continuous Integration & Deployment| RenderPlatform
    DockerCompose -.->|Orchestrates Container Lifecycle| ApplicationLayer
    DockerCompose -.->|Orchestrates Container Lifecycle| RedisServer
    RenderPlatform -.->|Hosts Containerized Web Application| ApplicationLayer
```

# 2. Environment Setup Instructions

...

# 3. How to Run in Development

## 3.1 With Docker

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

## 3.2 Without Docker (Local)

> [!NOTE]
> This will run the system without Redis and falls back to using in-memory cache instead, since Redis is usually run in a Docker container.

* `cd` to `hotel-booking-system/`.
* Run `npm i` to install potential missing dependencies.
* Run `npm run start`.

# 4. API Usage Examples and Documentation

## 4.1 If you ran with Docker

* If haven't already, perform the steps in Section 3.1 to run the project with Docker.
* When the build is done and up running, go to `http://localhost:8080/api-docs/` in your browser.

## 4.2 If you ran without Docker (locally)

* `cd` to `hotel-booking-system/`.
* Run `npm i` to install potential missing dependencies.
* Run `npm run start`.
* In your browser, go to `http://localhost:3000/api-docs/`.

# 5. API Testing Document

* `cd` to `hotel-booking-system/`.
* To run unit and integration tests, run `npm run test`.
* * To run end-to-end (E2E) tests, run `npm run test:e2e`.

# 6. System Architecture and Deployment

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

## 6.1 ERD

<img width="70%" height="auto" alt="ERD" src="https://github.com/user-attachments/assets/0f40000f-547b-4009-9319-44a5983385f7" />
