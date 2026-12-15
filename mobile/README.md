# EV Charge Network — Mobile App (React Native + Expo)

Driver ki mobile app — light theme (white cards, green primary, red accent), M-Tag / One Network jaisi Pakistani apps ke style pe. **Backend wahi hai** (`../backend`, Spring Boot + PostgreSQL) — app usi ki REST APIs call karti hai.

| | |
|---|---|
| Framework | React Native 0.88 + **Expo SDK 58** (JavaScript) |
| Navigation | Expo Router (`src/app/` — har file ek screen) |
| Map | Leaflet + OpenStreetMap in react-native-webview (free, no API key — same map as the web app) |
| Location | expo-location (phone ka GPS) |
| Token storage | expo-secure-store (phone ka encrypted storage) |
| Google Sign-In | @react-native-google-signin/google-signin (APK build mein) |
| HTTP | Axios |

## Modules jo app mein hain
- **Module 1 — Authentication & Profile:** Signup (Driver / Station Owner), Signin, Email verification, Two-step verification (email code), Forgot / Reset password, Profile, Password change, Vehicle management (extra ports, max AC/DC kW), Input validation (web wale same rules — `src/lib/validation.js`)
- **Module 2 — Station Discovery:** Near me (GPS) / city + radius, category, text search, filters (connector, speed, price, availability, status, open now, rating, facilities), sort, **List view + Map view**, station details, Google Maps directions
- **Module 3 — Compatibility Engine:** "Charging for" vehicle, hide incompatible stations, compatibility badge + "Your car: X kW", har charger ka fit / not fit, **Check & book** (pre-booking warning: OK / WARNING / BLOCKED + recommended charger)

Google Sign-In mobile mein bhi hai, lekin **Expo Go mein nahi chalta** — uske liye app ka APK build chahiye (neeche "Google Sign-In" dekho). 3D background sirf web mein hai.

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
| QR scan ke baad connect nahi hota | `npx expo start --tunnel` try karo — **lekin tunnel sirf app ka code laata hai, backend nahi**: `mobile/.env` mein `EXPO_PUBLIC_API_URL=http://<laptop-IP>:8080/api` daalna zaroori hai (IP: `ipconfig` → Wi-Fi → IPv4), phir `npx expo start --tunnel --clear` |
| Phone ke browser mein `http://<laptop-IP>:8080/api/auth/me` nahi khulta | Windows Firewall port 8080 block kar raha hai, ya Wi-Fi "Public" network hai → Settings → Wi-Fi → **Private**; ya admin PowerShell: `New-NetFirewallRule -DisplayName "EV backend" -Direction Inbound -LocalPort 8080 -Protocol TCP -Action Allow` |
| "Project is incompatible with this version of Expo Go" | Phone pe Expo Go update karo |
| Map khaali | Internet chal raha ho (map tiles OpenStreetMap se aate hain) |
| APK mein map pe "Map is not available in this app build" | Map nayi native library (WebView) use karta hai — APK dobara banao: `eas build --profile development --platform android` |

### Browser mein jaldi dekhna (sirf testing)
```powershell
npx expo start --web
```
Map browser mein nahi chalta (wo sirf phone ki native library hai), baqi sab screens chalti hain.
Is ke liye backend ko `FRONTEND_URL=http://localhost:8081` ke saath chalana padega (CORS).

## Google Sign-In (APK build)

Google ka native sign-in SDK **Expo Go ke andar nahi hota**. Expo Go mein "Sign in with Google" dabane pe app bata deti hai
ke ye APK mein chalega. Isliye ek baar app ka apna **development build (APK)** banana hai — free, Android Studio ki zaroorat nahi.

App wahi **Web client ID** use karti hai jo web app aur backend (`GOOGLE_CLIENT_ID`) use karte hain
(`app.json` → `extra.googleWebClientId`). Is liye **backend mein kuch nahi badalna**.

**1. Expo account + EAS CLI** (ek dafa)
```powershell
npm install -g eas-cli
eas login            # expo.dev pe free account
cd D:\FypRepo\mobile
eas init             # project ko account se jodta hai (app.json mein projectId aa jayega)
```

**2. Android APK build** (Expo ke cloud pe banta hai, ~10–15 min)
```powershell
eas build --profile development --platform android
```
Pehli dafa "Generate a new Android Keystore?" → **Yes**. Aakhir mein APK ka link + QR aayega → phone pe download karke install karo.

**3. SHA-1 nikalo**
```powershell
eas credentials -p android
```
→ `development` profile chuno → **SHA1 Fingerprint** copy karo.

**4. Google Cloud Console mein Android client banao** (usi project mein jahan Web client hai)
APIs & Services → Credentials → **Create credentials → OAuth client ID** → Application type: **Android**
- Package name: `com.szabist.evcharge`
- SHA-1: step 3 wala
→ Create. (Is ka client ID kahin likhna nahi — Google package + SHA-1 se pehchaan leta hai.)
OAuth consent screen "Testing" mein ho to apna Gmail **Test users** mein add karo.

**5. Chalao**
```powershell
npx expo start --dev-client
```
Phone pe installed **EV Charge Network** app kholo → QR scan / laptop chunno → Login pe **Sign in with Google**.

| Error | Hal |
|---|---|
| "not set up for this app build (… SHA-1)" / `DEVELOPER_ERROR` | Android client ka package name ya SHA-1 galat hai, ya alag Google project mein bana hai |
| "Google token was not issued for this application" | Backend ka `GOOGLE_CLIENT_ID` aur `app.json` ka `googleWebClientId` same Web client ID hon |
| Button dabane pe "does not work inside Expo Go" | Expo Go ki jagah installed APK use karo |

Code mein naya kuch add kiya ho (JS) to APK dobara banane ki zaroorat nahi — `npx expo start --dev-client` naya code khud le aata hai.
Sirf nayi **native** library add ho to `eas build` dobara chalana padta hai.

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
    └── lib/                 api.js (axios + token), endpoints.js, validation.js, stations.js, theme.js, google.js
```
