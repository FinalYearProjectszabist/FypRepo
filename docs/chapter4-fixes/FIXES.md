# Document fixes, Chapters 1–4 (checked against the portal checklist)

Har fix ke saath likha hai ke woh **kis chapter, kis section aur kaunse paragraph** ka hai. **Problem** batata hai ke checklist ka kaunsa rule toot raha hai. **Replace with** wala text seedha portal mein paste kar dein.

- **Citation keys:** `[@sommerville]` jaise keys aap ke portal ke reference keys hain. Agar portal mein naam alag hai, to wahi key lagayein. Portal numbering khud karta hai.
- **Cited paragraph:** generic hona chahiye, present tense mein, kam se kam 60 words, aur citation aakhir mein.
- **Non-cited paragraph:** product ke baare mein ho ("the proposed system").

---

## 0. Front matter

### 0.1 Title page, 2nd page: department line
- **Problem:** "Department of Department of Computer Science"
- **Replace with:** `Department of Computer Science`

### 0.2 Project Overview, paragraph 2
- **Problem:** "website" likha hai, jabke project mobile app hai. Commas missing hain ("its" ki jagah "it's" chahiye).
- **Replace with:**
> The proposed system is a mobile app that brings all vehicle charging together in one place. The goal is to make finding and planning a charge easier. The driver looks for chargers nearby. The app then shows the connector type, the price and whether the charger is open before the driver leaves home. The app also estimates the charging cost, lets the driver book a time slot and offers a virtual queue when every charger is busy. Homeowners and businesses list their chargers for other drivers. The system studies past charging data to suggest times when stations are less busy.

### 0.3 Project Overview, paragraph 3
- **Problem:** "check if" se pehle comma missing hai, "list their chargers up" ghalat hai, aur "The platform" har sentence mein repeat ho raha hai.
- **Replace with:**
> The platform serves three types of users. Drivers look for chargers, check whether the connectors fit, compare prices and see which chargers are free. Drivers also see the cost of a charge, reserve a time slot and join a queue when a charger is in use. Homeowners and businesses list their chargers for other drivers and earn income from bookings. Station operators handle reservations, upkeep and earnings from one dashboard. Usage data lets the platform recommend less busy charging times. The search tool is free for drivers, and every service stays in one place. The platform also makes electric cars practical in areas with few public stations.

### 0.4 Acknowledgment, paragraphs 1, 2 and 4 (rule H1: "We", not "I/my")
- **Problem:** "my supervisor" aur "my skills" likha hai, aur grammar bohat kharab hai.
- **Paragraph 1, replace with:**
> We are thankful to our supervisor, Mr. Ayyaz Altaf, for his help throughout the development of the proposed system. Mr. Ayyaz gives us his time and answers our questions. He guides us whenever we face difficulty. His feedback and advice help us understand the requirements and carry out the work. His encouragement motivates us and improves every stage of the work.
- **Paragraph 2, replace with:**
> We are thankful to SZABIST University Islamabad Campus and the Department of Computer Science for the resources and opportunities they provide. The university gives us a good learning environment and the resources we need to improve our skills. The staff also guide us whenever we need help. Their support makes learning easier and helps us move forward.
- **Paragraph 3:** jaisa hai waisa hi rehne dein. Woh pehle hi theek ho chuka hai.
- **Paragraph 4, replace with:**
> We are thankful to our families and friends for motivating us throughout the work. Our families give us love and confidence in difficult times. Our friends listen to us and encourage us whenever we face difficulty. We are grateful for the time and sacrifices they give to support us on the long journey.
- **Internship wali line:** "We also thankful to internship organization…" ko hata dein. Agar internship ka is project se koi taalluq nahi hai, to yeh line ghalat lagti hai.

### 0.5 Revision History
- **Problem:** version 3.0 aur 3.1 ki date 24 Oct hai, jo version 2.9 (25 Oct) se pehle ki hai. Dates aage ki taraf honi chahiye.
- **Fix:** v3.0 ko `26 Oct 2026`, v3.1 ko `26 Oct 2026`, v3.2 ko `27 Oct 2026`, v3.3 ko `27 Oct 2026` aur v3.4 ko `28 Oct 2026` kar dein.

### 0.6 Contents
- **Problem:** Project Overview, Acknowledgment aur Revision History contents mein nahi hain.
- **Fix:** LaTeX mein har heading ke baad `\addcontentsline{toc}{chapter}{Project Overview}` aur isi tarah baqi do ke liye bhi line daalein, ya portal ka "show in contents" option on karein.

---

## Chapter 1: Introduction

### 1.2 Product Scope, paragraph 1 (cited)
- **Problem:** cited paragraph ek specific app (ChargePK) ke baare mein hai, jabke rule A1 kehta hai ke yeh generic hona chahiye. Reference [1][2] app websites hain, definition ka source nahi.
- **Replace with:**
> In software engineering, scope defines the features a system includes, the features it leaves out and the limits of the work. A clear scope gives every stakeholder the same picture of the final product before development starts. Scope also controls scope creep, where new features keep entering the work without a plan. A written scope supports cost and time estimates, guides design decisions and gives testers a fixed reference for checking the finished system [@sommerville] [@pressman].

### 1.3 Objectives, paragraph 1 (cited)
- **Problem:** cited paragraph ek specific app (Sarai) ke baare mein hai.
- **Replace with:**
> In software engineering, objectives are clear goals that a team sets before building a system. Good objectives are specific, measurable, achievable, relevant and time-bound. Measurable objectives tell the team when the work is complete. Objectives also guide the use of time and money, help the team track progress and give testers clear targets for checking the finished system. Without clear objectives, a team often builds features that nobody needs [@pmbok].

---

## Chapter 2: Background and Literature Review

### Chapter 2 introduction, paragraph 1 (cited)
- **Problem:** "These gaps show why the proposed system is needed" product-specific hai, "This chapter" mein "this" hai, aur commas missing hain.
- **Replace with:**
> A literature review studies existing work on a problem and identifies what is still missing. A literature review is more than a summary of earlier studies and systems. The review explains what each past work does well, where it falls short and which ideas it offers for new work. Most importantly, the review finds gaps. A gap is a need that current systems do not meet or meet poorly. Gaps give a clear reason for building a new system [@webster-watson] [@kitchenham].

### Chapter 2 introduction, paragraph 2
- **Problem:** "this problem" mein "this" hai, aur "reason, for it" mein ghalat comma hai.
- **Replace with:**
> Section 2.1 reviews the existing systems and highlights their strengths and weaknesses. Section 2.2 describes how the proposed system will be used in the future. Section 2.3 states the problem. Section 2.4 explains how the proposed system will solve the problem. Section 2.5 explains the chosen process model and the reason for choosing it.

### 2.1 Existing System, paragraph 1 (cited)
- **Problem:** "This check", "This section" aur "proposed system" sab ek cited paragraph mein hain.
- **Replace with:**
> A careful study of existing systems is an important step in building software. The study shows which features and tasks current systems already offer. The study also shows the rules and good practices that the industry follows. At the same time, the study finds the problems in current systems, such as missing parts or parts that do not work well. A team that learns from older systems avoids building the same thing again from zero and gains a strong reason for a new or better system [@sommerville].

### 2.1 Existing System, paragraph 2
- **Problem:** "four current systems" likha hai, jabke review mein **ten** apps hain (rule C).
- **Replace with:**
> The section reviews ten existing systems: PlugShare, ChargePK, Sarai, ChargePoint, Zapmap, the Tesla app, Electricx, ChargeMe EV, Electromaps and Google Maps. The systems are well known, widely used and show different approaches to EV charging. Four of the apps focus on Pakistan, and six serve drivers in other countries. Each review lists the main features and limitations of the app. A comparison table and a short gap analysis end the section.

### 2.1 App review paragraphs: sab ke liye ek rule
- **Problem:** har cited app paragraph ki aakhri line "The proposed system adds these missing parts [x]" product-specific hai (rule A1). Is ke ilawa grammar ki ghaltiyan hain.
- **Fix:** neeche har app ka corrected paragraph aur bullets hain. Gap wali baat Table 2.1 ke paragraph mein already maujood hai.

**PlugShare paragraph:**
> PlugShare is a web and mobile app that helps drivers find electric vehicle chargers. PlugShare works as a community map. Users add stations, upload photos and write check-in reviews. PlugShare covers many countries and many charger types. Drivers filter the map by plug type to find a suitable charger and read comments from other drivers about whether a charger works. PlugShare mainly targets EV owners who travel, and it also lists some home chargers that owners choose to share. The app does well at discovery and community feedback. However, PlugShare offers no booking, no virtual queue, no cost estimate and no tools for station owners [@plugshare].

PlugShare bullets:
- Features:
  - **Community map:** shows stations that other drivers add and check.
  - **Plug filter:** shows chargers that fit the vehicle.
  - **Reviews and photos:** show whether a charger works before the driver arrives.
- Limitations:
  - **No slot booking:** drivers cannot reserve a charger before arrival.
  - **No queue:** drivers cannot see how long they must wait.
  - **No cost estimate:** drivers cannot see the charging cost in advance.

**ChargePK paragraph:** sirf aakhri sentence hatayein, aur "focus cost calculation" ko "Pakistan focus, cost calculation" kar dein. Feature bullet theek karein: "Time and cost calculator: estimates how long charging takes and how much it costs."

**Sarai paragraph, last three sentences:**
- **Problem:** "It contain only work…" aur "It is like all apps…" grammar ke hisaab se ghalat hain.
- **Replace with:**
> The map shows nearby chargers at each location. Sarai covers Pakistan only. The app offers the basic search and payment features but no advanced planning features [@sarai].

Sarai limitation 3 ko yun likhein: "**No Booking Management:** the documented features do not describe charging reservations, a virtual queue, queue position or estimated waiting time."

**ChargePoint paragraph:**
- **Problem:** "anything, about", "using intelligence" aur aakhri line.
- **Replace with:**
> ChargePoint is a charging network with an app for electric vehicle drivers. The app links drivers to a large group of stations and shows on a map whether stations are available now. Drivers filter stations that match the car and choose between AC and DC charging. Drivers start charging from the app or with an RFID card. A virtual waitlist lets drivers join a line for a busy station. The app does well with its large network and easy payment. However, the description does not mention an upfront cost estimate or AI-based suggestions [@chargepoint].

Ek aur zaroori fix: **reference [8] galat hai.** Neeche "References" wala section dekhein.

**Zapmap paragraph:** "strong, in data" ko "strong in data" kar dein, "However it" ko "However, it" kar dein, aur aakhri line hata dein.

**Tesla app paragraph:**
- **Replace with:**
> The Tesla app supports the Tesla charging network and is built mainly for Tesla owners. The app helps drivers find Supercharger stations, start and stop charging and add payment details. The app shows the price of charging at each site. Some Superchargers are open to cars from other brands. The app is strong in charging control and simple use. However, the app works mainly on its own network, and the description does not mention slot booking, a virtual queue or AI-based recommendations [@tesla].

Tesla bullets:
- Features:
  - **Station finder:** finds Supercharger stations.
  - **In-app charging:** starts and stops charging from the app.
  - **Price display:** shows the charging price at each site.
- Limitations:
  - **Own network:** works mainly on Tesla stations.
  - **Limited for other brands:** other cars use only some sites.
  - **No booking or queue:** the description does not mention reserving a charger or waiting in line.

**Electricx paragraph:** "anything, about" ko "anything about" kar dein, aur aakhri line hata dein.

Electricx bullets:
- Features:
  - **Live map:** shows chargers, status, power and price.
  - **Car match:** highlights chargers that fit the car.
  - **Wallet payment:** charges in rupees with a live cost update.
- Limitations:
  - **No booking:** the description does not mention slot booking.
  - **No queue:** the description does not mention a waiting queue.
  - **No sharing:** the description does not mention renting private chargers. Purani line "Own network: works mainly on Tesla stations" **ghalat** hai, woh Tesla se copy ho gayi thi.

**ChargeMe EV paragraph:** "in time" ko "in real time" karein, "an user-friendly" ko "a user-friendly" karein, "options, for" ko "options for" karein, aur aakhri line hata dein.

ChargeMe EV bullets:
- Features:
  - **Live map:** shows station details and connector types.
  - **Filters:** find stations that match the car.
  - **Navigation:** links to navigation apps.
  - **City search:** searches by city or location.
- Limitations:
  - **No booking:** the listing does not mention slot booking.
  - **No queue:** the listing does not mention a waiting line.
  - **No cost estimate:** the listing does not include a cost estimate.

**Electromaps paragraph:** "share stations upload photos" ko "share stations, upload photos" karein, "However Electromaps" ko "However, Electromaps" karein, aur aakhri line hata dein.

Electromaps bullets:
- Features:
  - **Station search:** by location, destination or route.
  - **Filters:** by connector and power.
  - **Live status:** shows whether a station is free.
  - **In-app payment:** pays with the app or a key fob.
- Limitations:
  - **Few Pakistani stations:** Pakistan has very few stations listed. Purani line "Pakistan has a stations." adhoori thi.
  - **No booking:** the description does not mention slot booking.
  - **No queue or AI:** the description does not mention a waiting queue or AI suggestions.

**Google Maps paragraph:** "strong, in coverage" ko "strong in coverage" karein, "Google Maps is an app, not a charging tool" ko "Google Maps is a general map app, not a charging tool" karein, aur aakhri line hata dein.

Google Maps bullets:
- Features:
  - **Station search:** shows chargers in search results.
  - **Plug filter:** filters stations by plug type.
  - **Port status:** shows free ports and charging speed. Purane text mein "portsre" typo tha.
  - **Trip stops:** suggests charging stops based on battery level.
- Limitations:
  - **General app:** not built only for charging.
  - **No booking:** the description does not mention booking a charging spot.
  - **No queue:** the description does not mention a waiting line.

### Table 2.1 Comparison of existing systems
- **Problem:** table text se match nahi karti.
- **Fix:**
  - **PlugShare, Compatibility check:** ✗ → ✓ (text mein "plug filter" hai).
  - **PlugShare, Private chargers:** ✗ → ✓ (text kehta hai "lists some home chargers that owners choose to share").
  - **ChargePK, Private chargers:** ✓ → ✗ (text mein private charger sharing ka zikr nahi hai).
  - **Sarai, Owner tools:** ✗ → ✓ (text kehta hai "Station owners add their stations … through the admin panel").

### 2.3 Problem Statement / Limitations, paragraph 1
- **Problem:** "this wastes" aur "This is worse" mein "this" hai.
- **Fix:**
  - "They must wait, and this wastes their time." → "They must wait, and the wait wastes their time."
  - "This is worse in areas…" → "The problem is worse in areas…"

### 2.3 Problem Statement / Limitations, paragraph 2
- **Problem:** grammar ki ghaltiyan hain ("This data show", "The system not connect", "team build"). Yeh paragraph "a mobile app is left for future work" bhi kehta hai, jo Chapter 1 se takraata hai. Ek semester likha hai, jabke 12 sprints × 20 din hain.
- **Replace with:**
> The proposed system has some limits. The team has two semesters, so the team builds the main features first instead of every small feature. Real charging data is not available for the AI module. The team therefore uses synthetic data, which is sample data made on a computer that looks like real data. The sample data shows how the AI works, but its predictions may not match real life. The system does not connect to real charger machines, so charger status and the queue are managed inside the system. Free map services may also limit detailed route planning. To manage the limits, the team finishes key features first and checks progress after each sprint. The data design allows real charging data and real charger links to replace the sample data later.

### 2.4 Proposed Solution
- **Problem:** "website" likha hai. Grammar ki ghaltiyan hain ("The last section show", "go further", "A driver open", "is run"). "This section" mein "this" hai.
- **Replace with:**
> Section 2.3 shows the problems in EV charging, and the proposed solution answers each of them. The proposed system is a mobile app that helps people charge electric cars. The app brings three groups together. Drivers want to charge their cars. Station owners run charging stations. Private charger owners have a charger at home or at work and want to share it. Most current apps only show where a station is. The proposed system goes further with a plug match check, a cost estimate, slot booking, a virtual queue, AI suggestions and home charger sharing. A driver opens the app and searches for stations on a map. The driver then checks whether a charger fits the car, books a slot and sees the cost before charging. The AI predicts busy times and suggests a better time to charge. Station owners use the same app to manage chargers, update prices and keep repair records. An administrator runs the platform and handles complaints.

### 2.5 Software Process Model, paragraph 1 (cited)
- **Problem:** "Because of this" aur "This section names the model chosen for the proposed system" ek cited paragraph mein hain.
- **Replace with:**
> A software process model is a plan that shows how to build software from start to end. Like a house, software needs a plan before work starts, with design first and construction after. The model shows the steps, the work in each step and the order of the work. As a result, team work stays organised and causes less confusion. A good model helps the team plan better, use time and people well, communicate clearly and check progress easily. No single model fits every system, and the choice depends on size, difficulty and how often the requirements change [@pressman].

### 2.5 Software Process Model, paragraph 2
- **Replace with:**
> The team chooses Agile for the proposed system. Agile builds software in short cycles called sprints. Each sprint includes planning, building and testing. Sprint reviews keep the work on track. Agile suits a small team and requirements that may change.

### 2.5.1 Introduction (cited)
- **Problem:** cited paragraph team aur proposed system ke baare mein hai. "Figure 1.1" ghalat hai, sahi "Figure 2.1" hai. Commas missing hain.
- **Replace with:**
> Agile is a process model that builds software in small parts instead of all at once. Each small part is a sprint, and each sprint ends with a working piece of software. An Agile team collects feedback often, changes the plan when needed and works closely together. A typical sprint has five steps: planning, design, development, testing and review. Feedback from each review guides the next sprint, and the cycle repeats until all key features are ready. Software engineering literature recommends Agile when requirements are likely to change. Figure 2.1 shows how work moves between the steps [@zelkowitz].

Figure 2.1 ki image PDF mein page par nazar nahi aa rahi. Check kar lein ke image file upload hui hai.

### 2.5.2 Justification
- **Problem:** "This feedback" aur "such, as".
- **Replace with:**
> Agile suits the proposed system for several reasons. Users and the supervisor give feedback that may change the requirements, and Agile makes such changes easy. The small team splits work into tasks and sprints, so each member knows the job. Each sprint ends with working features, such as signup and login, and mistakes are fixed early. The project has a fixed length, and regular reviews show how much work is done and what is left. Agile therefore helps the team meet its objectives.

### 2.5.3 Steps
- **Problem:** sirf 4 sprints likhe hain, jabke Time Frame (Table 3.2) mein 12 hain. "This section" mein "this" hai, "-role login" aur "In this," bhi ghalat hain.
- **Replace the intro with:**
> The development of the proposed system will follow twelve sprints of twenty days each. Each sprint will begin with planning, when the team picks features from the backlog. Design and development will follow, and the team will integrate each feature. Testing will check every feature, and a sprint review will end each cycle with a working increment and feedback for the next sprint.
- **Phir sprint paragraphs ko is list se badal dein:**
  - **Sprint 1:** Authentication and Profile: sign-up, login with two-step verification, password reset and vehicle profiles.
  - **Sprint 2:** Station Discovery: map and list search with filters and station details.
  - **Sprint 3:** Compatibility Engine: connector matching and pre-booking warnings.
  - **Sprint 4:** Cost Calculator: required energy, pricing models and peak rates.
  - **Sprint 5:** Booking and Queue: slot booking, virtual queue, reminders and overstay alerts.
  - **Sprint 6:** Charger Marketplace: host registration, listings, availability calendar, verification badge and ratings.
  - **Sprint 7:** Slot Optimizer: demand prediction and weighted slot recommendations.
  - **Sprint 8:** Owner Management: station and charger management, analytics and revenue reports.
  - **Sprint 9:** Maintenance Management: schedules, automatic unavailability, history and health scores.
  - **Sprint 10:** Information Hub: forum groups, Q&A, news feed and company directory.
  - **Sprint 11:** Admin Panel: oversight, listing approval, disputes, moderation and reports.
  - **Sprint 12:** Notification Center: in-app alerts and notification settings.

---

## Chapter 3: Software Requirements Specification

**Poore chapter mein yeh replacements karein:**
- "website" → "mobile app" ya "system"
- "the finished website" → "the finished system"
- "React" → "React Native"

### Chapter 3 introduction, paragraph 1 (cited)
- **Problem:** cited paragraph product-specific hai, aur "React" likha hai.
- **Replace with (cited, generic):**
> A Software Requirements Specification (SRS) describes what a system does and how well the system performs. An SRS lists the functional requirements, the quality requirements and the constraints of a system in clear and testable statements. Developers use the SRS to build the system, testers use it to write test cases, and clients use it to confirm that the agreed features are present. Standards such as IEEE 830 and ISO/IEC/IEEE 29148 define the structure and qualities of a good SRS [@iso29148].
- **Phir yeh non-cited paragraph add karein:**
> The SRS of the proposed system serves EV drivers, charger hosts, station operators and admins. The SRS covers twelve modules, from account signup to alerts. The system shows only compatible chargers and an estimated price before each booking. The system protects user data with JWT, BCrypt and AES-256 encryption. The team builds the system with React Native, Spring Boot and PostgreSQL.

### 3.1 Introduction
- **Problem:** "The website will help…" likha hai.
- **Fix:** "The website will help people…" → "The mobile app will help people…"

### Document Scope
- **Fix:**
  - "is a website for drivers" → "is a mobile app for drivers"
  - "The website checks plug fit" → "The app checks plug fit"
  - "Charger status and the queue run inside the website." → "Charger status and the queue are managed inside the system."

### Audience (bullets)
- **Fix:** har jagah "website" ko "system" kar dein. Maslan "compares the finished website" → "compares the finished system", aur "The admins look after the whole website" → "The admins look after the whole system".

### 3.2 Functional Requirements, paragraph 1 (cited)
- **Problem:** "It describe" ghalat grammar hai, aur cited paragraph product-specific hai.
- **Replace with (cited, generic):**
> A functional requirement describes a task that a system must perform. Each functional requirement states what the system does in response to a user action or an event. Good functional requirements are clear, complete, consistent and testable. Each requirement carries a unique number, so developers and testers can trace it to the design and to the test cases. A numbered list of functional requirements therefore forms the base of design, development and testing [@nasa-srs].
- **Phir non-cited paragraph:** purana paragraph "The proposed system serves four kinds of users…" yahan rakhein, magar "It describe the jobs…" wali pehli line hata dein aur "website" ko "system" kar dein.

### Table 3.1 Functional Requirements: nayi table (rule F1, FR ≤ use cases)

| Requirement ID | Description |
|---|---|
| FR 1 | Visitor can register account |
| FR 2 | User can log in |
| FR 3 | User can reset password |
| FR 4 | Driver can manage vehicles |
| FR 5 | Driver can search stations |
| FR 6 | Driver can check compatibility |
| FR 7 | Driver can estimate cost |
| FR 8 | Driver can book slot |
| FR 9 | Driver can join queue |
| FR 10 | Host can list charger |
| FR 11 | Driver can get slot recommendation |
| FR 12 | Operator can manage stations |
| FR 13 | Operator can schedule maintenance |
| FR 14 | Driver can post in forum |
| FR 15 | Admin can approve listing |
| FR 16 | Admin can resolve dispute |
| FR 17 | User can view notifications |

### 3.3 Non-Functional Requirements, paragraph 1 (cited)
- **Problem:** "It describe" ghalat hai, aur paragraph product-specific hai.
- **Replace with (cited, generic):**
> A non-functional requirement describes how well a system performs its tasks rather than what the tasks are. Non-functional requirements add no new features. Instead, they set rules for performance, reliability, security, usability and other qualities. Clear, measurable non-functional requirements give testers fixed targets and help users trust the system. Quality models such as ISO/IEC 25010 group the requirements into characteristics that a team checks during testing [@iso25010].
- **Phir non-cited paragraph:**
> Quality matters a lot for the proposed system. A driver with a low battery needs a fast map and a quick search. The app shows correct charger status and correct prices. The app keeps passwords, phone numbers and CNIC numbers private. Many drivers use the app during travel, so every screen needs a simple layout. The section covers quality attributes, performance, safety and other needs.

### Software Quality Attributes (bullets)
- **Fix:**
  - **Security:** "Passwords are stored as BCrypt hashes, and phone and CNIC numbers are encrypted with AES-256." Payment details abhi system mein nahi hain, is liye unka zikr hata dein.
  - **Availability:** "So the website should…" → "The system should therefore…"
  - **Portability:** "The app should run on Android and iOS phones of different screen sizes."
  - Baqi bullets mein "website" ko "app" kar dein.

### Performance Requirements
- **Fix:**
  - "A driver with a low battery needs a quick website." → "…needs a quick app."
  - "The two-step code reaches the phone within thirty seconds." → "The two-step code reaches the email inbox within thirty seconds."
  - "Pages open in three seconds on normal mobile internet." → "Screens open in three seconds on normal mobile internet."
  - "website" → "system"

### Safety Requirements
- **Fix:**
  - "It protect every user of the website." → "The safety requirements protect every user of the system."
  - "payment details with AES-256" → "phone and CNIC numbers with AES-256"
  - "Each user sees only their own pages." → "Each user sees only their own data."

### Other Non-Functional Requirements
- **Fix:**
  - "The website works on Chrome, Edge, Firefox and Safari. The layout fits phones, tablets and large screens." → "The app works on Android and iOS. The layout fits small and large phone screens."
  - "website" → "app"

### 3.4 Requirements Gathering Techniques Used, paragraph 1 (cited)
- **Problem:** "It is the methods" ghalat hai, aur paragraph product-specific hai.
- **Replace with (cited, generic):**
> Requirements gathering techniques are the methods a team uses to learn what users really need. The team asks, listens and studies before writing each requirement. The right methods give clear and complete requirements, while poor methods give only half the picture and lead to unused features or missing ones. Common techniques include interviews, surveys, observation, workshops and document analysis. Each technique covers a gap that the others leave, so teams usually combine several of them [@iso29148].
- **Phir non-cited paragraph:**
> The proposed system serves four groups in Pakistan. Drivers reach chargers that do not fit or are busy. Charger owners have idle chargers and no place to share them. Station owners track prices and repairs by hand. The team uses three methods to reach the groups: interviews for rich detail from a few people, surveys for quick answers from many people, and document analysis of apps such as PlugShare, Sarai and ChargePK to find their gaps.

### 3.4.2 Surveys, paragraph 1 (cited)
- **Problem:** "There are short forms" mein clear subject nahi hai.
- **Fix:** "There are short forms with the same questions for many people." → "A survey is a short form with the same questions for many people."

### 3.5 Time Frame, paragraph 1 (cited)
- **Problem:** cited paragraph product-specific hai.
- **Replace with (cited, generic):**
> A time frame lists each task in order with a start date, a duration and a deadline. A clear schedule controls the scope and tracks progress. The schedule also reveals a late task before the delay grows. Good schedules break the work into small, measurable tasks, link dependent tasks and include time for review. Regular comparison of planned and actual progress helps a team correct its course early [@pmi-schedule].
- **Non-cited paragraph:** isse Table 3.2 wale paragraph ke saath mila dein:
> The proposed system follows Agile with twelve sprints of twenty days each. Each sprint builds one module. Phase 1 covers sprints 1 to 6, from signup to the charger marketplace. Phase 2 covers sprints 7 to 12, from the optimizer to the notification center. The supervisor reviews the modules after each phase.

---

## Chapter 4: Software Design Specification

### Chapter 4 introduction, paragraph 1 (cited)
- **Problem:** "is document" ghalat hai, aakhri line product-specific hai, aur [21][22] purane [6][15] ki duplicates hain.
- **Replace with:**
> A Software Design Specification is a document that specifies how a solution will be built. The specification defines the data that a system stores, the users of the system and the processes that meet the requirements. The specification offers three benefits. Design issues found before coding cost little to fix. Developers share a single source of truth. Each part of the design traces back to a requirement, so the final product stays fully traceable [@sommerville] [@pressman].

### 4.1 Entity-Relationship Diagram, paragraph 1 (cited)
- **Problem:** grammar bohat kharab hai ("team need", "it tell"). Paragraph product-specific hai, aur tables ki list asli design se match nahi karti.
- **Replace with (cited, generic):**
> An entity-relationship diagram (ERD) is a visual model of the data in a system. An ERD shows the entities that the system stores, the attributes of each entity and the relationships between entities. Each relationship also shows its cardinality, such as one-to-many. Designers build the ERD before creating the database, so missing data and wrong links are found early. The ERD then serves as the guide for creating database tables and keys [@chen].
- **Non-cited paragraph:**
> Figure 4.1 shows the complete ERD of the proposed system. The diagram covers 34 tables across the twelve modules, including users, vehicles, stations, chargers, bookings, queue entries, host profiles, reviews, demand forecasts, maintenance schedules, forum posts, disputes and notifications. Developers use the diagram as the guide for the PostgreSQL schema.
- **Figure:** purani chhoti, na parhi jaane wali image ki jagah `docs/chapter5/erd-complete.png` daalein.
- **Caption:** `Entity-Relationship Diagram of the proposed system`

### 4.2 Use-Case Diagram, paragraph 1 (cited)
- **Problem:** "is matters", "is identifies" ghalat hain, aur "EV charging platform" ka zikr hai.
- **Replace with:**
> A use case describes a single goal that an actor achieves through a system, such as booking a slot or approving a listing. Use case documentation matters for three reasons. It captures the functional scope from the point of view of the user. It brings out edge cases and exceptions early, before any code exists. It also gives testers a scenario for validating each requirement. A use-case diagram identifies every actor and the use cases that each actor triggers, and a full description follows for each use case [@cockburn].
- **Non-cited paragraph:**
> Figure 4.2 shows the seventeen use cases of the proposed system and the five actors: Visitor, Driver, Host, Station Operator and Admin. Each use case in the diagram has one description in the following subsections and one sequence diagram in Section 4.3.
- **Figure 4.2:** naya diagram `docs/chapter4-fixes/diagrams/use-case-diagram.png` use karein. Is mein exactly 17 use cases hain, aur naam wahi hain jo descriptions mein hain.

### 4.2.x Use-case descriptions (17 descriptions; rules F2 aur G1)
Purani 11 descriptions ki jagah yeh 17 daalein. Har description ka naam, use-case diagram, FR table aur sequence caption mein **bilkul ek jaisa** hona chahiye.

**UC01: Register Account**
- **Actors:** Visitor
- **Type:** Primary
- **Brief Description:** A visitor creates an account by entering a name, email address, mobile number, password and role. The system validates the details, stores the password as a BCrypt hash and emails a 6-digit code. The account becomes active after the visitor enters the code.
- **Basic Flow:**
  1. The visitor opens the sign-up screen and selects a role.
  2. The visitor enters a name, email, mobile number and password.
  3. The system validates each field.
  4. The system saves the account and stores the password as a BCrypt hash.
  5. The system emails a 6-digit verification code.
  6. The visitor enters the code, and the system activates the account.
- **Alternative Flow:**
  1. The visitor signs up with a Google account and skips the password step.
- **Pre-condition:**
  1. The email address is not linked to an existing account.
- **Post-condition:**
  1. The system saves an active user record, and the user can log in.
- **Exceptional Scenarios:**
  1. The email already exists, so the system shows an error and offers the sign-in screen.
  2. The input is invalid, so the system highlights each wrong field.
  3. The code expires after ten minutes, so the system offers to send a new code.

**UC02: Log In**
- **Actors:** Driver, Host, Station Operator, Admin
- **Type:** Primary
- **Brief Description:** A registered user logs in with an email and password. When two-step verification is on, the system emails a 6-digit code and asks for it. The system then issues a JWT token and opens the home screen for the role of the user.
- **Basic Flow:**
  1. The user opens the login screen and enters an email and password.
  2. The system checks the password against the stored BCrypt hash.
  3. The system emails a 6-digit code when two-step verification is on.
  4. The user enters the code.
  5. The system issues a JWT token.
  6. The system opens the home screen for the role of the user.
- **Alternative Flow:**
  1. The user logs in with Google and skips the password step.
- **Pre-condition:**
  1. The user holds an active, verified account.
- **Post-condition:**
  1. The user holds a valid JWT token and sees the screens of the role.
- **Exceptional Scenarios:**
  1. The password is wrong, so the system shows an error.
  2. The code is wrong or expired, so the system asks the user to try again.
  3. The account is disabled, so the system refuses the login.

**UC03: Reset Password**
- **Actors:** Driver, Host, Station Operator, Admin
- **Type:** Secondary
- **Brief Description:** A user who forgets the password requests a 6-digit reset code by email, enters the code and sets a new password. The system stores the new password as a BCrypt hash.
- **Basic Flow:**
  1. The user taps Forgot password on the login screen.
  2. The user enters the registered email address.
  3. The system emails a 6-digit reset code.
  4. The user enters the code and a new password.
  5. The system stores the new password as a BCrypt hash.
  6. The system confirms the change and returns the user to the login screen.
- **Alternative Flow:**
  1. The user asks for a new code because the first code expired.
- **Pre-condition:**
  1. The email address belongs to a registered account.
- **Post-condition:**
  1. The account holds the new password, and the old code stops working.
- **Exceptional Scenarios:**
  1. The email is not registered, so the system shows a neutral message and sends nothing.
  2. The new password is too weak, so the system asks for a stronger one.

**UC04: Manage Vehicles**
- **Actors:** Driver
- **Type:** Primary
- **Brief Description:** A driver adds, edits or removes vehicles with the make, model, main connector, extra adapters, battery size and charging limits. The system uses the saved vehicle for compatibility, cost and booking.
- **Basic Flow:**
  1. The driver opens My vehicles and taps Add vehicle.
  2. The driver picks a quick-fill model or enters the details.
  3. The driver selects the main connector and any adapters.
  4. The driver enters the battery size and the current charge.
  5. The system validates and saves the vehicle.
  6. The system shows the vehicle with its compatible connector types.
- **Alternative Flow:**
  1. The driver edits or removes a saved vehicle.
- **Pre-condition:**
  1. The driver is logged in.
- **Post-condition:**
  1. The vehicle is saved and available for search, cost and booking.
- **Exceptional Scenarios:**
  1. A required field is empty or out of range, so the system highlights the field.
  2. The vehicle has active bookings, so the system refuses the removal.

**UC05: Search Stations**
- **Actors:** Driver
- **Type:** Primary
- **Brief Description:** A driver finds charging stations by location, distance, category, connector, price and availability. The system shows live charger status and can hide stations that do not fit the vehicle.
- **Basic Flow:**
  1. The driver opens Find chargers.
  2. The system shows nearby stations in a list or on a map.
  3. The driver applies filters for distance, connector, price or availability.
  4. The system returns the matching stations.
  5. The driver selects a station.
  6. The system shows the station details, chargers, hours and prices.
- **Alternative Flow:**
  1. The driver searches by city or station name instead of the current location.
- **Pre-condition:**
  1. The driver is logged in.
- **Post-condition:**
  1. The driver sees the details of the selected station.
- **Exceptional Scenarios:**
  1. No station matches the filters, so the system suggests a wider radius.
  2. Location access is denied, so the system asks the driver to pick a city.

**UC06: Check Compatibility**
- **Actors:** Driver
- **Type:** Secondary
- **Brief Description:** The system compares the connectors that a vehicle accepts with the connector of each charger. Each charger is marked as fitting or not fitting, and the driver receives a warning before booking a charger that does not fit.
- **Basic Flow:**
  1. The driver selects a vehicle on the station screen.
  2. The system reads the connectors of the vehicle.
  3. The system reads the connector of each charger.
  4. The system compares the values and works out the effective power.
  5. The system marks each charger as fitting or not fitting.
  6. The system warns the driver before booking a charger that does not fit.
- **Alternative Flow:**
  1. The vehicle supports more than one connector, so a match on any connector makes the charger fit.
- **Pre-condition:**
  1. The driver has saved a vehicle with at least one connector type.
- **Post-condition:**
  1. Each charger shown to the driver carries a clear compatibility status.
- **Exceptional Scenarios:**
  1. The driver has no vehicle, so the system asks the driver to add one.

**UC07: Estimate Cost**
- **Actors:** Driver
- **Type:** Secondary
- **Brief Description:** The system estimates the charging cost from the current and target battery levels, the battery size of the vehicle and the pricing rule of each charger, including peak rates.
- **Basic Flow:**
  1. The driver enters the current and target battery levels.
  2. The system reads the battery size of the vehicle.
  3. The system calculates the required kWh, including charging losses.
  4. The system reads the price and peak hours of each charger.
  5. The system calculates the time and cost for each charger.
  6. The system shows the comparison and a cheaper start time.
- **Alternative Flow:**
  1. The charger charges per minute or a fixed fee, so the system uses the time or the fixed amount.
- **Pre-condition:**
  1. The driver has selected a station and a vehicle.
- **Post-condition:**
  1. The estimate is visible before booking.
- **Exceptional Scenarios:**
  1. The target level is not above the current level, so the system asks for valid values.

**UC08: Book Slot**
- **Actors:** Driver
- **Type:** Primary
- **Brief Description:** A driver reserves a time slot on a compatible charger. The system checks the opening hours, maintenance and other bookings, shows the estimated price and saves the booking, so no other driver takes the same slot.
- **Basic Flow:**
  1. The driver selects a compatible charger.
  2. The driver chooses a day and a start time.
  3. The system checks that the slot is free and the charger is open.
  4. The system shows the estimated cost.
  5. The driver confirms the booking.
  6. The system saves the booking and sends a confirmation.
- **Alternative Flow:**
  1. The driver cancels or reschedules a confirmed booking, and the system frees the old slot.
- **Pre-condition:**
  1. The driver is logged in and owns a vehicle that fits the charger.
- **Post-condition:**
  1. The booking is saved, and the time slot is reserved for the driver.
- **Exceptional Scenarios:**
  1. Another driver books the slot first, so the system offers nearby free slots.
  2. The charger is under maintenance at the chosen time, so the system refuses the booking and explains the reason.

**UC09: Join Queue**
- **Actors:** Driver
- **Type:** Secondary
- **Brief Description:** When every fitting charger at a station is busy, a driver joins a virtual queue. The system shows the position and the expected wait and alerts the driver when a fitting charger becomes free.
- **Basic Flow:**
  1. The driver sees that every fitting charger is busy.
  2. The driver taps Join virtual queue.
  3. The system saves a queue entry with a position.
  4. The system shows the position and the expected wait.
  5. The system refreshes the position as drivers leave.
  6. The system alerts the driver when a fitting charger becomes free.
- **Alternative Flow:**
  1. The driver leaves the queue, and every driver behind moves up one place.
- **Pre-condition:**
  1. The driver is logged in, and every fitting charger at the station is busy.
- **Post-condition:**
  1. The queue entry closes when the driver books the offered slot or leaves.
- **Exceptional Scenarios:**
  1. The driver is already in a queue, so the system shows the current position.
  2. The driver ignores the offer, so the system passes the slot to the next driver.

**UC10: List Charger**
- **Actors:** Host
- **Type:** Primary
- **Brief Description:** A host lists a home or business charger with its address, connectors, power, price, facilities and weekly hours. The listing stays hidden until an admin verifies the host.
- **Basic Flow:**
  1. The host opens List a charger.
  2. The host enters the listing name, address and facilities.
  3. The host adds each charger with its connector, power and price.
  4. The host submits the listing.
  5. The host sets the weekly hours and blocked days.
  6. The system saves the listing as pending review.
- **Alternative Flow:**
  1. The host edits or pauses an existing listing.
- **Pre-condition:**
  1. The host has completed host registration.
- **Post-condition:**
  1. The listing is saved and waits for admin approval.
- **Exceptional Scenarios:**
  1. The price is outside the allowed range, so the system highlights the field.
  2. A required field is empty, so the system asks the host to complete the form.

**UC11: Get Slot Recommendation**
- **Actors:** Driver
- **Type:** Primary
- **Brief Description:** A driver enters a battery level, a time window and priorities such as price, wait and distance. The system uses predicted demand and a weighted score to rank the best free slots nearby.
- **Basic Flow:**
  1. The driver opens Smart slot finder.
  2. The driver enters the battery levels and the time window.
  3. The driver sets the weight of each priority.
  4. The system reads the demand forecast and the free slots nearby.
  5. The system scores and ranks each option.
  6. The system shows the best options and a comparison.
- **Alternative Flow:**
  1. The driver books the top option directly from the result.
- **Pre-condition:**
  1. The driver is logged in and has a saved vehicle.
- **Post-condition:**
  1. The recommendation and its options are saved.
- **Exceptional Scenarios:**
  1. No free slot exists in the window, so the system suggests a wider window.

**UC12: Manage Stations**
- **Actors:** Station Operator
- **Type:** Primary
- **Brief Description:** An operator manages several stations from one dashboard. The operator edits details, chargers, prices, operating hours and status and views performance analytics and revenue reports.
- **Basic Flow:**
  1. The operator opens My stations.
  2. The system shows each station with its revenue and occupancy.
  3. The operator selects a station.
  4. The operator edits details, chargers, prices, hours or status.
  5. The system validates and saves the changes.
  6. The operator views the analytics or exports a revenue report.
- **Alternative Flow:**
  1. The operator adds a new station.
- **Pre-condition:**
  1. The operator is logged in with the station owner role.
- **Post-condition:**
  1. The station shows the updated details to drivers.
- **Exceptional Scenarios:**
  1. A price or hour value is invalid, so the system shows an error.
  2. A charger with future bookings is removed, so the system refuses and lists the bookings.

**UC13: Schedule Maintenance**
- **Actors:** Station Operator
- **Type:** Secondary
- **Brief Description:** An operator schedules maintenance for a charger. The system marks the charger unavailable during the window, warns about affected bookings and records the work in the maintenance history.
- **Basic Flow:**
  1. The operator selects a charger.
  2. The operator enters the type, time window, repeat and technician.
  3. The system checks for bookings in the window.
  4. The operator confirms the schedule.
  5. The system blocks the charger during the window.
  6. The system notifies affected drivers.
- **Alternative Flow:**
  1. The operator records completed work, and the system updates the health score.
- **Pre-condition:**
  1. The operator owns the charger.
- **Post-condition:**
  1. The schedule is saved, and drivers cannot book the charger during the window.
- **Exceptional Scenarios:**
  1. The end time is before the start time, so the system shows an error.

**UC14: Post in Forum**
- **Actors:** Driver
- **Type:** Secondary
- **Brief Description:** A driver writes a discussion post or a question in a forum group. Other users reply, and users can report a post for moderation.
- **Basic Flow:**
  1. The driver opens a forum group.
  2. The driver writes a title, body and tags.
  3. The driver chooses discussion or question.
  4. The system checks the length and blocked words.
  5. The system saves the post.
  6. The system shows the post in the group.
- **Alternative Flow:**
  1. The driver replies to an existing post.
- **Pre-condition:**
  1. The driver is logged in and has joined the group.
- **Post-condition:**
  1. The post is visible to group members.
- **Exceptional Scenarios:**
  1. The post contains blocked words, so the system rejects it and explains the reason.

**UC15: Approve Listing**
- **Actors:** Admin
- **Type:** Primary
- **Brief Description:** An admin checks the identity details of a host and the listings of the host. The admin verifies or rejects the host, and verified listings go live with a badge.
- **Basic Flow:**
  1. The admin opens Host verification.
  2. The system shows pending hosts and their listings.
  3. The admin reviews the identity and listing details.
  4. The admin verifies or rejects the host with a reason.
  5. The system saves the decision and an audit log entry.
  6. The system notifies the host.
- **Alternative Flow:**
  1. The admin rejects the host, and the host corrects the details and submits again.
- **Pre-condition:**
  1. The admin is logged in with the admin role.
- **Post-condition:**
  1. Verified listings are visible to drivers with a badge.
- **Exceptional Scenarios:**
  1. A user without the admin role opens the screen, so the system denies access.

**UC16: Resolve Dispute**
- **Actors:** Driver, Admin
- **Type:** Primary
- **Brief Description:** A driver raises a dispute about a booking. An admin reviews the booking facts and decides on a refund, a rejection or a warning to the host.
- **Basic Flow:**
  1. The driver raises a dispute on a booking.
  2. The system saves the dispute as open.
  3. The admin opens the dispute and reviews the booking facts.
  4. The admin chooses a resolution and adds a note.
  5. The system saves the resolution and an audit log entry.
  6. The system notifies the driver and the host.
- **Alternative Flow:**
  1. The admin asks the driver for more evidence before deciding.
- **Pre-condition:**
  1. The booking exists and belongs to the driver.
- **Post-condition:**
  1. The dispute is closed with a recorded resolution.
- **Exceptional Scenarios:**
  1. The refund is larger than the booking amount, so the system refuses it.

**UC17: View Notifications**
- **Actors:** Driver
- **Type:** Secondary
- **Brief Description:** A user sees in-app alerts for booking confirmations, charging complete, overstay, maintenance changes and new stations, and marks them as read.
- **Basic Flow:**
  1. The user opens Notifications.
  2. The system loads the notifications of the user.
  3. The system shows unread items first.
  4. The user opens a notification.
  5. The system opens the related screen.
  6. The user marks all notifications as read.
- **Alternative Flow:**
  1. The user turns alert types on or off in notification settings.
- **Pre-condition:**
  1. The user is logged in.
- **Post-condition:**
  1. The read status of each notification is saved.
- **Exceptional Scenarios:**
  1. The related booking no longer exists, so the system shows a message.

### 4.3 Sequence Diagrams, paragraph 1 (cited)
- **Problem:** "It show", "Developers is be able" ghalat hain, aur "platform" ka zikr hai.
- **Replace with:**
> A sequence diagram shows how messages pass between actors and components during a particular scenario. The diagram orders the messages from top to bottom, so readers see which component sends each request and which component answers. Designers use sequence diagrams to decide the required messages and responses before implementation. Developers then follow the diagrams to build each interaction in the correct order, and testers use them to check each step [@omg-uml].
- **Non-cited paragraph:**
> Each use case of the proposed system has one sequence diagram. Every diagram shows the actor, the React Native UI, the Spring Boot API and the PostgreSQL database.

### Sequence diagrams (rules G2 aur I)
- **Fix:** purane 11 diagrams aur un ke lambe captions hata dein. `docs/chapter4-fixes/diagrams/` folder se yeh 17 diagrams daalein.
- Har diagram mein actor(s) ke ilawa sirf 3 participants hain, aur kahin bhi "System" ya "App" nahi likha.
- Har figure se pehle ek chhota lead-in sentence likhein, aur caption **bilkul isi form** mein rakhein:

| Figure | Image file | Caption |
|---|---|---|
| 4.3 | uc01-register-account.png | Sequence Diagram for Register Account |
| 4.4 | uc02-log-in.png | Sequence Diagram for Log In |
| 4.5 | uc03-reset-password.png | Sequence Diagram for Reset Password |
| 4.6 | uc04-manage-vehicles.png | Sequence Diagram for Manage Vehicles |
| 4.7 | uc05-search-stations.png | Sequence Diagram for Search Stations |
| 4.8 | uc06-check-compatibility.png | Sequence Diagram for Check Compatibility |
| 4.9 | uc07-estimate-cost.png | Sequence Diagram for Estimate Cost |
| 4.10 | uc08-book-slot.png | Sequence Diagram for Book Slot |
| 4.11 | uc09-join-queue.png | Sequence Diagram for Join Queue |
| 4.12 | uc10-list-charger.png | Sequence Diagram for List Charger |
| 4.13 | uc11-get-slot-recommendation.png | Sequence Diagram for Get Slot Recommendation |
| 4.14 | uc12-manage-stations.png | Sequence Diagram for Manage Stations |
| 4.15 | uc13-schedule-maintenance.png | Sequence Diagram for Schedule Maintenance |
| 4.16 | uc14-post-in-forum.png | Sequence Diagram for Post in Forum |
| 4.17 | uc15-approve-listing.png | Sequence Diagram for Approve Listing |
| 4.18 | uc16-resolve-dispute.png | Sequence Diagram for Resolve Dispute |
| 4.19 | uc17-view-notifications.png | Sequence Diagram for View Notifications |

**Lead-in sentence ka example:** "Figure 4.10 shows how a booking request moves from the driver to the database and how a taken slot is refused." Har lead-in "Figure 4.x shows how …" se shuru karein, aur "diagram lets the reader…" wala lamba andaaz na rakhein.

---

## References

| Ref | Problem | Fix |
|---|---|---|
| [8] | Text mein ChargePoint ka reference hai, magar list mein Sarai likha hai, jo [1] ki duplicate hai. | `ChargePoint, "ChargePoint – EV Charging Stations." [Online]. Available: https://www.chargepoint.com [Accessed: 22 Oct 2026].` |
| [11] | URL missing hai ("Available: Electricx Technology"). | Woh URL daalein jo aap ne asal mein khola tha. |
| [5] | Title mein "system static" likha hai. | Sahi title: "Guidelines for performing systematic literature reviews in software engineering" |
| [20] | Aakhir mein extra text "the Basic of Best Practices" laga hai. | Extra text hata dein. |
| [21], [22] | [6] Sommerville aur [15] Pressman ki duplicates hain. | Chapter 4 intro mein wahi purani keys `[@sommerville] [@pressman]` cite karein, aur [21] aur [22] list se hata dein. |
| [24] | Shuru mein faltu "[1]" hai, `*…*` stars hain, aur URL mein space hai. | `A. Cockburn, "Writing Effective Use Cases." [Online]. Available: https://courses.cs.duke.edu/compsci308/spring26/readings/cockburn_use_cases.pdf [Accessed: 24 Oct 2026].` |
| [1], [2] | Chapter 1.2 mein scope ki generic definition ke liye cite hue thay. | Ab 1.2 mein Sommerville aur Pressman cite hain. Sarai aur ChargePK sirf 2.1 ki app reviews mein cite karein. |

**Citation order (rule E):** portal numbering pehli dafa cite hone ke order mein karta hai. Upar ki tabdeeliyon ke baad numbers khud badal jayenge. Bas har key reference list mein maujood ho.

---

## Chapter 6 ke liye yaad rakhein (rule F4 aur G3)
Unit test tables bhi **17** honi chahiye, har use case ke liye ek. Captions bilkul isi tarah hon:

`Unit test cases for Register Account`, `Unit test cases for Log In`, … `Unit test cases for View Notifications`

## Final count check

| Item | Count |
|---|---|
| Functional requirements (Table 3.1) | 17 |
| Use cases in diagram (Figure 4.2) | 17 |
| Use-case descriptions (4.2.1–4.2.17) | 17 |
| Sequence diagrams (Figures 4.3–4.19) | 17 |
| Unit test tables (Chapter 6) | 17 |

Rule F1 (FR ≤ use cases) aur rule F2–F4 (baqi sab barabar), dono poore hote hain ✅
