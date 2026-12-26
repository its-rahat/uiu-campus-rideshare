# Local database

The API uses Knex with PostgreSQL and PostGIS. Docker Compose runs the local `postgis/postgis` database and reads its credentials from `apps/api/.env`.

## Local setup

1. `apps/api/.env` is already populated with local development-only values. If it is missing, copy `apps/api/.env.example` to `apps/api/.env` and replace the placeholders. This file is ignored by Git and must stay local.
2. Start PostGIS from the repository root:

   ```bash
   docker compose up -d database
   ```

3. Apply the schema and load sample data:

   ```bash
   npm run db:migrate --workspace @uiu/api
   npm run db:seed --workspace @uiu/api
   ```

4. Start the API with `npm run dev --workspace @uiu/api`. Its `GET /health` endpoint returns HTTP 200 when the database connection works and HTTP 503 otherwise.

The seed command truncates the database tables and inserts clearly marked development samples, so do not run it against data you need to keep. Seeded OTP and boarding PIN hashes are intentionally invalid and cannot be used to authenticate or board.

Use `npm run db:rollback --workspace @uiu/api` to reverse the initial migration. Stop the database with `docker compose down`; its named volume remains. `docker compose down -v` removes the local database volume and all data.

## Schema

All primary keys use UUIDs. Foreign keys and checks enforce valid statuses, seat counts, fares, ratings, and user relationships. Ride origins, destinations, routes, and SOS locations use PostGIS geometries with SRID 4326; GiST indexes support spatial queries.

```mermaid
erDiagram
    users ||--o{ email_otps : receives
    users ||--o| verifications : submits
    users ||--o{ verifications : reviews
    users ||--o{ vehicles : owns
    users ||--o{ rides : drives
    vehicles ||--o{ rides : used_for
    rides ||--o{ seat_requests : has
    users ||--o{ seat_requests : requests
    seat_requests ||--o| fare_splits : costs
    seat_requests ||--o| boarding_pins : boards_with
    rides ||--o{ sos_events : records
    users ||--o{ sos_events : triggers
    rides ||--o{ messages : contains
    users ||--o{ messages : sends
    users ||--o{ messages : receives
    rides ||--o{ ratings : receives
    users ||--o{ ratings : reviews
    users ||--o{ ratings : is_reviewed
    users ||--o{ reports : files
    users ||--o{ reports : is_reported
    rides o|--o{ reports : concerns

    users {
        uuid id PK
        string full_name
        string email UK
        string gender
    }
    email_otps {
        uuid id PK
        uuid user_id FK
        string code_hash
        string purpose
        timestamptz expires_at
    }
    verifications {
        uuid id PK
        uuid user_id FK
        uuid reviewed_by FK
        string status
    }
    vehicles {
        uuid id PK
        uuid owner_id FK
        string license_plate UK
        int seat_capacity
    }
    rides {
        uuid id PK
        uuid driver_id FK
        uuid vehicle_id FK
        string ride_type
        boolean women_only
        geometry origin
        geometry destination
        geometry route
        int seats_available
    }
    seat_requests {
        uuid id PK
        uuid ride_id FK
        uuid rider_id FK
        string status
    }
    fare_splits {
        uuid id PK
        uuid seat_request_id FK
        decimal amount
        string status
    }
    boarding_pins {
        uuid id PK
        uuid seat_request_id FK
        string pin_hash
        timestamptz expires_at
    }
    sos_events {
        uuid id PK
        uuid ride_id FK
        uuid triggered_by FK
        geometry location
        string status
    }
    messages {
        uuid id PK
        uuid ride_id FK
        uuid sender_id FK
        uuid recipient_id FK
        text body
    }
    ratings {
        uuid id PK
        uuid ride_id FK
        uuid reviewer_id FK
        uuid reviewee_id FK
        int score
    }
    reports {
        uuid id PK
        uuid reporter_id FK
        uuid reported_user_id FK
        uuid ride_id FK
        string status
    }
```
