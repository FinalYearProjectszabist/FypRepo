# EV Charge Network — Mobile App (React Native + Expo)

Driver ki mobile app. **Backend wahi hai** (`../backend`, Spring Boot + PostgreSQL) — app usi ki REST APIs call karti hai.

| | |
|---|---|
| Framework | React Native 0.88 + **Expo SDK 58** (JavaScript) |
| Navigation | Expo Router (`src/app/` — har file ek screen) |
| Map | react-native-maps (Android: Google Maps, iOS: Apple Maps) |
| Location | expo-location (phone ka GPS) |
| Token storage | expo-secure-store (phone ka encrypted storage) |
| HTTP | Axios |

## Modules jo app mein hain
- **Module 1 — Authentication & Profile:** Signup (Driver / Station Owner), Signin, Email verification, Two-step verification (email code), Forgot / Reset password, Profile, Password change, Vehicle management (extra ports, max AC/DC kW), Input validation (web wale same rules — `src/lib/validation.js`)
- **Module 2 — Station Discovery:** Near me (GPS) / city + radius, category, text search, filters (connector, speed, price, availability, status, open now, rating, facilities), sort, **List view + Map view**, station details, Google Maps directions
- **Module 3 — Compatibility Engine:** "Charging for" vehicle, hide incompatible stations, compatibility badge + "Your car: X kW", har charger ka fit / not fit, **Check & book** (pre-booking warning: OK / WARNING / BLOCKED + recommended charger)

Google sign-in aur 3D background sirf web version mein hain.

---

## Phone pe kaise chalayein (Expo Go)

**1. Phone pe Expo Go install karo**
Play Store / App Store → **"Expo Go"**. Latest version hona chahiye (ye app SDK 58 ki hai).

**2. Laptop aur phone ek hi Wi-Fi pe hon.**

**3. Backend chalao** (Terminal 1):
```powershell
cd D:\FypRepo\backend
.\mvnw.cmd spring-boot:run
```
> Windows pehli dafa "Allow Java through firewall?" poochega → **Private networks ✓** → Allow.
> Ye nahi kiya to phone backend tak nahi pahunch payega.

**4. Mobile app chalao** (Terminal 2):
```powershell
cd D:\FypRepo\mobile
npm install
npx expo start
```
Terminal mein ek **QR code** aayega.

**5. QR code scan karo**
- Android: Expo Go app → **"Scan QR code"**
- iPhone: normal **Camera** app se scan karo

App phone pe khul jayegi. Code badlo to app khud reload ho jati hai.

### Backend ka address
App khud laptop ka Wi-Fi IP use karti hai (wahi jis se `npx expo start` chala) aur `http://<laptop-ip>:8080/api` pe backend dhoondti hai — kuch set nahi karna.
Agar backend kisi aur jagah hai to `mobile/.env` banao (`.env.example` dekho):
```
EXPO_PUBLIC_API_URL=http://192.168.1.5:8080/api
```

### Masle aur hal
| Masla | Hal |
|---|---|
| "Cannot reach the server at http://…:8080/api" | Backend chal raha hai? Phone aur laptop same Wi-Fi pe? Windows Firewall mein Java allow hai? |
| QR scan ke baad "Something went wrong" / connect nahi hota | `npx expo start --tunnel` try karo (network alag ho tab) |
| "Project is incompatible with this version of Expo Go" | Phone pe Expo Go update karo |
| Map khaali | Location permission allow karo; internet chal raha ho |

### Browser mein jaldi dekhna (sirf testing)
```powershell
npx expo start --web
```
Map browser mein nahi chalta (wo sirf phone ki native library hai), baqi sab screens chalti hain.
Is ke liye backend ko `FRONTEND_URL=http://localhost:8081` ke saath chalana padega (CORS).

## Folder structure
```
mobile/
├── app.json                 app ka naam, icon, permissions
└── src/
    ├── app/                 screens (Expo Router)
    │   ├── (auth)/          login, signup, verify-email, mfa, forgot/reset-password
    │   └── (app)/
    │       ├── (tabs)/      home, stations (Find Chargers), vehicles, profile, users (admin)
    │       ├── station/[id].js   details + Check & book
    │       ├── vehicle-form.js
    │       └── security.js       two-step verification
    ├── components/          ui.js (buttons, inputs, cards…), StationCard, FiltersSheet, StationMapView
    ├── context/AuthContext.js
    └── lib/                 api.js (axios + token), endpoints.js, validation.js, stations.js, theme.js
```
