# Intelligent EV Charging Network Platform (FYP — SZABIST Islamabad)

| Part | Tech |
|------|------|
| Mobile app | React Native + Expo SDK 58, Expo Router, react-native-maps, expo-location, expo-secure-store, Axios |
| Web frontend | React (Vite), Tailwind CSS, Framer Motion, Axios |
| Backend | Java 21, Spring Boot 3.5, Spring Security, Spring Data JPA, JWT, BCrypt, JavaMail |
| Database | PostgreSQL |

```
FypRepo/
├── backend/    Spring Boot REST API  (http://localhost:8080/api)  — web aur mobile dono isi ko use karte hain
├── mobile/     React Native (Expo) mobile app — phone pe Expo Go se chalti hai (mobile/README.md dekho)
└── frontend/   React web app         (http://localhost:5173)
```

> **Mobile app:** panel ke kehne pe driver app ab React Native (Expo) mein bhi hai — Module 1–6 sab (Module 6 mein station owner aur admin screens bhi).
> Chalane ka tareeqa: [`mobile/README.md`](mobile/README.md).

---

## Module 1 — Authentication & Profile ✅

| Feature (proposal) | Kahan hai |
|---|---|
| **Signup** (role-based: Driver / Station Owner) | `POST /api/auth/signup` · `SignupPage.jsx` |
| **Signin** (+ 5 ghalat password = 15 min lock) | `POST /api/auth/login` · `LoginPage.jsx` |
| **Recover Password** (email pe 6-digit code) | `/api/auth/forgot-password`, `/api/auth/reset-password` |
| **Two Way Verification** — (1) signup pe email verification code (2) Security page se on karo to har login pe password ke baad email pe 6-digit code | `/api/auth/verify-email`, `/api/profile/mfa/*`, `/api/auth/login/mfa` |
| **Social Media Sign-in** (Google) | `POST /api/auth/google` · `GoogleSignInButton.jsx` |
| **Profile and Vehicle Management** | `/api/profile`, `/api/vehicles` · `ProfilePage.jsx`, `VehiclesPage.jsx` |
| **Input Validation Rules** | Backend: `common/ValidationRules.java` · Frontend: `src/utils/validation.js` |

### Roles
- **DRIVER** — signup se banta hai; vehicles add kar sakta hai.
- **STATION_OWNER** — signup se banta hai (signup pe "Station Owner" select karo).
- **ADMIN** — public signup se **nahi** banta. Pehli dafa backend start hone pe khud ban jata hai:
  - Email: `admin@evplatform.local`
  - Password: `Admin@12345` (`ADMIN_EMAIL` / `ADMIN_PASSWORD` env variables se change karo)

Login ke baad Driver/Owner → `/dashboard`, Admin → `/admin/users`.

### Vehicle fields (Compatibility Engine & Cost Calculator yahi data use karenge)
make, model, year, battery capacity (kWh), connector type (`CCS2` / `CHADEMO` / `TYPE2`), full-charge range (km),
current battery %, registration number, primary vehicle. Max 5 vehicles per driver.

### Validation rules (summary)
| Field | Rule |
|---|---|
| Full name | 3–60 letters (space . ' - allowed) |
| Email | valid format, max 100, unique |
| Password | 8–64, uppercase + lowercase + number + special char, no spaces |
| Phone | Pakistani mobile `03XXXXXXXXX` / `+923XXXXXXXXX` (DB mein AES-256 encrypted) |
| OTP / 2FA code | exactly 6 digits, 10 min expiry, max 5 tries |
| Vehicle | year 2010–2030, battery 10–250 kWh, range 50–1200 km, battery 0–100 %, plate like `ABC-123` |

### Security
- Passwords → **BCrypt** (strength 12)
- Login → **JWT** (24h); 2-step login uses a separate 10-min token that can't access the API
- Phone numbers → **AES-256-GCM** encrypted in PostgreSQL
- Saare email codes (verify / reset / 2-step) → sirf SHA-256 hash store hota hai, 10 min expiry, max 5 tries

---

## Module 2 — Station Discovery ✅

Page: **Find Chargers** (`/stations`) — har role ke liye nav mein.

| Feature (proposal) | Kahan hai |
|---|---|
| **Location Based Search and Category** | "Near me" (browser GPS) ya city select + radius slider (2–100 km); category buttons: All / Public / Cafés & businesses / Home chargers; text search (naam, area, city) |
| **Filters** | Connector (CCS2 / CHAdeMO / Type 2) — driver ki primary vehicle ka connector khud select hota hai ("Fits my …"); charging speed (22+/50+/120+ kW); max price (Rs/kWh) |
| **Availability and Status Filter** | "Available now" (koi matching charger free ho), "Open now" (Pakistan time), station status: Operational / Maintenance / Offline |
| **Rating and Facilities Filter** | Min rating (3+/4+/4.5+), facilities (Wi-Fi, Café, Restroom, Parking, Lounge, Prayer area, …) — saari selected facilities honi chahiye |
| **Sort Options** | Nearest, Cheapest, Top rated, Fastest, Most available |
| **Search Results Map View** | "List + Map" view: left list, right map; card click → map pe fly + popup |
| **Map View** | Full map view; pins ka rang availability batata hai (green free, amber busy, grey closed, red unavailable), pin pe free chargers ki ginti |

Station details drawer: chargers table (bay, connector, kW, Rs/kWh, status), opening hours, facilities, rating,
"Get directions" (Google Maps). "Book a slot" Booking & Queue module mein aayega.

**Map:** Leaflet + OpenStreetMap (CARTO dark tiles) — **koi API key nahi chahiye**, free hai.

**Demo data:** backend pehli dafa start hone pe 27 sample stations bana deta hai (Islamabad, Rawalpindi, Lahore,
Karachi, M-2 Bhera) — naam fictional hain. Owner Management module aane ke baad owners khud stations add karenge.
Seed band karne ke liye: `app.seed.stations: false`.

### API
| Method | Path | |
|---|---|---|
| GET | `/api/stations` | search — sab params optional (neeche) |
| GET | `/api/stations/{id}?lat=&lng=` | details + chargers |
| GET | `/api/stations/filters` | cities, categories, connectors, facilities, statuses, sort options |

Search params: `q`, `lat`, `lng`, `radiusKm` (default 25), `city`, `category` (PUBLIC/BUSINESS/HOME),
`connectors=CCS2,TYPE2`, `minPowerKw`, `maxPrice`, `availableOnly`, `statuses=OPERATIONAL,MAINTENANCE`,
`openNow`, `minRating`, `facilities=WIFI,CAFE`, `sort` (DISTANCE/PRICE/RATING/POWER/AVAILABILITY), `limit`.

Example: `/api/stations?lat=33.7086&lng=73.0551&radiusKm=10&connectors=CCS2&availableOnly=true&sort=PRICE`

Distance Haversine formula se nikalta hai; pehle DB mein bounding-box filter lagta hai (`idx_station_lat_lng` index).
Agar connector filter laga ho to price/power/free-count sirf un chargers se nikalte hain jo match karte hain.

### Tables
`stations` (name, category, address, city, latitude, longitude, status, hours, rating, owner) ·
`chargers` (station, connector, power kW, price/kWh, status) · `station_facilities`

---

## Module 3 — Compatibility Engine ✅

| Feature (proposal) | Kahan hai |
|---|---|
| **Vehicle Connector and Charger Type Match** | `compatibility/CompatibilityRules.java` — gaari ka main port + extra ports/adapters; **CCS2 inlet Type 2 AC plug bhi leta hai** (CCS2 ka upper hissa Type 2 hi hota hai); speed = min(charger kW, gaari ki AC/DC limit) |
| **Compatible and Incompatible Display** | Station card/map popup pe badge: ✓ Fits your car / ! Some chargers fit / ✕ Doesn't fit; "Your car: up to 88 kW"; details mein har charger ke neeche wajah |
| **Auto Filter Incompatible Stations** | Find Chargers → Filters → Compatibility: "Charging for" (primary vehicle default) + "Hide incompatible stations" (default ON). Off karo to incompatible stations dhundle (faded) dikhte hain |
| **Multi Connector Support CCS2 CHAdeMO Type 2** | Vehicle form: "Extra ports / adapters" (e.g. Nissan Leaf = CHAdeMO + Type 2), max AC kW, max DC kW; vehicle card pe "Compatible chargers" list |
| **Pre Booking Compatibility Warning** | Station details → charger chuno → **Check & book** → OK / WARNING / BLOCKED + reasons + recommended charger |

### Pre-booking checks
| Check | Severity |
|---|---|
| Connector fit nahi hota | BLOCKER (+ same station ka behtar charger suggest) |
| Station maintenance / offline | BLOCKER |
| Charger out of service | BLOCKER |
| Charger abhi in use | WARNING (queue) |
| Station abhi band hai | WARNING |
| Battery range se zyada door (seedha distance × 1.3 road factor) | WARNING |
| Slow AC (< 11 kW) — full hone ka andaza (ghante) | WARNING |
| Gaari ki power limit charger se kam | INFO |

Booking & Queue module booking banane se pehle yahi `POST /api/compatibility/pre-booking-check` call karega aur BLOCKED pe booking rok dega.

### API
| Method | Path | Auth |
|---|---|---|
| GET | `/api/compatibility/vehicles/{vehicleId}` — CCS2/CHAdeMO/Type 2 mein se kya chalega | DRIVER |
| POST | `/api/compatibility/pre-booking-check` `{vehicleId, stationId, chargerId?, lat?, lng?}` | DRIVER |
| GET | `/api/stations?vehicleId=..&hideIncompatible=true` — har result mein `compatibility`, `compatibleChargers`, `effectiveMaxPowerKw` | any |
| GET | `/api/stations/{id}?vehicleId=..` — har charger mein `compatible`, `matchType`, `effectivePowerKw`, `compatibilityNote` | any |

Doosre user ki vehicle id bhejo to `404` (ownership check).

**Naye columns:** `vehicles.max_ac_power_kw`, `vehicles.max_dc_power_kw`, table `vehicle_extra_connectors` (Hibernate khud bana deta hai).

## Module 4 — Cost Calculator ✅

Mobile app → **Find Chargers → koi station kholo → "Cost calculator" card** (sirf EV Driver). Vehicle Find Chargers se aati hai; warna card mein apni gaari chun lo.

| Feature (proposal) | Kahan hai |
|---|---|
| **Current Battery and Target Battery Input** | Card mein − / + (5% steps) aur battery bar. Default: gaari ka saved battery % → 80% (80% se upar ho to 100%) |
| **Required kWh Auto Calculation** | battery kWh × (target − current)% → "Required energy". Charger ko is se zyada dena padta hai (losses): DC ÷ 0.92, AC ÷ 0.88 |
| **Multi Pricing Model Per kWh Per Min Fixed** | `Charger.pricingModel`: `PER_KWH` (energy × rate), `PER_MINUTE` (minutes × rate), `FIXED` (har session ka ek price) |
| **Peak and Off Peak Pricing** | `Station.peakStart/peakEnd/peakMultiplier`. Session ko minute-by-minute chala ke sirf peak waale minutes pe multiplier lagta hai (raat 12 ke paar waali window bhi chalti hai) |
| **Pre Charge Cost Preview** | Har charger: time, kWh, price, Cheapest / Fastest badge, "Peak +Rs ..." badge; start time chips (Now / Peak / After peak / Morning); **"Start at 22:00 and save Rs ..."** tip |

### Hisaab (formula) — `cost/CostCalculator.java`
1. Speed = Compatibility Engine ka `effectivePowerKw` (charger aur gaari mein jo kam ho).
2. DC: 80% tak speed × 0.85, **80% ke baad × 0.35** (battery protect karne ke liye DC slow ho jata hai). AC: × 0.95.
3. Har minute: kitni kWh gayi, wo minute peak mein tha ya nahi.
4. Price: PER_KWH = off-peak kWh × rate + peak kWh × rate × multiplier; PER_MINUTE = isi tarah minutes pe; FIXED = session price.
5. Rupay poore round (Rs 2,474), kWh 2 decimals.

Example: BYD Atto 3 (60.48 kWh), 30% → 80%, Blue Area Bay 4 (Type 2, Rs 72/kWh, AC 7 kW): 30.24 kWh battery mein, 34.36 kWh charger se, 5 h 11 min. 17:00 se shuru → peak surcharge +Rs 598, total Rs 3,073; 22:00 se → Rs 2,474.

### Seed pricing (`station/PricingDefaults.java`)
Sirf khaali fields bharta hai — purani database pe bhi chalta hai, aur jo price aap khud set karo wo overwrite nahi hoti.

| Station | Pricing | Peak |
|---|---|---|
| Public stations | per kWh | 17:00–22:00 × 1.25 |
| Business stations | per kWh | 18:00–23:00 × 1.15 |
| Home chargers | per kWh | nahi |
| F-7 Markaz Café Charge, Packages Mall EV Bay, Shahrah-e-Faisal Business Tower | AC chargers **per minute** (Rs 12 / 14 / 10) | business |
| Serene Gym & Spa Charging, E-11 Home Charger (Ahmed) | **fixed** (Rs 900 / 1,200 per session) | — |

### API
| Method | Path | Auth |
|---|---|---|
| POST | `/api/cost/estimate` `{vehicleId, stationId, chargerId?, currentPercent?, targetPercent?, startTime? "HH:mm"}` | DRIVER |
| GET | `/api/stations/{id}` — ab har charger mein `pricingModel`, `priceLabel` aur station pe `peak {start, end, multiplier, peakNow}` | any |

Response: `batteryKwh`, `peak`, har charger ka `{energyKwh, minutes, peakMinutes, cost, peakSurcharge, compatible, note}`, `cheapestChargerId`, `fastestChargerId`, `offPeakTip {startTime, cost, savings}`. Target ≤ current ya ghalat time → `400`; doosre ki vehicle → `404`.

**Naye columns:** `chargers.pricing_model`, `chargers.price_per_minute`, `chargers.session_price`, `stations.peak_start`, `stations.peak_end`, `stations.peak_multiplier` (Hibernate khud bana deta hai, `ddl-auto: update`).

## Module 5 — Booking and Queue ✅

Mobile app (EV Driver): station details → **Book a slot** / **Join virtual queue**; naya **Bookings** tab; Home pe "Next booking" card.

| Feature (proposal) | Kahan hai |
|---|---|
| **Time Slot Booking** | `book` screen: din (aaj + 6 din), charger, 30-min grid ke start times, har slot ki price (☀ = peak). Slot ki lambai Cost Calculator ke time se aati hai (15 min pe round up). Double booking `SELECT … FOR UPDATE` (charger row lock) se rukti hai |
| **Real Time Availability Check** | Station details mein har charger ka **LIVE** status (Free now / In use until 03:09 / Booked soon / Overstaying / Held for queue), har 15 second refresh |
| **Virtual Queue Position and Wait Time** | Koi fitting charger free na ho to "Join virtual queue" → position (#1), log aage, andaazan wait aur start time. Charger free hote hi pehle driver ko **10 minute** ke liye offer ("It's your turn!" → Book it now); na le to agle ko |
| **Booking Confirmation and Reminder** | Reference code (EV-XXXXXX), confirmation email + in-app alert; slot se **30 min pehle reminder** |
| **Overstay Detection Alert** | Slot khatam aur gaari abhi bhi lagi hai → warning; **10 min** grace ke baad overstay alert (driver ko, agle booked driver ko "charger may be delayed", aur station owner ko). App mein laal banner + minutes |
| **Cancel and Reschedule** | Cancel: start se 30 min pehle tak free, us ke baad "late cancellation". Reschedule: max 2 dafa, din/time/charger badal sakte ho |

### Booking rules (`booking/BookingRules.java`)
| Rule | Value |
|---|---|
| Kitne din aage | 7 |
| Ek driver ki upcoming bookings | max 3; ek waqt mein ek hi booking |
| Check-in | start se 10 min pehle khulta hai |
| No-show | start ke 15 min baad tak check-in nahi → slot release (agar charger pichle driver ke overstay se blocked ho to release nahi hota) |
| Walk-in (station ne charger "In use" mark kiya, booking nahi) | 30 min busy maana jata hai |

**Check-in / Finish:** asal charger hardware abhi nahi hai, is liye driver app se "I'm here — start charging" aur "Finish charging & unplug" dabata hai (charger `OCCUPIED` / `AVAILABLE` ho jata hai).

**Scheduler:** `BookingScheduler` har minute reminders, no-shows, overstay aur queue offers check karta hai. Emails `MailService` se jati hain (`app.mail.enabled=false` ho to console mein print).

**Wait time ka hisaab:** har fitting charger kab free hoga (bookings + chal rahi session), phir aage waale har driver apni session ki lambai ke liye sab se pehle free hone wala charger le leta hai → aap ki baari ka waqt.

### API
| Method | Path | Auth |
|---|---|---|
| GET | `/api/availability/stations/{id}` — live state har charger | any |
| GET | `/api/bookings/slots?vehicleId&stationId&date?&chargerId?&currentPercent?&targetPercent?&rescheduleBookingId?` | DRIVER |
| POST | `/api/bookings` `{vehicleId, stationId, chargerId, startAt "2026-10-16T17:00", currentPercent?, targetPercent?}` | DRIVER |
| GET | `/api/bookings` (upcoming + past), `/api/bookings/{id}` | DRIVER |
| POST | `/api/bookings/{id}/cancel` `{reason?}` · `/check-in` · `/finish` | DRIVER |
| PUT | `/api/bookings/{id}/reschedule` `{startAt, chargerId?}` | DRIVER |
| POST / GET / DELETE | `/api/queue` `{vehicleId, stationId}` · `/api/queue/me` · `/api/queue/{id}` | DRIVER |
| GET / POST | `/api/notifications` · `/api/notifications/read-all` | any |

Error codes (409): `SLOT_TAKEN`, `OVERLAP`, `TOO_MANY_BOOKINGS`, `RESCHEDULE_LIMIT`, `TOO_EARLY`, `CHARGER_BUSY`, `CHARGER_FREE` (queue ki zaroorat nahi, seedha book karo), `ALREADY_QUEUED`.

**Naye tables:** `bookings`, `queue_entries`, `notifications` (Hibernate khud bana deta hai).

---

## Module 6 — Charger Marketplace ✅

Mobile app: **Station Owner** ko naya **My Chargers** tab, **Admin** ko **Verify** tab. Drivers ko station details pe badge, host card aur ratings; completed booking pe star rating.

| Feature (proposal) | Kahan hai |
|---|---|
| **Business Partner Registration** | My Chargers → *Register as host*: **Home owner** (CNIC zaroori) ya **Business partner** (business type + NTN / SECP no.). CNIC aur phone DB mein encrypted (AES-GCM); host ko CNIC masked dikhta hai `61101-*******-1` |
| **Home Owner Charger Listing** | *List a charger*: naam, description, address, location (*Use my location* / city chip / lat-lng), facilities, chargers (home: max 2, sirf AC Type 2, ≤ 22 kW; business: max 10). Edit, Pause/Resume, Delete (booking history ho to delete nahi — pause karo) |
| **Home Charger Pricing Set** | Har charger ka model: per kWh (Rs 20–200), per minute (Rs 1–50) ya fixed per session (Rs 100–5000) + optional peak hours (× 1.0–2.0). Form mein live "≈ Rs 72/kWh" — drivers isi se compare / filter karte hain |
| **Home Charger Availability Calendar** | Listing → *Calendar*: har din ke 1–3 opening windows (presets: *Every day 8–22*, *24 hours*, *Evenings + weekends*, *Business hours*), month view (open / closed / blocked / bookings ke dots), din tap karo → us din ki bookings ya **Block this day** (reason ke sath). Jis din booking ho wo block nahi hota. Search, slots, booking aur "Open now" sab is calendar ko follow karte hain |
| **Verification Badge** | Admin → Verify tab: pending hosts (poora CNIC / NTN), **Verify** ya **Reject** (reason). Verify → saari listings live + badge **Verified host** / **Verified business**; reject → listings hidden, host ko reason dikhta hai, details theek karke dobara bhej sakta hai. Verified identity (type, CNIC, NTN) lock ho jati hai |
| **Rating System** | Completed booking pe 1–5 stars + comment (14 din ke andar, ek booking = ek rating). Station rating running average se update; station page pe average, 5→1 distribution, latest reviews ("verified booking"). Host *Reviews* se reply karta hai — reply driver ko station page pe dikhta hai |

**Visibility rule:** listing drivers ko sirf tab dikhti hai jab host **verified** ho aur listing **listed** (paused nahi). Hidden listing search / booking / queue / cost mein nahi aati; owner khud "Driver view" se preview dekh sakta hai.

**Alerts (in-app + email):** host ko `HOST_VERIFIED`, `HOST_REJECTED`, `HOST_NEW_BOOKING` (driver ne book kiya), `NEW_REVIEW`. My Chargers tab mein Alerts list + stats (upcoming bookings, sessions, kamai, average rating).

### API
| Method | Path | Auth |
|---|---|---|
| GET / PUT | `/api/host/profile` `{hostType, displayName, businessType?, registrationNumber?, cnic?, contactPhone, address, city, about?}` | STATION_OWNER |
| GET / POST | `/api/host/listings` · `{name, description?, address, city, latitude, longitude, facilities[], chargers:[{id?, label, connectorType, powerKw, pricingModel, price, status?}], peakStart?, peakEnd?, peakMultiplier?}` | STATION_OWNER |
| GET / PUT / DELETE | `/api/host/listings/{id}` · PATCH `/api/host/listings/{id}/listed` `{listed}` | STATION_OWNER |
| GET | `/api/host/listings/{id}/calendar?month=2026-12` | STATION_OWNER |
| PUT | `/api/host/listings/{id}/hours` `{windows:[{day:"MONDAY", opensAt:"18:00", closesAt:"23:59"}]}` (23:59 = raat 12) | STATION_OWNER |
| POST / DELETE | `/api/host/listings/{id}/blocked` `{date, reason?}` · `/api/host/listings/{id}/blocked/{date}` | STATION_OWNER |
| GET · POST | `/api/host/reviews` · `/api/host/reviews/{id}/reply` `{reply}` | STATION_OWNER |
| POST | `/api/bookings/{id}/review` `{stars, comment?}` | DRIVER |
| GET | `/api/stations/{id}/reviews` | any |
| GET · POST | `/api/admin/hosts?status=PENDING` · `/api/admin/hosts/{id}/verify` · `/api/admin/hosts/{id}/reject` `{note}` | ADMIN |

Error codes: `PROFILE_REQUIRED`, `CNIC_REQUIRED`, `REGISTRATION_REQUIRED`, `VERIFIED_LOCKED`, `HOME_CHARGER_LIMIT`, `PRICE_OUT_OF_RANGE`, `DUPLICATE_LABEL`, `PEAK_INCOMPLETE`, `OVERLAPPING_WINDOWS`, `BOOKINGS_ON_DATE` (409), `CHARGER_HAS_BOOKINGS` (409), `HAS_BOOKINGS` (409), `NOT_COMPLETED`, `ALREADY_REVIEWED` (409), `REVIEW_WINDOW_CLOSED`.

**Naye tables:** `host_profiles`, `reviews`, `station_weekly_hours`, `station_blocked_dates` (+ `stations.listed`, `stations.verification_status`, `bookings.review_stars`). Purane seeded stations "Platform verified" maane jate hain aur pehle ki tarah simple hours use karte hain.

**Demo ka tareeqa:** (1) owner account se signup → My Chargers → Register as host → List a charger; (2) admin (`admin@evplatform.local`) → Verify tab → Verify; (3) driver → Find Chargers mein listing badge ke sath → book → check-in → finish → rate; (4) owner → Reviews → Reply.

---

## Windows pe chalana (VS Code)

### 1. Database banao (pgAdmin 4 ya psql)
pgAdmin → Servers → PostgreSQL 18 → Databases → right-click → **Create → Database** → naam: `ev_platform`

ya terminal mein:
```powershell
psql -U postgres -c "CREATE DATABASE ev_platform;"
```

### 2. Backend
Default DB user/password `postgres` / `postgres` hai. Agar tumhara PostgreSQL password kuch aur hai to
terminal mein pehle set karo:

```powershell
cd backend
$env:DB_PASSWORD="tumhara_postgres_password"
.\mvnw.cmd spring-boot:run
```
(Maven install karne ki zaroorat nahi — `mvnw.cmd` khud download kar leta hai.)

Ya VS Code mein: **Spring Boot Dashboard** (left sidebar) → `ev-platform-backend` → ▶ Run.
(Is case mein password `backend/src/main/resources/application.yml` mein `DB_PASSWORD` default ki jagah daal do — commit mat karna.)

`Started EvPlatformApplication` aur `Seeded admin account` console mein dikhe to backend ready hai.

> **Email codes kahan milenge?** By default email band hai (`MAIL_ENABLED=false`), to verification / reset code
> **backend console** mein print hota hai:
> ```
> ======== EMAIL (mail disabled, printed instead) ========
> Your verification code is: 405154
> ```
> Real email ke liye: `backend/src/main/resources/application-local.yml.example` ko copy karke
> `application-local.yml` banao (usi folder mein) aur Gmail + App Password daalo, `app.mail.enabled: true`.
> Ye file `.gitignore` mein hai — passwords GitHub pe nahi jayenge. **`application.yml` mein kabhi real password mat likho.**

### 3. Frontend (naya terminal)
```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```
Browser: http://localhost:5173

### 4. Tests (backend)
```powershell
cd backend
.\mvnw.cmd test
```
Integration tests in-memory H2 DB pe chalte hain (PostgreSQL ki zaroorat nahi): signup → verify → login →
vehicles → MFA → password reset → lockout → role access; station search ke saare filters/sorts (`StationSearchIntegrationTest`), compatibility rules (`CompatibilityRulesTest`) aur auto-filter + pre-booking check (`CompatibilityIntegrationTest`). Cost calculator (`CostCalculatorTest`, `CostIntegrationTest`) aur booking + queue + reminders + overstay (`BookingIntegrationTest`, test clock aage badha ke).

---

## Google Sign-in setup (optional)
1. https://console.cloud.google.com → New project → **APIs & Services → Credentials → Create credentials → OAuth client ID**
2. Type: **Web application**. *Authorized JavaScript origins*: `http://localhost:5173`
3. Client ID copy karo aur dono jagah lagao:
   - `frontend/.env` → `VITE_GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com`
   - backend env → `GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com`
4. Frontend restart karo — Login/Signup pe "Continue with Google" button aa jayega.
   (Client ID na ho to button hide rehta hai, baqi sab chalta hai.)

---

## Environment variables (backend)
| Variable | Default | Kaam |
|---|---|---|
| `DB_URL` | `jdbc:postgresql://localhost:5432/ev_platform` | DB connection |
| `DB_USERNAME` / `DB_PASSWORD` | `postgres` / `postgres` | DB login |
| `JWT_SECRET` | dev key | base64, ≥ 32 bytes — production mein change karo |
| `AES_KEY` | dev key | base64, exactly 32 bytes — production mein change karo |
| `MAIL_ENABLED` | `false` | `true` = real email bhejo |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | – | SMTP login |
| `GOOGLE_CLIENT_ID` | – | Google sign-in |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@evplatform.local` / `Admin@12345` | seeded admin |
| `FRONTEND_URL` | `http://localhost:5173` | CORS |

Naya key banane ke liye (PowerShell):
```powershell
[Convert]::ToBase64String((1..32 | % { Get-Random -Max 256 }))
```

---

## API reference (Module 1)
| Method | Path | Auth |
|---|---|---|
| POST | `/api/auth/signup` | public |
| POST | `/api/auth/verify-email` | public |
| POST | `/api/auth/resend-verification` | public |
| POST | `/api/auth/login` → `{accessToken}` ya `{mfaRequired, mfaToken, maskedEmail}` (code email ho jata hai) | public |
| POST | `/api/auth/login/mfa` | public (mfaToken + email code) |
| POST | `/api/auth/login/mfa/resend` | public (mfaToken) |
| POST | `/api/auth/google` | public |
| POST | `/api/auth/forgot-password` | public |
| POST | `/api/auth/reset-password` | public |
| GET | `/api/auth/me` | any role |
| GET / PUT | `/api/profile` | any role |
| PUT | `/api/profile/password` | any role |
| POST | `/api/profile/mfa/send-code`, `/enable`, `/disable` (email code se confirm) | any role |
| GET / POST | `/api/vehicles` | DRIVER |
| PUT / DELETE | `/api/vehicles/{id}` | DRIVER |
| GET | `/api/admin/users` | ADMIN |
| PATCH | `/api/admin/users/{id}/enabled?value=true\|false` | ADMIN |

Errors hamesha is shape mein aate hain:
```json
{ "status": 400, "code": "VALIDATION_FAILED", "message": "...", "fieldErrors": { "email": "Enter a valid email address" } }
```

## Next modules
- **Slot Optimizer:** AI demand prediction ke liye `bookings` table (station, charger, start/end, status) history hai; recommendation scoring mein `Station.rating` (Module 6), price (`CostCalculator`) aur free slots (`AvailabilityService`) use karo.
- Naya controller `/api/...` ke under banao; `@AuthenticationPrincipal AuthUser me` se current user mil jayega.
