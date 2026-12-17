# Physical Database Design — Data Dictionary

Intelligent EV Charging Network Platform · PostgreSQL · all 12 modules

**Key:** PK = primary key, FK = foreign key, UK = unique. **Null:** N = NOT NULL, Y = may be empty.

| # | Table | Module | Purpose |
|---|---|---|---|
| 1 | `users` | 1. Authentication & Profile | Every account on the platform: EV drivers, station owners / hosts and administrators. |
| 2 | `verification_codes` | 1. Authentication & Profile | One-time 6-digit codes for e-mail verification, password reset and two-step login. |
| 3 | `vehicles` | 1. Authentication & Profile | Electric vehicles registered by a driver (vehicle profile used by compatibility, cost and booking). |
| 4 | `vehicle_extra_connectors` | 3. Compatibility Engine | Additional ports or adapters of a vehicle (e.g. Nissan Leaf: CHAdeMO + Type 2). |
| 5 | `stations` | 2. Station Discovery | Charging locations: public stations, business partners and home chargers. |
| 6 | `chargers` | 2. Station Discovery | Individual charging points (plugs) at a station, with their pricing. |
| 7 | `station_facilities` | 2. Station Discovery | Amenities available at a station (search filter). |
| 8 | `bookings` | 5. Booking and Queue | Reserved charging slots and their life cycle (confirmed, charging, completed, cancelled, no-show). |
| 9 | `queue_entries` | 5. Booking and Queue | Virtual queue: drivers waiting for a charger at a busy station. |
| 10 | `host_profiles` | 6. Charger Marketplace | Home owner / business partner registration checked by an administrator (verification badge). |
| 11 | `station_weekly_hours` | 6. Charger Marketplace | Availability calendar: opening windows per weekday (up to 3 a day). |
| 12 | `station_blocked_dates` | 6. Charger Marketplace | Days a host closed the charger (availability calendar). |
| 13 | `reviews` | 6. Charger Marketplace | Rating system: driver ratings of a station after a completed booking, with the host's reply. |
| 14 | `user_preferences` | 7. Slot Optimizer | Slot Optimizer: how much each factor matters to a driver (user preference input). |
| 15 | `demand_forecasts` | 7. Slot Optimizer | AI-based charging demand prediction per station and hour. |
| 16 | `slot_recommendations` | 7. Slot Optimizer | A driver's request for the best charging slot inside a time window. |
| 17 | `recommendation_options` | 7. Slot Optimizer | Ranked options returned by the weighted scoring engine (multi-option comparison). |
| 18 | `station_daily_stats` | 8. Owner Management | Station performance analytics, one row per station per day. |
| 19 | `revenue_reports` | 8. Owner Management | Revenue report exports requested by a station owner. |
| 20 | `maintenance_schedules` | 9. Maintenance Management | Planned maintenance of a charger; chargers are unavailable for booking during the window. |
| 21 | `maintenance_logs` | 9. Maintenance Management | Maintenance history: work actually carried out on a charger. |
| 22 | `charger_health` | 9. Maintenance Management | Charger health score calculated from faults, usage and service history. |
| 23 | `forum_groups` | 10. Information Hub | Discussion groups, e.g. Islamabad EV Owners, BYD Pakistan. |
| 24 | `group_members` | 10. Information Hub | Users who joined a discussion group. |
| 25 | `forum_posts` | 10. Information Hub | Forum discussions and Q&A questions. |
| 26 | `forum_replies` | 10. Information Hub | Replies to discussions and answers to questions. |
| 27 | `news_articles` | 10. Information Hub | EV news feed items and new-station announcements. |
| 28 | `charging_companies` | 10. Information Hub | Company charger directory: charging networks operating in Pakistan. |
| 29 | `disputes` | 11. Admin Panel | Dispute resolution between drivers and station owners about a booking. |
| 30 | `content_reports` | 11. Admin Panel | Content moderation: posts, replies, reviews or listings reported by users. |
| 31 | `admin_audit_log` | 11. Admin Panel | Every administrator action (approvals, disables, dispute decisions) for accountability. |
| 32 | `notifications` | 12. Notification Center | Notification center: in-app alerts (also e-mailed) for every module. |
| 33 | `notification_preferences` | 12. Notification Center | Which alerts a user wants and through which channel. |
| 34 | `device_tokens` | 12. Notification Center | Phones registered for push notifications. |

## Module 1 — Authentication & Profile

### Table 1: users

Every account on the platform: EV drivers, station owners / hosts and administrators.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| full_name | VARCHAR(60) |  | N | User's full name (letters, spaces, . ' -) |
| email | VARCHAR(100) | UK | N | Login e-mail address, stored in lower case |
| password_hash | VARCHAR(255) |  | Y | BCrypt hash of the password; empty for Google-only accounts |
| phone | VARCHAR(512) |  | Y | Pakistani mobile number, AES-GCM encrypted |
| role | VARCHAR(20) |  | N | DRIVER, STATION_OWNER or ADMIN |
| provider | VARCHAR(20) |  | N | LOCAL (e-mail/password) or GOOGLE |
| email_verified | BOOLEAN |  | N | True after the 6-digit e-mail code is confirmed |
| enabled | BOOLEAN |  | N | False when an administrator disables the account |
| mfa_enabled | BOOLEAN |  | N | Two-step verification (e-mail code at login) is on |
| failed_login_attempts | INT |  | N | Wrong passwords in a row; resets on success |
| locked_until | TIMESTAMPTZ |  | Y | Account locked until this time after too many failed logins |
| created_at | TIMESTAMPTZ |  | Y | Registration time |
| updated_at | TIMESTAMPTZ |  | Y | Last profile change |

### Table 2: verification_codes

One-time 6-digit codes for e-mail verification, password reset and two-step login.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| user_id | BIGINT | FK | N | Account the code was sent to (references `users.id`) |
| purpose | VARCHAR(30) |  | N | EMAIL_VERIFICATION, PASSWORD_RESET, LOGIN_2FA or MFA_SETTINGS |
| code_hash | VARCHAR(64) |  | N | SHA-256 hash of the code (the code itself is never stored) |
| expires_at | TIMESTAMPTZ |  | N | Code is rejected after this time (10 minutes) |
| attempts | INT |  | N | Wrong guesses; the code is blocked after 5 |
| used | BOOLEAN |  | N | True once the code has been used |

### Table 3: vehicles

Electric vehicles registered by a driver (vehicle profile used by compatibility, cost and booking).

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| owner_id | BIGINT | FK | N | Driver who owns the vehicle (references `users.id`) |
| make | VARCHAR(40) |  | N | Manufacturer, e.g. BYD |
| model | VARCHAR(40) |  | N | Model, e.g. Atto 3 |
| manufacture_year | INT |  | Y | Model year (2010-2030) |
| battery_capacity_kwh | NUMERIC(6,2) |  | N | Usable battery capacity in kWh |
| connector_type | VARCHAR(20) |  | N | Main charging inlet: CCS2, CHADEMO or TYPE2 |
| max_ac_power_kw | NUMERIC(5,1) |  | Y | Maximum AC charging power the car accepts |
| max_dc_power_kw | NUMERIC(5,1) |  | Y | Maximum DC fast-charging power the car accepts |
| range_km | INT |  | N | Range on a full battery |
| current_battery_percent | INT |  | N | Last known state of charge (0-100) |
| license_plate | VARCHAR(15) |  | Y | Registration number, e.g. LEA-1234 |
| primary_vehicle | BOOLEAN |  | N | Default vehicle for search and booking |
| created_at | TIMESTAMPTZ |  | Y | Date added |
| updated_at | TIMESTAMPTZ |  | Y | Last change |

## Module 2 — Station Discovery

### Table 4: stations

Charging locations: public stations, business partners and home chargers.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| owner_id | BIGINT | FK | Y | Station owner / host; empty for platform-listed public stations (references `users.id`) |
| name | VARCHAR(100) |  | N | Station or listing name |
| description | VARCHAR(500) |  | Y | Directions, parking notes |
| category | VARCHAR(20) |  | N | PUBLIC, BUSINESS or HOME |
| address | VARCHAR(200) |  | N | Street address |
| city | VARCHAR(60) |  | N | City |
| latitude | DOUBLE |  | N | GPS latitude |
| longitude | DOUBLE |  | N | GPS longitude |
| status | VARCHAR(20) |  | N | OPERATIONAL, MAINTENANCE or OFFLINE |
| open24hours | BOOLEAN |  | N | Open round the clock |
| opens_at | TIME |  | Y | Simple opening time (used when no weekly calendar is set) |
| closes_at | TIME |  | Y | Simple closing time |
| peak_start | TIME |  | Y | Start of the peak-price window |
| peak_end | TIME |  | Y | End of the peak-price window |
| peak_multiplier | NUMERIC(4,2) |  | Y | Price multiplier inside the peak window (1.00 = no peak) |
| rating | NUMERIC(2,1) |  | Y | Average rating 0.0-5.0 |
| review_count | INT |  | N | Number of ratings |
| listed | BOOLEAN |  | Y | False when the host paused the listing |
| verification_status | VARCHAR(20) |  | Y | PENDING, VERIFIED or REJECTED (listing approval) |
| created_at | TIMESTAMPTZ |  | Y | Date listed |
| updated_at | TIMESTAMPTZ |  | Y | Last change |

### Table 5: chargers

Individual charging points (plugs) at a station, with their pricing.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| station_id | BIGINT | FK | N | Station the charger belongs to (references `stations.id`) |
| label | VARCHAR(40) |  | N | Name shown to drivers, e.g. Bay 1 |
| connector_type | VARCHAR(20) |  | N | CCS2, CHADEMO or TYPE2 |
| power_kw | NUMERIC(6,1) |  | N | Rated output power |
| pricing_model | VARCHAR(20) |  | Y | PER_KWH, PER_MINUTE or FIXED |
| price_per_kwh | NUMERIC(8,2) |  | N | PKR per kWh (per-kWh equivalent for other models, used to compare) |
| price_per_minute | NUMERIC(8,2) |  | Y | PKR per minute (PER_MINUTE chargers) |
| session_price | NUMERIC(8,2) |  | Y | Flat PKR per session (FIXED chargers) |
| status | VARCHAR(20) |  | N | AVAILABLE, OCCUPIED or OUT_OF_SERVICE |

### Table 6: station_facilities

Amenities available at a station (search filter).

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| station_id | BIGINT | FK | N | Station (references `stations.id`) |
| facility | VARCHAR(30) |  | N | WIFI, RESTROOM, CAFE, RESTAURANT, PARKING, WAITING_LOUNGE, SHOPPING, PRAYER_AREA, CCTV, WHEELCHAIR_ACCESS |

## Module 3 — Compatibility Engine

### Table 7: vehicle_extra_connectors

Additional ports or adapters of a vehicle (e.g. Nissan Leaf: CHAdeMO + Type 2).

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| vehicle_id | BIGINT | FK | N | Vehicle (references `vehicles.id`) |
| connector_type | VARCHAR(20) |  | N | Extra connector the vehicle can use |

## Module 5 — Booking and Queue

### Table 8: bookings

Reserved charging slots and their life cycle (confirmed, charging, completed, cancelled, no-show).

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| reference | VARCHAR(12) | UK | N | Booking code shown to the driver, e.g. EV-CUG6P4 |
| user_id | BIGINT | FK | N | Driver who booked (references `users.id`) |
| vehicle_id | BIGINT | FK | N | Vehicle to be charged (references `vehicles.id`) |
| station_id | BIGINT | FK | N | Station (references `stations.id`) |
| charger_id | BIGINT | FK | N | Reserved charger (references `chargers.id`) |
| start_at | TIMESTAMP |  | N | Slot start (Pakistan time) |
| end_at | TIMESTAMP |  | N | Slot end |
| status | VARCHAR(20) |  | N | CONFIRMED, CHARGING, COMPLETED, CANCELLED or NO_SHOW |
| current_percent | INT |  | N | Battery % at arrival |
| target_percent | INT |  | N | Battery % wanted |
| energy_kwh | NUMERIC(8,2) |  | Y | Estimated energy delivered |
| estimated_cost | NUMERIC(10,0) |  | Y | Estimated price in PKR (from the Cost Calculator) |
| created_at | TIMESTAMP |  | N | Time of booking |
| checked_in_at | TIMESTAMP |  | Y | Driver started charging |
| finished_at | TIMESTAMP |  | Y | Driver finished and unplugged |
| cancelled_at | TIMESTAMP |  | Y | Cancellation time |
| cancel_reason | VARCHAR(200) |  | Y | Reason given when cancelling |
| late_cancellation | BOOLEAN |  | N | Cancelled less than 30 minutes before the start |
| reschedule_count | INT |  | N | Times moved (max 2) |
| reminder_sent_at | TIMESTAMP |  | Y | 30-minute reminder sent |
| overstay_warned_at | TIMESTAMP |  | Y | Overstay warning sent |
| overstay_alerted_at | TIMESTAMP |  | Y | Overstay alert sent after the grace period |
| overstay_minutes | INT |  | Y | Minutes the car stayed after the slot ended |
| review_stars | INT |  | Y | Stars the driver gave for this session (1-5) |
| version | BIGINT |  | N | Optimistic-locking version |

### Table 9: queue_entries

Virtual queue: drivers waiting for a charger at a busy station.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| user_id | BIGINT | FK | N | Waiting driver (references `users.id`) |
| vehicle_id | BIGINT | FK | N | Driver's vehicle (references `vehicles.id`) |
| station_id | BIGINT | FK | N | Station the driver is queued at (references `stations.id`) |
| status | VARCHAR(20) |  | N | WAITING, NOTIFIED, BOOKED, LEFT or EXPIRED |
| current_percent | INT |  | N | Battery % now |
| target_percent | INT |  | N | Battery % wanted |
| session_minutes | INT |  | N | Expected charging time, used for wait estimates |
| joined_at | TIMESTAMP |  | N | Time the driver joined |
| offered_charger_id | BIGINT | FK | Y | Charger held for the driver when it is their turn (references `chargers.id`) |
| notified_at | TIMESTAMP |  | Y | Time the turn was offered |
| claim_deadline | TIMESTAMP |  | Y | Offer expires (10 minutes) |
| closed_at | TIMESTAMP |  | Y | Left, booked or expired at |
| version | BIGINT |  | N | Optimistic-locking version |

## Module 6 — Charger Marketplace

### Table 10: host_profiles

Home owner / business partner registration checked by an administrator (verification badge).

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| user_id | BIGINT | UK, FK | N | Station-owner account (one profile per account) (references `users.id`) |
| host_type | VARCHAR(20) |  | N | HOME_OWNER or BUSINESS |
| display_name | VARCHAR(80) |  | N | Name shown to drivers |
| business_type | VARCHAR(20) |  | Y | CAFE, RESTAURANT, HOTEL, GYM, MALL, OFFICE, FUEL_STATION, OTHER |
| registration_number | VARCHAR(20) |  | Y | NTN / SECP number (businesses) |
| cnic | VARCHAR(255) |  | Y | CNIC, AES-GCM encrypted (home owners) |
| contact_phone | VARCHAR(255) |  | Y | Contact number, encrypted |
| address | VARCHAR(200) |  | N | Address |
| city | VARCHAR(60) |  | N | City |
| about | VARCHAR(500) |  | Y | Short introduction for drivers |
| status | VARCHAR(20) |  | N | PENDING, VERIFIED or REJECTED |
| submitted_at | TIMESTAMPTZ |  | Y | Sent for review |
| reviewed_at | TIMESTAMPTZ |  | Y | Verified / rejected at |
| review_note | VARCHAR(300) |  | Y | Administrator's reason when rejected |

### Table 11: station_weekly_hours

Availability calendar: opening windows per weekday (up to 3 a day).

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| station_id | BIGINT | PK, FK | N | Station (references `stations.id`) |
| day_of_week | VARCHAR(10) | PK | N | MONDAY ... SUNDAY |
| opens_at | TIME | PK | N | Window opens |
| closes_at | TIME | PK | N | Window closes (23:59 = midnight) |

### Table 12: station_blocked_dates

Days a host closed the charger (availability calendar).

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| station_id | BIGINT | FK | N | Station (references `stations.id`) |
| blocked_date | DATE |  | N | Closed date |
| reason | VARCHAR(100) |  | Y | Optional reason, e.g. away |

### Table 13: reviews

Rating system: driver ratings of a station after a completed booking, with the host's reply.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| station_id | BIGINT | FK | N | Rated station (references `stations.id`) |
| booking_id | BIGINT | UK, FK | N | Completed booking (one review per booking) (references `bookings.id`) |
| user_id | BIGINT | FK | N | Driver who rated (references `users.id`) |
| stars | INT |  | N | 1-5 |
| comment | VARCHAR(500) |  | Y | Written review |
| created_at | TIMESTAMP |  | N | Rated at |
| owner_reply | VARCHAR(500) |  | Y | Host's public reply |
| replied_at | TIMESTAMP |  | Y | Reply time |

## Module 7 — Slot Optimizer

### Table 14: user_preferences

Slot Optimizer: how much each factor matters to a driver (user preference input).

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| user_id | BIGINT | UK, FK | N | Driver (references `users.id`) |
| weight_price | INT |  | N | Importance of low price (0-100) |
| weight_distance | INT |  | N | Importance of short distance (0-100) |
| weight_wait | INT |  | N | Importance of short waiting time (0-100) |
| weight_speed | INT |  | N | Importance of fast charging (0-100) |
| weight_rating | INT |  | N | Importance of station rating (0-100) |
| max_distance_km | NUMERIC(5,1) |  | Y | Do not suggest stations farther than this |
| avoid_peak | BOOLEAN |  | N | Prefer off-peak slots |
| preferred_category | VARCHAR(20) |  | Y | PUBLIC, BUSINESS, HOME or empty for any |
| updated_at | TIMESTAMP |  | Y | Date and time of the last change |

### Table 15: demand_forecasts

AI-based charging demand prediction per station and hour.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| station_id | BIGINT | FK | N | Station (references `stations.id`) |
| forecast_date | DATE |  | N | Day predicted |
| hour_of_day | INT |  | N | Hour 0-23 |
| predicted_occupancy | NUMERIC(5,2) |  | N | Expected share of chargers in use (0-100 %) |
| predicted_wait_min | INT |  | N | Expected wait for a free charger |
| confidence | NUMERIC(4,2) |  | N | Model confidence 0-1 |
| model_version | VARCHAR(20) |  | N | Prediction model that produced the value |
| generated_at | TIMESTAMP |  | N | Time of the prediction run |

### Table 16: slot_recommendations

A driver's request for the best charging slot inside a time window.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| user_id | BIGINT | FK | N | Driver (references `users.id`) |
| vehicle_id | BIGINT | FK | N | Vehicle to charge (references `vehicles.id`) |
| window_start | TIMESTAMP |  | N | Earliest acceptable start (time-window optimization) |
| window_end | TIMESTAMP |  | N | Latest acceptable finish |
| current_percent | INT |  | N | Battery % now |
| target_percent | INT |  | N | Battery % wanted |
| latitude | DOUBLE |  | Y | Driver location used for distance |
| longitude | DOUBLE |  | Y | Driver location |
| chosen_option_id | BIGINT | FK | Y | Option the driver booked (references `recommendation_options.id`) |
| created_at | TIMESTAMP |  | N | Date and time the record was created |

### Table 17: recommendation_options

Ranked options returned by the weighted scoring engine (multi-option comparison).

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| recommendation_id | BIGINT | FK | N | Request (references `slot_recommendations.id`) |
| station_id | BIGINT | FK | N | Suggested station (references `stations.id`) |
| charger_id | BIGINT | FK | N | Suggested charger (references `chargers.id`) |
| slot_start | TIMESTAMP |  | N | Suggested start |
| slot_end | TIMESTAMP |  | N | Suggested end |
| estimated_cost | NUMERIC(10,0) |  | N | Price in PKR |
| distance_km | NUMERIC(6,2) |  | Y | Distance from the driver |
| expected_wait_min | INT |  | N | Predicted wait |
| score | NUMERIC(5,2) |  | N | Weighted score 0-100 |
| rank_no | INT |  | N | 1 = best |

## Module 8 — Owner Management

### Table 18: station_daily_stats

Station performance analytics, one row per station per day.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| station_id | BIGINT | FK | N | Station (references `stations.id`) |
| stat_date | DATE |  | N | Day (unique with station_id) |
| sessions | INT |  | N | Completed charging sessions |
| energy_kwh | NUMERIC(10,2) |  | N | Energy delivered |
| revenue | NUMERIC(12,0) |  | N | Revenue in PKR |
| occupancy_percent | NUMERIC(5,2) |  | N | Share of open hours chargers were in use |
| cancellations | INT |  | N | Cancelled bookings |
| no_shows | INT |  | N | No-show bookings |
| average_rating | NUMERIC(2,1) |  | Y | Average of ratings given that day |

### Table 19: revenue_reports

Revenue report exports requested by a station owner.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| owner_id | BIGINT | FK | N | Station owner (references `users.id`) |
| station_id | BIGINT | FK | Y | One station, or empty for all of the owner's stations (references `stations.id`) |
| period_start | DATE |  | N | First day of the report |
| period_end | DATE |  | N | Last day of the report |
| format | VARCHAR(10) |  | N | PDF or CSV |
| total_sessions | INT |  | N | Sessions in the period |
| total_revenue | NUMERIC(12,0) |  | N | Revenue in PKR |
| file_path | VARCHAR(255) |  | N | Location of the generated file |
| generated_at | TIMESTAMP |  | N | Export time |

## Module 9 — Maintenance Management

### Table 20: maintenance_schedules

Planned maintenance of a charger; chargers are unavailable for booking during the window.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| charger_id | BIGINT | FK | N | Charger to service (references `chargers.id`) |
| created_by | BIGINT | FK | N | Owner who scheduled it (references `users.id`) |
| title | VARCHAR(100) |  | N | e.g. Quarterly cable inspection |
| maintenance_type | VARCHAR(20) |  | N | PREVENTIVE, REPAIR or INSPECTION |
| scheduled_start | TIMESTAMP |  | N | Window start (charger becomes unavailable) |
| scheduled_end | TIMESTAMP |  | N | Window end |
| recurrence | VARCHAR(20) |  | N | NONE, MONTHLY or QUARTERLY |
| technician | VARCHAR(80) |  | Y | Assigned technician / company |
| status | VARCHAR(20) |  | N | SCHEDULED, IN_PROGRESS, COMPLETED, OVERDUE or CANCELLED |
| created_at | TIMESTAMP |  | N | Date and time the record was created |

### Table 21: maintenance_logs

Maintenance history: work actually carried out on a charger.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| charger_id | BIGINT | FK | N | Serviced charger (references `chargers.id`) |
| schedule_id | BIGINT | FK | Y | Schedule it completes; empty for unplanned repairs (references `maintenance_schedules.id`) |
| started_at | TIMESTAMP |  | N | Work started |
| completed_at | TIMESTAMP |  | Y | Work finished |
| work_done | VARCHAR(500) |  | N | Description of the work |
| parts_replaced | VARCHAR(200) |  | Y | Parts changed |
| cost | NUMERIC(10,0) |  | Y | Cost in PKR |
| performed_by | VARCHAR(80) |  | Y | Technician |
| health_after | INT |  | Y | Health score after the work |

### Table 22: charger_health

Charger health score calculated from faults, usage and service history.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| charger_id | BIGINT | UK, FK | N | Charger (references `chargers.id`) |
| health_score | INT |  | N | 0-100 (below 50 = needs attention) |
| uptime_percent | NUMERIC(5,2) |  | N | Availability over the last 30 days |
| faults_30d | INT |  | N | Faults reported in the last 30 days |
| sessions_since_service | INT |  | N | Sessions since the last service |
| last_service_at | TIMESTAMP |  | Y | Last completed maintenance |
| next_service_due | DATE |  | Y | Next service date; overdue alert after this |
| calculated_at | TIMESTAMP |  | N | Last calculation |

## Module 10 — Information Hub

### Table 23: forum_groups

Discussion groups, e.g. Islamabad EV Owners, BYD Pakistan.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| name | VARCHAR(80) | UK | N | Group name |
| description | VARCHAR(300) |  | Y | What the group is about |
| city | VARCHAR(60) |  | Y | City, for local groups |
| created_by | BIGINT | FK | N | Creator (references `users.id`) |
| member_count | INT |  | N | Members |
| created_at | TIMESTAMP |  | N | Date and time the record was created |

### Table 24: group_members

Users who joined a discussion group.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| group_id | BIGINT | PK, FK | N | Group (references `forum_groups.id`) |
| user_id | BIGINT | PK, FK | N | Member (references `users.id`) |
| member_role | VARCHAR(20) |  | N | MEMBER or MODERATOR |
| joined_at | TIMESTAMP |  | N | Joined at |

### Table 25: forum_posts

Forum discussions and Q&A questions.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| group_id | BIGINT | FK | Y | Group; empty for the public forum (references `forum_groups.id`) |
| author_id | BIGINT | FK | N | Writer (references `users.id`) |
| post_type | VARCHAR(20) |  | N | DISCUSSION or QUESTION |
| title | VARCHAR(150) |  | N | Title |
| body | TEXT |  | N | Content |
| tags | VARCHAR(150) |  | Y | Comma-separated tags, e.g. ccs2,lahore |
| status | VARCHAR(20) |  | N | VISIBLE, HIDDEN or REMOVED (moderation) |
| view_count | INT |  | N | Views |
| is_solved | BOOLEAN |  | N | Question has an accepted answer |
| created_at | TIMESTAMP |  | N | Date and time the record was created |
| updated_at | TIMESTAMP |  | Y | Date and time of the last change |

### Table 26: forum_replies

Replies to discussions and answers to questions.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| post_id | BIGINT | FK | N | Discussion / question (references `forum_posts.id`) |
| author_id | BIGINT | FK | N | Writer (references `users.id`) |
| body | TEXT |  | N | Content |
| upvotes | INT |  | N | Helpful votes |
| is_accepted | BOOLEAN |  | N | Accepted answer of a question |
| status | VARCHAR(20) |  | N | VISIBLE, HIDDEN or REMOVED |
| created_at | TIMESTAMP |  | N | Date and time the record was created |

### Table 27: news_articles

EV news feed items and new-station announcements.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| article_type | VARCHAR(20) |  | N | NEWS or STATION_ANNOUNCEMENT |
| title | VARCHAR(150) |  | N | Headline |
| summary | VARCHAR(500) |  | N | Short text shown in the feed |
| source_name | VARCHAR(80) |  | Y | Publisher of the news |
| source_url | VARCHAR(255) |  | Y | Link to the full article |
| image_url | VARCHAR(255) |  | Y | Cover image |
| station_id | BIGINT | FK | Y | Announced station (announcements only) (references `stations.id`) |
| created_by | BIGINT | FK | N | Administrator who published it (references `users.id`) |
| published_at | TIMESTAMP |  | N | Publication time |

### Table 28: charging_companies

Company charger directory: charging networks operating in Pakistan.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| company_name | VARCHAR(100) | UK | N | Company / network name |
| description | VARCHAR(300) |  | Y | About the company |
| website | VARCHAR(150) |  | Y | Website |
| phone | VARCHAR(20) |  | Y | Helpline |
| cities | VARCHAR(200) |  | Y | Cities served |
| connector_types | VARCHAR(60) |  | Y | Connectors offered, e.g. CCS2, Type 2 |
| station_count | INT |  | N | Stations in the network |
| verified | BOOLEAN |  | N | Details confirmed by an administrator |
| updated_at | TIMESTAMP |  | Y | Date and time of the last change |

## Module 11 — Admin Panel

### Table 29: disputes

Dispute resolution between drivers and station owners about a booking.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| booking_id | BIGINT | FK | N | Booking in question (references `bookings.id`) |
| raised_by | BIGINT | FK | N | User who opened the dispute (references `users.id`) |
| category | VARCHAR(30) |  | N | OVERCHARGED, CHARGER_FAULT, NO_ACCESS, OVERSTAY_FEE, OTHER |
| description | VARCHAR(1000) |  | N | What happened |
| status | VARCHAR(20) |  | N | OPEN, UNDER_REVIEW, RESOLVED or REJECTED |
| assigned_admin_id | BIGINT | FK | Y | Administrator handling it (references `users.id`) |
| resolution | VARCHAR(1000) |  | Y | Decision |
| refund_amount | NUMERIC(10,0) |  | Y | Refund in PKR, if any |
| created_at | TIMESTAMP |  | N | Date and time the record was created |
| resolved_at | TIMESTAMP |  | Y | Closed at |

### Table 30: content_reports

Content moderation: posts, replies, reviews or listings reported by users.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| reporter_id | BIGINT | FK | N | User who reported (references `users.id`) |
| target_type | VARCHAR(20) |  | N | POST, REPLY, REVIEW or LISTING |
| target_id | BIGINT |  | N | Id of the reported item |
| reason | VARCHAR(30) |  | N | SPAM, ABUSIVE, FALSE_INFO, OTHER |
| details | VARCHAR(300) |  | Y | Reporter's note |
| status | VARCHAR(20) |  | N | PENDING, ACTION_TAKEN or DISMISSED |
| reviewed_by | BIGINT | FK | Y | Moderating administrator (references `users.id`) |
| action_taken | VARCHAR(30) |  | Y | HIDDEN, REMOVED, USER_WARNED, USER_DISABLED |
| created_at | TIMESTAMP |  | N | Date and time the record was created |
| reviewed_at | TIMESTAMP |  | Y | Decision time |

### Table 31: admin_audit_log

Every administrator action (approvals, disables, dispute decisions) for accountability.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| admin_id | BIGINT | FK | N | Administrator (references `users.id`) |
| action | VARCHAR(40) |  | N | e.g. HOST_VERIFIED, USER_DISABLED, DISPUTE_RESOLVED |
| target_type | VARCHAR(20) |  | N | USER, STATION, BOOKING, DISPUTE, POST... |
| target_id | BIGINT |  | N | Affected record |
| details | VARCHAR(500) |  | Y | Extra information |
| created_at | TIMESTAMP |  | N | Date and time the record was created |

## Module 12 — Notification Center

### Table 32: notifications

Notification center: in-app alerts (also e-mailed) for every module.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| user_id | BIGINT | FK | N | Recipient (references `users.id`) |
| type | VARCHAR(30) |  | N | BOOKING_CONFIRMED, BOOKING_REMINDER, CHARGING_COMPLETE, OVERSTAY_ALERT, QUEUE_TURN, MAINTENANCE_STATUS, NEW_STATION, HOST_VERIFIED, NEW_REVIEW ... |
| title | VARCHAR(120) |  | N | Heading |
| message | VARCHAR(600) |  | N | Text |
| booking_id | BIGINT | FK | Y | Related booking (opens it when tapped) (references `bookings.id`) |
| is_read | BOOLEAN |  | N | Read by the user |
| created_at | TIMESTAMP |  | N | Sent at |

### Table 33: notification_preferences

Which alerts a user wants and through which channel.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| user_id | BIGINT | UK, FK | N | User (references `users.id`) |
| booking_alerts | BOOLEAN |  | N | Confirmations, reminders, changes |
| charging_alerts | BOOLEAN |  | N | Charging complete and overstay |
| maintenance_alerts | BOOLEAN |  | N | Maintenance status changes |
| announcement_alerts | BOOLEAN |  | N | New stations and news |
| email_enabled | BOOLEAN |  | N | Also send by e-mail |
| push_enabled | BOOLEAN |  | N | Send phone push notifications |
| quiet_start | TIME |  | Y | No push from (e.g. 23:00) |
| quiet_end | TIME |  | Y | No push until (e.g. 07:00) |

### Table 34: device_tokens

Phones registered for push notifications.

| Column | Data type | Key | Null | Description |
|---|---|---|---|---|
| id | BIGSERIAL | PK | N | Unique identifier (auto-increment) |
| user_id | BIGINT | FK | N | User (references `users.id`) |
| token | VARCHAR(255) | UK | N | Push token from the phone |
| platform | VARCHAR(10) |  | N | ANDROID or IOS |
| created_at | TIMESTAMP |  | N | Date and time the record was created |
| last_seen_at | TIMESTAMP |  | Y | Last time the app was opened |
