DROP SCHEMA itcs258_hotel_db CASCADE;
CREATE SCHEMA itcs258_hotel_db;

-- USE `itcs258_hotel_db`;
SET SEARCH_PATH TO itcs258_hotel_db;

-- Create enum for PostgreSQL
CREATE TYPE USER_TYPE AS ENUM ('Admin', 'Regular');
CREATE TYPE ROOM_STATUS AS ENUM ('Pending', 'Approved', 'Canceled', 'Paid');
CREATE TYPE NOTIFICATION_EVENT_TYPE AS ENUM ('Created', 'Cancelled', 'Status_Changed');

CREATE TABLE "user"
(
	user_id   VARCHAR(25) PRIMARY KEY,
	name      VARCHAR(25) NOT NULL,
	email     VARCHAR(25) NOT NULL UNIQUE,
	password  VARCHAR(25) NOT NULL,
	role      USER_TYPE,
-- 	For MySQL
-- 	role ENUM ('Admin', 'Manager', 'Customer') NOT NULL,
	create_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "room"
(
	room_id         VARCHAR(25) PRIMARY KEY,
	description     VARCHAR(255),
	capacity        INT NOT NULL,
	price_per_night INT NOT NULL,
	detail          VARCHAR(255),
	image_url       VARCHAR(255),
	is_active       BOOLEAN GENERATED ALWAYS AS (TRUE)
);

CREATE TABLE "booking"
(
	booking_id         VARCHAR(25) PRIMARY KEY,
	check_in_datetime  TIMESTAMPTZ NOT NULL,
	check_out_datetime TIMESTAMPTZ NOT NULL,
	status             ROOM_STATUS DEFAULT 'Pending',
	created_at         TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
	user_id            VARCHAR(25),
	room_id            VARCHAR(25),
	FOREIGN KEY (user_id) REFERENCES "user" (user_id),
	FOREIGN KEY (room_id) REFERENCES "room" (room_id)
);

CREATE TABLE "notification_event"
(
	event_id   VARCHAR(25) PRIMARY KEY,
	event_type NOTIFICATION_EVENT_TYPE NOT NULL,
	message    VARCHAR(255)            NOT NULL,
	created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
	booking_id VARCHAR(25),
	user_id    VARCHAR(25),
	FOREIGN KEY (booking_id) REFERENCES "booking" (booking_id),
	FOREIGN KEY (user_id) REFERENCES "user" (user_id)
);