# 69-1-ITCS258-Hotel Booking Specification

# System Overview

The **Hotel Booking System** provides RESTful APIs for searching hotel rooms, managing bookings, handling payments, and administering hotel data. It will be used by:

- **Guests** (unauthenticated users)
- **Registered Customers**
- **Hotel Staff / Admin**

The back end will expose APIs that the web or mobile front end consumes.

# Functional Requirements (FR)

These describe what the system must do.

## 1. User Accounts & Roles

- ~~**FR-1:** The system must allow new users to sign up with basic information (name, email, password).~~
- **FR-2:** The system must allow users to log in and log out.
- **FR-3:** The system must allow users to see their own profile information.
- **FR-4:** The system must allow users to update their own profile information.
- ~~**FR-5:** The system must support two user types: Regular User and Admin.~~
- **FR-6:** Regular Users can make and manage their own room bookings.
- **FR-7:** Admins can manage rooms and manage all bookings in the system.

---

## 2. Rooms

- ~~**FR-8:** The system must allow Admins to create new rooms.~~
- ~~**FR-9:** The system must allow Admins to edit existing rooms.~~
- ~~**FR-10:** The system must allow Admins to delete or deactivate rooms.~~
- ~~**FR-11:** Each room must store basic information, such as name, capacity, and price per night.~~
- ~~**FR-12:** The system must allow users to view a list of rooms.~~
- ~~**FR-13:** The system must allow users to view the details of a specific room.~~
- **FR-14:** The system must allow uploading an image for a room.
- ~~**FR-15:** The system must store room image information so it can be displayed later.~~
- **FR-16:** The system must show a room’s image when the room details are requested.

---

## 3. Bookings

- **FR-17:** The system must allow logged-in users to create a booking for a room.
- ~~**FR-18:** Each booking must include which user made it, which room is booked, and the check-in and check-out date/time.~~
- **FR-19:** The system must check that the booking dates are valid (start date/time is before end date/time).
- **FR-20:** The system must prevent two bookings from using the same room at the same time (no double booking).
- ~~**FR-21:** Each booking must have a status that can be: Pending, Approved, Cancelled, or Paid.~~
- ~~**FR-22:** The system must set a new booking’s status to Pending by default.~~
- **FR-23:** The system must allow users to see a list of their own bookings.
- **FR-24:** The system must allow users to see the details of one of their own bookings.
- **FR-25:** The system must allow Admins to see all bookings in the system.
- **FR-26:** The system must allow Admins to change the status of a booking (for example, approve or cancel it).

---

## 4. Search & Filters

- **FR-27:** The system must allow users to search for rooms based on date range.
- **FR-28:** The system must allow users to search for rooms based on capacity or similar basic details.
- **FR-29:** The system must show only rooms that are actually available for the selected dates.

---

## 5. Notifications (Simple)

- **FR-30:** When a booking is created, the system must record this event so the frontend can inform the user.
- **FR-31:** When a booking is cancelled, the system must record this event so the frontend can inform the user.

---

## 6. System Behavior

- **FR-32:** The system must return clear error messages when users send invalid or incomplete data.
- **FR-33:** The system must return clear error messages when a requested room or booking cannot be found.
- **FR-34:** The system must return clear success messages when actions are completed (such as booking created or room updated).

---

## 7. Deployment & Operations

- **FR-35:** The system must be able to run inside Docker containers.
- **FR-36:** The system must provide a simple health check endpoint that shows whether it is running properly.
- **FR-37:** The system must include basic documentation explaining how to use the API (for example, paths and parameters).
- **FR-38:** The system must be deployable to a server (for example, a cloud server such as AWS) so that users can access it over the internet.

---

# Non-Functional Requirements (NFR)

These describe **how the system should behave**, not what features it has.

## 1. Security

- ~~**NFR-1:** User passwords must be stored in a safe way so that they cannot be read directly.~~
- **NFR-2:** Only logged-in users are allowed to create and manage bookings.
- **NFR-3:** Only Admin users are allowed to create, update, or delete rooms.
- **NFR-4:** The system must not expose sensitive information (such as passwords) in responses or logs.

---

## 2. Performance

- **NFR-5:** The system should respond to typical requests (such as viewing rooms or bookings) within a __reasonable time__ under normal usage.
- **NFR-6:** Searching for rooms should not noticeably slow down the system for users.
- **NFR-7:** The system should be able to handle multiple users using it at the same time without failing.

---

## 3. Reliability

- **NFR-8:** The system should not lose booking or room data once actions have been confirmed to the user.
- **NFR-9:** If a problem happens (for example, database temporarily unavailable), the system should show a clear error and continue running instead of crashing completely.

---

## 4. Scalability

- **NFR-10:** The system should be designed so that it can support more users and more data in the future.
- **NFR-11:** The system should be designed so that multiple copies of it can run at the same time if needed.

---

## 5. Maintainability

- **NFR-12:** The system’s code should be organized clearly so that other developers can read and improve it.
- **NFR-13:** Important features (such as creating bookings or logging in) should have automated tests.
- **NFR-14:** The code should follow consistent formatting and naming rules across the project.

---

## 6. Observability & Monitoring

- **NFR-15:** The system should keep logs of important events, such as errors and booking actions.
- **NFR-16:** The logs should provide enough information to help developers understand and fix problems.
- **NFR-17:** The system should be able to integrate with a monitoring tool to detect errors or downtime.

---

## 7. Deployment

- **NFR-18:** The system should be easy to run using Docker on a developer’s machine or on a server.
- **NFR-19:** Configuration values (such as database address or secret keys) must be stored outside the code (for example, in environment variables).
- **NFR-20:** The system should be able to work with cloud databases and cloud servers used in the course.
