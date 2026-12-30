# Demo video: Modules 4, 5 and 6 (6 minutes)

**Video:** `demo-modules-4-5-6.mp4` (5:59, 1920×1080, bina awaaz ke)

| Part | Module | Video mein waqt | Kaun bolega |
|---|---|---|---|
| 1 | Module 4: Cost Calculator | 0:00 – 1:51 | Member 1 |
| 2 | Module 5: Booking & Virtual Queue | 1:51 – 3:53 | Member 2 |
| 3 | Module 6: Charger Marketplace | 3:53 – 5:59 | Member 3 |

**Recording ka tareeqa:**
- Video chala kar har member apne hisse par bole. Phone ya laptop mic kaafi hai.
- Phir awaaz video ke saath jod lein: CapCut, Clipchamp ya OBS mein.
- Left side par jo caption likha hai, wahi feature screen par chal raha hota hai. Neeche har line ke saath us caption ka waqt likha hai.
- Agar koi member thoda tez ya aahista bole to koi masla nahi. Caption dekh kar agli line shuru karein.

---

## Part 1: Module 4, Cost Calculator (Member 1)

Waqt us module ki apni video ke hisaab se hai. Part 1 0:00 se shuru hota hai.

| Waqt | Kya bolna hai |
|---|---|
| 0:00 | "Assalam-o-Alaikum. I will present Module 4, the Cost Calculator." |
| 0:03 | "This is the station details screen. The driver sees every charger, its connector type, its power and its price per kWh." |
| 0:17 | "Below the chargers is the cost calculator. The driver knows the price before plugging in." |
| 0:24 | "First, the driver picks a vehicle. The calculator uses the battery size of the selected car." |
| 0:31 | "Next, the driver sets the current battery level and the target level with these buttons." |
| 0:43 | "The system shows the energy the car needs in kWh." |
| 0:49 | "The driver can choose when to start: now, in peak hours or after peak hours." |
| 0:56 | "In peak hours, the station charges more. At this station, prices go up by 25 percent." |
| 1:00 | "For every charger, the app shows the total cost and how long charging will take." |
| 1:07 | "The app also gives a tip. If the driver starts after peak hours, the driver saves money." |
| 1:16 | "With one tap, the cheaper time is applied and the prices update." |
| 1:23 | "The app marks the cheapest and the fastest charger. Each charger also shows its pricing model, such as per kWh, per minute or a fixed fee." |
| 1:29 | "A charger that does not fit the car is marked in red, so the driver does not pick it by mistake." |
| 1:35 | "The estimate includes charging losses and the slower charging above 80 percent, so the price is close to the real price." |
| 1:40 | "Finally, the driver picks a charger and goes straight to booking. My colleague will now show booking." |

## Part 2: Module 5, Booking & Virtual Queue (Member 2)

Waqt Module 5 ke shuru se gina gaya hai. Poori video mein yeh hissa 1:51 par shuru hota hai.

| Waqt | Kya bolna hai |
|---|---|
| 0:00 | "I will present Module 5, Booking and the Virtual Queue." |
| 0:03 | "On the booking screen, the slot length comes from the car and the battery levels." |
| 0:07 | "The driver picks a day." |
| 0:11 | "Only chargers that fit the car can be booked. A charger that does not fit is shown in red." |
| 0:16 | "The app shows only the free start times, and each time shows its price." |
| 0:24 | "Before confirming, the driver sees the estimated cost." |
| 0:32 | "The booking is confirmed, and the driver gets a booking reference number and an email." |
| 0:37 | "The screen shows when check-in opens. If the driver does not check in on time, the slot is released for others." |
| 0:42 | "The driver can reschedule a booking up to two times. Here the driver picks a new time." |
| 0:57 | "The new time is saved." |
| 1:00 | "Now, what happens when every charger that fits the car is busy? The driver joins the virtual queue." |
| 1:14 | "The driver sees the position in line, the estimated wait and the expected start time. The app sends an alert when a charger becomes free." |
| 1:19 | "The driver can leave the queue at any time." |
| 1:26 | "My bookings shows upcoming, live and past bookings, and booking alerts." |
| 1:32 | "This driver's charging time is over, so the app shows an overstay warning. The system checks every minute and alerts the driver." |
| 1:44 | "The driver finishes charging and unplugs the car." |
| 1:51 | "After charging, the driver rates the session. My colleague will now show the charger marketplace." |

## Part 3: Module 6, Charger Marketplace (Member 3)

Waqt Module 6 ke shuru se gina gaya hai. Poori video mein yeh hissa 3:53 par shuru hota hai.

| Waqt | Kya bolna hai |
|---|---|
| 0:00 | "I will present Module 6, the Charger Marketplace." |
| 0:03 | "Home owners and businesses can share their chargers here and earn money." |
| 0:08 | "First, the owner registers as a host. A host can be a home owner or a business partner, such as a café." |
| 0:22 | "The app checks the NTN number and the phone number. The phone and CNIC are stored in encrypted form." |
| 0:29 | "The status is now pending review. An admin must verify the host first." |
| 0:34 | "Now the host lists a charger with a name, an address, the location and the facilities." |
| 0:45 | "For each charger, the host sets the connector, the power and the price. The price can be per kWh, per minute or fixed." |
| 0:59 | "After publishing, the host sets the weekly opening hours." |
| 1:08 | "The host can also block a day, for example for a holiday or a repair." |
| 1:20 | "The listing waits for admin approval." |
| 1:23 | "Now the admin opens host verification." |
| 1:27 | "The admin checks the NTN, the phone number, the address and the listings." |
| 1:33 | "The admin verifies the host. The listing now goes live with a verified badge." |
| 1:36 | "Drivers can filter home and business chargers." |
| 1:40 | "The driver sees the verified business badge, the host card and the prices." |
| 1:49 | "Here is a home charger with ratings and reviews from drivers." |
| 2:01 | "The host can reply to reviews. That completes our demo. Thank you." |

---

## Video dobara banani ho to

`source/` folder mein recording aur editing ki scripts hain:
- `rec.cjs`: Playwright se app chala kar screen record karta hai.
- `compose.py`: clips, captions aur title cards jod kar final video banata hai.
- `reset5.sh`, `reset6.sh`: demo data ko wapas pehli halat mein le aate hain.

Scripts chalane se pehle backend, PostgreSQL aur Expo web (port 8081) chalne chahiye.
