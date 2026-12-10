# Event Ticket Booking System

A full-stack Event Ticket Booking System built using Test-Driven Development (TDD). Users can browse, search, and book tickets for upcoming events or cancel eligible bookings, while administrators can create, update, delete events, and manage seat inventory.

## Tech Stack

- **Backend**: Node.js, Express
- **Database**: PostgreSQL (NeonDB)
- **Frontend**: React, Tailwind CSS, HTML5, CSS3 *(pending implementation)*
- **Workflow**: TDD (Red-Green-Refactor)

## Database Schema

Defined in [`backend/src/db/schema.sql`](backend/src/db/schema.sql):

- **`users`**: Stores registered accounts (`id`, `name`, `email` with case-insensitive unique index, `password_hash`, `role` constrained to `'user'` | `'admin'`, `created_at`).
- **`events`**: Stores event details (`id`, unique `event_code`, `name`, `venue`, `category`, `event_date`, `ticket_price`, `seats_available`, `created_at`, `updated_at`) with indexes on `event_date`, `category`, and `ticket_price`.
- **`bookings`**: Stores booking records (`id`, `user_id`, `event_id`, `tickets`, `total_price` snapshot at booking time, `booked_at`, `status` constrained to `'confirmed'` | `'cancelled'`).

## Local Setup & Running

*In progress — backend and frontend setup commands and environment variable instructions will be added as those modules are implemented.*

## Test Report

*In progress — automated test suite commands and results will be recorded here as TDD cycles are completed.*

## Screenshots

*Pending — screenshots of the finished frontend application will be added after UI implementation.*

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)**: Interactive coding assistant used for requirement review, schema design, documentation scaffolding, and upcoming TDD implementation cycles.

### How AI Was Used
- **Requirement Review & Architecture**: Summarized core API endpoints, business rules, and deliverable constraints from the assessment specification.
- **Database Design**: Drafted [`backend/src/db/schema.sql`](backend/src/db/schema.sql) with PostgreSQL constraints (`CHECK` guards for seat counts, ticket counts, and roles; exact `NUMERIC` precision for prices; case-insensitive email uniqueness).
- **Repository Setup**: Created `.gitignore` and this initial `README.md` structure.

*(This section will be updated as backend TDD cycles and frontend implementation progress.)*

### Reflection on AI Impact
Using an AI assistant early helped translate business rules directly into database-level invariants and surface edge cases (such as case-insensitive email uniqueness, decimal precision for ticket pricing, and booking cancellation constraints) before writing application code. All stack choices, schema trade-offs, and task sequencing remain human-directed.
