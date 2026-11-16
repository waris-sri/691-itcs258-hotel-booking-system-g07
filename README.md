> [!IMPORTANT]
> The `dev` branch has the active work. The `main` branch has only released code. A maintainer merges `dev` into `main` when the team is ready to release. Therefore, it's normal for the `dev` branch to have more updated commits than the `main` branch.
>
> Do this before you push code:
>
> - Read the branching guide in the `dev` branch.
> - Follow the steps in the guide.
>
> The guide has the file name `README-Branching.md`.

# Project Overview and Architecture

...

# Environment Setup Instructions

...

# How to Run in Development

## With Docker

### Run the following command to start Redis server in Docker.
```bash
docker network create hotel-net
docker run -d --name hotel-redis --network hotel-net -p 127.0.0.1:6379:6379 redis:alpine
```

### Then, run the following command to start the project's server in Docker.
```bash
# Change the current directory to `hotel-booking-system/` first.
docker build -t project-hotel_booking .
docker run -d --name hotel-api --network hotel-net -p 127.0.0.1:8080:3000 --env-file .env project-hotel_booking
```

### Examples command to log in.
> [!NOTE]
> - `-L`: follows HTTP redirection
> - `-X`: specifies HTTP method

**For Windows**

> [!NOTE]
> Always use the `--%` flag to stop parsing tokens.

```bash
curl.exe --% -L -X POST http://localhost:8080/users/login -H "Content-Type: application/json" -d "{\"email\": \"admin1@mail.com\", \"password\": \"pass123\"}"
```

**For macOS/Linux**

```bash
curl -L -X POST http://localhost:8080/users/login -H "Content-Type: application/json" -d "{\"email\": \"admin1@mail.com\", \"password\": \"pass123\"}"
```

## Without Docker

> [!NOTE]
> This will run the system without Redis and falls back to using in-memory cache instead, since Redis is usually run in a Docker container.

* `cd` to `hotel-booking-system/`.
* Run `npm i` to install dependencies.
* Run `npm run start`.

# API Usage Examples

...

# API Testing Document

(How to run tests and how to test results ...)

# How to Build and Run Docker Image (s)

...

# System Architecture and Deployment

### Table: Booking 

| Field                | Required (Y) | Notes                                               |
|----------------------|--------------|-----------------------------------------------------|
| `booking_id`         |              | _(PK)_ **System-generated**                         |
| `check_in_datetime`  |              | Checkin time <br> Format: 2026-09-03 11:00:00+00    |
| `check_out_datetime` |              | Checkout time <br> Format: 2026-09-03 11:00:00+00   |
| `status`             | Y            | Avaliable status: Pending, Approved, Canceled, Paid |
| `create_at`          |              | **System-generated**                                |
| `user_id`            | Y            | _(FK)_ Booking from `user_id`                       |
| `room_id`            | Y            | _(FK)_ Reserve to `room_id`                         |

### Table: Notification_Event 

| Field        | Required (Y) | Notes                                              |
|--------------|--------------|----------------------------------------------------|
| `event_id`   |              | _(PK)_ **System-generated**                        |
| `event_type` | Y            | Avaliable type: Created, Cancelled, Status_Changed |
| `message`    | Y            | Notification message                               |
| `create_at`  |              | **System-generated**                               |
| `booking_id` | Y            | _(FK)_ Notification about `booking_id`             |
| `user_id`    | Y            | _(FK)_ Notification to `user_id`                   |

### Table: Room 

| Field             | Required (Y) | Notes                       |
|-------------------|--------------|-----------------------------|
| `room_id`         |              | _(PK)_ **System-generated** |
| `name`            | Y            | Room name                   |
| `capacity`        | Y            | Maximum number of guests    |
| `price_per_night` | Y            | Room price per night        |
| `description`     |              | Optional room description   |
| `image_url`       |              | Optional image URL          |
| `is_active`       |              | Defaults to `true`          |

### Table: Users 

| Field       | Required (Y) | Notes                          |
|-------------|--------------|--------------------------------|
| `user_id`   |              | _(PK)_ **System-generated**    |
| `name`      | Y            | Name Surname                   |
| `email`     | Y            | Email                          |
| `password`  | Y            | Password                       |
| `role`      | Y            | Available type: Admin, Regular |
| `create_at` |              | **System-generated**           |

(How the system is deployed (environment, commands, architecture diagram) ...)
