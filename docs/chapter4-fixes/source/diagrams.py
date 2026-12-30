"""Use-case diagram + 17 sequence diagrams for Chapter 4 (PlantUML sources).
Run: python3 diagrams.py && java -jar plantuml.jar -tpng ../diagrams/*.puml
Every sequence diagram has the actor(s) plus exactly 3 participants:
React Native UI, Spring Boot API, PostgreSQL (never "System"/"App")."""
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'diagrams')
HEAD = """@startuml
skinparam shadowing false
skinparam defaultFontName Arial
skinparam sequenceMessageAlign left
skinparam ParticipantBackgroundColor #FFFFFF
skinparam ParticipantBorderColor #333333
autonumber
hide footbox
"""
P = 'participant "React Native UI" as UI\nparticipant "Spring Boot API" as API\ndatabase "PostgreSQL" as DB\n'

SEQ = {
'uc01-register-account': ('Visitor', """
Visitor -> UI: Open sign-up, choose role
Visitor -> UI: Enter name, email, mobile, password
UI -> API: POST /auth/register
API -> API: Validate input
alt Input invalid
  API --> UI: 400 field errors
  UI --> Visitor: Highlight wrong fields
else Email already used
  API -> DB: Find user by email
  DB --> API: Existing user
  API --> UI: 409 email exists
  UI --> Visitor: Show error, offer sign-in
else Valid
  API -> DB: Save user (BCrypt hash, inactive)
  API -> DB: Save 6-digit code (10 min)
  API --> UI: 201 created, code emailed
  Visitor -> UI: Enter 6-digit code
  UI -> API: POST /auth/verify-email
  API -> DB: Check code, activate account
  API --> UI: 200 verified
  UI --> Visitor: Account activated
end
"""),
'uc02-log-in': ('User', """
User -> UI: Enter email and password
UI -> API: POST /auth/login
API -> DB: Find user by email
DB --> API: User record
API -> API: Compare password with BCrypt hash
alt Wrong password
  API --> UI: 401 invalid credentials
  UI --> User: Show error
else Two-step verification on
  API -> DB: Save 6-digit code
  API --> UI: Code sent to email
  User -> UI: Enter code
  UI -> API: POST /auth/mfa
  API -> DB: Check code
  API --> UI: JWT token and role
else Two-step verification off
  API --> UI: JWT token and role
end
UI --> User: Open home screen for the role
"""),
'uc03-reset-password': ('User', """
User -> UI: Tap Forgot password, enter email
UI -> API: POST /auth/forgot-password
API -> DB: Find user by email
alt Email registered
  API -> DB: Save 6-digit reset code (10 min)
end
API --> UI: Neutral message
User -> UI: Enter code and new password
UI -> API: POST /auth/reset-password
API -> DB: Check code
alt Code wrong or expired
  API --> UI: 400 invalid code
  UI --> User: Ask for a new code
else Code valid
  API -> DB: Save new BCrypt hash, delete code
  API --> UI: 200 password changed
  UI --> User: Return to sign-in
end
"""),
'uc04-manage-vehicles': ('Driver', """
Driver -> UI: Open My vehicles, tap Add vehicle
Driver -> UI: Enter make, model, connector, battery
UI -> API: POST /vehicles
API -> API: Validate battery and connector
alt Invalid data
  API --> UI: 400 field errors
  UI --> Driver: Highlight wrong fields
else Valid
  API -> DB: Save vehicle
  DB --> API: Saved
  API --> UI: 201 vehicle with compatible plugs
  UI --> Driver: Show vehicle card
end
"""),
'uc05-search-stations': ('Driver', """
Driver -> UI: Open Find chargers
UI -> API: GET /stations?lat&lng&radius
API -> DB: Find stations in radius
DB --> API: Stations with chargers
API --> UI: Sorted list with live status
Driver -> UI: Apply filters (connector, price, open now)
UI -> API: GET /stations?filters
API -> DB: Query with filters
DB --> API: Matching stations
alt No station found
  API --> UI: Empty list
  UI --> Driver: Suggest wider radius
else Stations found
  API --> UI: Results
  Driver -> UI: Select a station
  UI -> API: GET /stations/{id}
  API -> DB: Load chargers, hours, reviews
  API --> UI: Station details
  UI --> Driver: Show details and prices
end
"""),
'uc06-check-compatibility': ('Driver', """
Driver -> UI: Select vehicle on station page
UI -> API: GET /compatibility?stationId&vehicleId
API -> DB: Load vehicle connectors
API -> DB: Load station chargers
alt Driver has no vehicle
  API --> UI: 404 no vehicle
  UI --> Driver: Ask to add a vehicle
else Vehicle found
  API -> API: Compare each charger connector
  API --> UI: Fit / no fit and effective power
  UI --> Driver: Mark chargers, warn on mismatch
end
"""),
'uc07-estimate-cost': ('Driver', """
Driver -> UI: Enter current and target battery
UI -> API: POST /cost/estimate
API -> DB: Load vehicle battery size
API -> DB: Load charger prices and peak hours
alt Target not above current
  API --> UI: 400 invalid levels
  UI --> Driver: Ask for valid values
else Valid
  API -> API: kWh needed, time, peak rate
  API --> UI: Cost per charger, cheaper start time
  UI --> Driver: Show cost comparison
end
"""),
'uc08-book-slot': ('Driver', """
Driver -> UI: Choose charger, day and start time
UI -> API: POST /bookings
API -> DB: Check slot, hours, maintenance
DB --> API: Slot status
alt Slot taken or charger closed
  API --> UI: 409 slot unavailable
  UI --> Driver: Show other free slots
else Slot free
  API -> API: Check compatibility and price
  API -> DB: Save booking (CONFIRMED)
  API -> DB: Save notification
  API --> UI: 201 booking reference
  UI --> Driver: Show confirmation
end
"""),
'uc09-join-queue': ('Driver', """
Driver -> UI: Tap Join virtual queue
UI -> API: POST /queue
API -> DB: Check existing entry
alt Already in a queue
  API --> UI: 409 already queued
  UI --> Driver: Show current position
else Not queued
  API -> DB: Save queue entry
  API --> UI: Position and wait time
  UI --> Driver: Show position card
end
loop Every refresh
  UI -> API: GET /queue/me
  API -> DB: Read position
  API --> UI: Updated position
end
API -> DB: Charger frees, offer slot to first driver
API --> UI: Your turn alert
UI --> Driver: Show offer to book
"""),
'uc10-list-charger': ('Host', """
Host -> UI: Open List a charger
Host -> UI: Enter address, chargers, prices, facilities
UI -> API: POST /host/listings
API -> API: Validate price limits and fields
alt Invalid data
  API --> UI: 400 field errors
  UI --> Host: Highlight wrong fields
else Valid
  API -> DB: Save station (pending verification)
  API --> UI: 201 listing saved
  Host -> UI: Set weekly hours and blocked days
  UI -> API: PUT /host/listings/{id}/calendar
  API -> DB: Save hours and blocked days
  API --> UI: Calendar saved
  UI --> Host: Show listing as pending review
end
"""),
'uc11-get-slot-recommendation': ('Driver', """
Driver -> UI: Enter battery, time window, priorities
UI -> API: POST /optimizer/recommend
API -> DB: Load demand forecasts for window
API -> DB: Load free slots and prices nearby
alt No free slot in window
  API --> UI: Empty result
  UI --> Driver: Suggest a wider window
else Slots found
  API -> API: Score each slot with weights
  API -> DB: Save recommendation and options
  API --> UI: Ranked options with scores
  UI --> Driver: Show best slots and comparison
end
"""),
'uc12-manage-stations': ('Operator', """
Operator -> UI: Open My stations
UI -> API: GET /owner/stations
API -> DB: Load operator stations
API --> UI: Station list with stats
Operator -> UI: Edit hours, status or chargers
UI -> API: PUT /owner/stations/{id}
API -> API: Validate prices and hours
alt Invalid
  API --> UI: 400 validation error
  UI --> Operator: Show error
else Valid
  API -> DB: Save station and chargers
  API --> UI: 200 updated
  UI --> Operator: Show updated station
end
"""),
'uc13-schedule-maintenance': ('Operator', """
Operator -> UI: Choose charger, type and time window
UI -> API: POST /maintenance
API -> DB: Find bookings in window
DB --> API: Affected bookings
alt Bookings affected
  API --> UI: Warning with count
  Operator -> UI: Confirm
  UI -> API: POST /maintenance?confirm=true
end
API -> DB: Save schedule, block charger slots
API -> DB: Save notifications for affected drivers
API --> UI: 201 scheduled
UI --> Operator: Show schedule
"""),
'uc14-post-in-forum': ('Driver', """
Driver -> UI: Open group, write post
UI -> API: POST /forum/posts
API -> API: Check length and blocked words
alt Post rejected
  API --> UI: 400 reason
  UI --> Driver: Show reason
else Post accepted
  API -> DB: Save post
  API --> UI: 201 post
  UI --> Driver: Show post in group
end
"""),
'uc15-approve-listing': ('Admin', """
Admin -> UI: Open Host verification
UI -> API: GET /admin/hosts?status=PENDING
API -> DB: Load pending hosts and listings
API --> UI: Pending list
Admin -> UI: Verify or reject with reason
UI -> API: POST /admin/hosts/{id}/decision
alt Verify
  API -> DB: Mark host verified, listings live
else Reject
  API -> DB: Save rejection reason
end
API -> DB: Save notification and audit log
API --> UI: 200 decision saved
UI --> Admin: Update list
"""),
'uc16-resolve-dispute': ('Admin', """
Admin -> UI: Open Disputes
UI -> API: GET /admin/disputes?status=OPEN
API -> DB: Load disputes with bookings
API --> UI: Dispute list
Admin -> UI: Choose refund or rejection, add note
UI -> API: POST /admin/disputes/{id}/resolve
API -> DB: Save resolution and refund amount
API -> DB: Save notifications and audit log
API --> UI: 200 resolved
UI --> Admin: Mark dispute resolved
"""),
'uc17-view-notifications': ('Driver', """
Driver -> UI: Open Notifications
UI -> API: GET /notifications
API -> DB: Load notifications for user
API --> UI: Notification list
UI --> Driver: Show list with unread markers
Driver -> UI: Tap Mark all as read
UI -> API: POST /notifications/read-all
API -> DB: Set is_read = true
API --> UI: 200 ok
UI --> Driver: Clear unread markers
"""),
}
ACTOR_LABEL = {'Operator': 'Station Operator'}

USECASE = """@startuml
left to right direction
skinparam shadowing false
skinparam defaultFontName Arial
skinparam usecaseBackgroundColor #F3F7F5
skinparam usecaseBorderColor #333333
skinparam nodesep 12
skinparam ranksep 90
actor Visitor
actor Driver
actor Host
actor "Station Operator" as Operator
actor Admin
rectangle "Intelligent EV Charging Network Platform" {
  usecase "Register Account" as U1
  usecase "Log In" as U2
  usecase "Reset Password" as U3
  usecase "Manage Vehicles" as U4
  usecase "Search Stations" as U5
  usecase "Book Slot" as U8
  usecase "Check Compatibility" as U6
  usecase "Estimate Cost" as U7
  usecase "Join Queue" as U9
  usecase "Get Slot Recommendation" as U11
  usecase "Post in Forum" as U14
  usecase "View Notifications" as U17
  usecase "List Charger" as U10
  usecase "Manage Stations" as U12
  usecase "Schedule Maintenance" as U13
  usecase "Approve Listing" as U15
  usecase "Resolve Dispute" as U16
}
Visitor -- U1
Driver -- U2
Driver -- U4
Driver -- U5
Driver -- U8
Driver -- U9
Driver -- U11
Driver -- U14
Driver -- U17
Driver -- U16
Host -- U2
Host -- U10
Host -- U17
Operator -- U2
Operator -- U12
Operator -- U13
Admin -- U2
Admin -- U15
Admin -- U16
U8 ..> U6 : <<include>>
U8 ..> U7 : <<include>>
U9 ..> U8 : <<extend>>
U3 ..> U2 : <<extend>>
U13 ..> U12 : <<extend>>
@enduml
"""

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, 'use-case-diagram.puml'), 'w').write(USECASE)
    for name, (actor, body) in SEQ.items():
        label = ACTOR_LABEL.get(actor, actor)
        act = 'actor "%s" as %s\n' % (label, actor) if label != actor else 'actor %s\n' % actor
        if name == 'uc16-resolve-dispute':
            act = 'actor Driver\n' + act
            body = 'Driver -> UI: Raise dispute on a booking\nUI -> API: POST /disputes\nAPI -> DB: Save dispute (OPEN)\n' + body
        open(os.path.join(OUT, name + '.puml'), 'w').write(HEAD + act + P + body + '@enduml\n')
    print(len(SEQ), 'sequence diagrams')
