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

## 1.2 Architecture

```mermaid
graph TD;
    A-->B;
    A-->C;
    B-->D;
    C-->D;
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

# 4. API Usage Examples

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
