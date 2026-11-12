# Cashplit --- Project Reference & Frontend Development Guide

> **Purpose:** This document is the shared source of truth for the next
> development phase. Use it as context in ChatGPT and VS Code Copilot
> Chat before making architectural or implementation changes.
>
> **Project status:** Backend development is in progress; settlement
> functionality for the current scope has been implemented and tested.
> The next major phase is React frontend development and API
> integration.

------------------------------------------------------------------------

## 1. Project at a glance

**Cashplit** (Cash + Split) is a MERN-based expense-splitting
application. It helps people calculate shared bills, manage group
expenses, collaborate on trip expenses, understand balances, and record
repayments.

The product has three experiences:

  -----------------------------------------------------------------------
  Experience        Who uses it?      Main purpose      Account required?
  ----------------- ----------------- ----------------- -----------------
  **BillSplit**     Anyone            Quickly calculate No
                                      how a bill should 
                                      be divided        

  **GroupSplit**    One registered    Record expenses   Creator only
                    creator managing  and balances for  
                    a group           named             
                                      participants      

  **TripSplit**     Registered trip   Collaboratively   Yes, for every
                    members           record trip       member
                                      expenses          
  -----------------------------------------------------------------------

The central product decision is to share expense, participant, balance,
and settlement concepts where possible without confusing the different
participation and permission rules.

### Product principles

-   Keep expense splitting quick and understandable.
-   Do not require registration for a simple bill calculation.
-   Do not require GroupSplit participants to create accounts.
-   Require authenticated accounts for TripSplit participation.
-   Show clear expense history, balances, and settlement status.
-   Keep business rules and authorization on the backend.
-   Avoid premature complexity: no payment gateway, automatic UPI
    transfers, chat system, or microservices in the initial release.

------------------------------------------------------------------------

## 2. What we are building next

The next phase is **frontend development**, beginning with integration
against the backend APIs that already exist.

We are not starting another backend layer and should not duplicate
backend business logic in React. The frontend should present data,
collect user input, call APIs, and communicate loading, success, empty,
and error states.

### Recommended implementation strategy: vertical slices

Build one complete feature at a time:

1.  Understand the feature and its expected behaviour.
2.  Inspect the relevant existing API route, controller, service, and
    response shape.
3.  Build the React interface for that feature.
4.  Connect it to the existing API.
5.  Test success, validation failure, authorization failure, and edge
    cases.
6.  Add backend work only if integration exposes a genuine gap.

This gives fast feedback and helps a learner understand how the browser,
API, business logic, and database fit together.

### First frontend milestone: TripSplit settlements

The settlement backend is reported as complete for the current scope.
The following behaviours have already been tested:

-   Creating a settlement.
-   Rejecting invalid settlement data.
-   Pending settlements do not affect actual balances.
-   Completed settlements update balances.
-   Reverting a completed settlement to pending reverses its balance
    effect.
-   Pending settlements reserve amounts in settlement suggestions.
-   Settlement history returns all records.
-   A non-member receives `403 Forbidden`.

**Frontend work for this milestone:**

-   Display settlement history.
-   Display suggested settlements.
-   Provide a form to record a settlement.
-   Allow the appropriate user to confirm or reject a pending
    settlement, according to the existing API's permissions and status
    rules.
-   Show pending/completed status clearly.
-   Refresh or update balances and history after a successful mutation.
-   Handle loading, empty, validation, network, and permission states.

Do not assume endpoint URLs, HTTP methods, request fields, response
fields, or who is allowed to confirm/reject. Inspect the actual route
and controller implementation before wiring the UI.

### Suggested delivery sequence

  -----------------------------------------------------------------------
  Milestone                           Deliverable
  ----------------------------------- -----------------------------------
  0\. Frontend reconnaissance         Confirm frontend tooling, backend
                                      routes, API contracts, session
                                      behaviour, and CORS setup

  1\. App foundation                  React app, routing, shared layout,
                                      API client, environment
                                      configuration

  2\. Authentication shell            Login/signup integration and
                                      protected routes, if auth APIs are
                                      ready

  3\. Settlement experience           History, suggestions,
                                      record/confirm actions

  4\. Trip overview                   Trips list and trip details

  5\. Trip expenses                   Expense history and add-expense
                                      flow

  6\. Balances                        Member balances and suggested
                                      repayments

  7\. Trip administration             Create trip, invite/join, and
                                      member management, depending on
                                      backend readiness

  8\. GroupSplit                      Creator dashboard, participants,
                                      expenses, balances

  9\. BillSplit                       Guest-facing calculator

  10\. Release readiness              Responsive UI, accessibility,
                                      end-to-end tests, deployment
  -----------------------------------------------------------------------

This is a practical frontend sequence, not a claim that every backend
area is already complete. Verify each API before planning its screen.

------------------------------------------------------------------------

## 3. Existing backend structure

The following structure is visible in the supplied VS Code screenshot.
It is the observed structure, not a guess about hidden file contents.

``` text
cashphit/
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── passport.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── balance.controller.js
│   │   ├── expense.controller.js
│   │   ├── group.controller.js
│   │   └── settlement.controller.js
│   ├── middlewares/
│   │   └── isAuthenticated.js
│   ├── models/
│   │   ├── Expense.js
│   │   ├── Group.js
│   │   ├── Settlement.js
│   │   └── User.js
│   ├── node_modules/
│   ├── routes/
│   │   └── (contents not visible in screenshot)
│   ├── services/
│   │   ├── balance.service.js
│   │   ├── settlement.service.js
│   │   └── split.service.js
│   ├── .env
│   ├── app.js
│   ├── package-lock.json
│   ├── package.json
│   └── server.js
└── .gitignore
```

The screenshot's workspace label reads `cashphit`, while the product
documentation calls the product **Cashplit**. Confirm the actual
repository/folder name and standardize it if desired; this document uses
Cashplit as the product name.

### What the structure tells us

  -----------------------------------------------------------------------------------
  File/folder                        Likely responsibility    Confidence
  ---------------------------------- ------------------------ -----------------------
  `config/db.js`                     MongoDB connection       Strong inference from
                                     configuration            filename

  `config/passport.js`               Passport authentication  Strong inference from
                                     strategy/configuration   filename and project
                                                              plan

  `controllers/*.controller.js`      HTTP request handling    Architectural inference
                                     and response             
                                     construction             

  `middlewares/isAuthenticated.js`   Authentication gate for  Strong inference from
                                     protected routes         filename

  `models/*.js`                      Mongoose schemas/models  Supported by
                                     for users, groups,       source-of-truth design
                                     expenses, settlements    

  `services/balance.service.js`      Reusable balance         Strong inference from
                                     calculation logic        filename

  `services/settlement.service.js`   Settlement business      Strong inference from
                                     rules                    filename

  `services/split.service.js`        Expense split            Strong inference from
                                     calculation logic        filename

  `routes/`                          Express route            Inference
                                     declarations; exact      
                                     files/endpoints not      
                                     visible                  

  `app.js`                           Express app and          Conventional inference
                                     middleware/route         
                                     registration             

  `server.js`                        Server startup and       Conventional inference
                                     likely database          
                                     bootstrapping            

  `.env`                             Local environment        Conventional inference;
                                     variables/secrets        never commit secrets
  -----------------------------------------------------------------------------------

The screenshot confirms that the backend is separated into
configuration, controllers, middleware, models, routes, and services. It
does **not** prove the contents of those files or the exact API
contract.

### Backend architecture in plain language

A typical request flows through these layers:

``` text
React frontend
    |
    | HTTP request
    v
Express route
    |
    v
Authentication / validation middleware
    |
    v
Controller
    |
    v
Service (business rules, when applicable)
    |
    v
Mongoose model
    |
    v
MongoDB
```

-   **Route:** decides which handler receives a URL and HTTP method.
-   **Middleware:** performs cross-cutting checks such as
    authentication.
-   **Controller:** translates HTTP input into an application operation
    and sends an HTTP response.
-   **Service:** contains reusable business rules that should not be
    tied to Express request/response objects.
-   **Model:** describes and interacts with persisted data.

Keep these responsibilities distinct. A controller should not become a
giant home for all business logic.

------------------------------------------------------------------------

## 4. Product behaviour and domain rules

### 4.1 BillSplit

-   Public, guest-friendly calculator.
-   User enters a total and participants or participant count.
-   Supports equal and, where implemented, custom/unequal allocation.
-   Shows each person's share.
-   Initial scope does not require database persistence or
    authentication.

### 4.2 GroupSplit

-   One registered user creates and manages the record.
-   Other participants are named participant records, not Cashplit
    accounts.
-   The creator adds/edits/removes participants and records expenses.
-   The creator specifies who paid and who shares each expense.
-   The creator views history and balances.
-   GroupSplit data belongs to the creator's account.

### 4.3 TripSplit

-   A registered user creates a trip and becomes its admin.
-   Other registered users join through an invitation/join flow.
-   Each member can record an expense on their own behalf.
-   Members can view shared expenses and balances.
-   Admin manages trip settings and membership.
-   Only authenticated trip members can access trip information.
-   A user must not impersonate another member.
-   Expense and settlement participants must belong to the referenced
    trip.
-   Invitation credentials should be secure, non-guessable tokens;
    predictable database IDs must not act as invitation credentials.

### GroupSplit vs TripSplit

  -----------------------------------------------------------------------
  Behaviour               GroupSplit              TripSplit
  ----------------------- ----------------------- -----------------------
  Other participants need No                      Yes
  accounts                                        

  Participant identity    Name and participant ID Participant linked to a
                                                  User

  Who adds expenses       Creator                 Authorised members

  Who manages membership  Creator                 Trip admin

  Who views records       Creator                 Authenticated trip
                                                  members
  -----------------------------------------------------------------------

**Important:** The two modes should share underlying group, participant,
expense, balance, and settlement concepts. Do not create separate
duplicated expense engines without a strong reason.

------------------------------------------------------------------------

## 5. Core money and balance concepts

### Expense and settlement are different

An **expense** records the original purchase and how its cost is shared.

A **settlement** records a repayment between participants. It does not
rewrite or delete the original expense.

Example:

-   A pays ₹1,000 for an expense shared equally by A, B, C, and D.
-   Each person's share is ₹250.
-   B later repays A ₹250.
-   The expense remains ₹1,000; the repayment is a separate settlement
    record.

### Money representation

The project source of truth specifies storing money as integer paise,
not floating-point rupees.

``` js
const amountRupees = 250.50;
const amountPaise = 25050;
```

Why? Binary floating-point cannot represent every decimal fraction
exactly. Integer paise avoids many rounding errors in financial
calculations.

When displaying an amount, convert paise to rupees at the presentation
boundary:

``` js
function formatPaise(amountPaise) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amountPaise / 100);
}
```

Keep calculations and API payloads in paise if that is what the backend
contract uses. Confirm the actual API fields before implementing.

### Balance rules

The documented balance approach is derived rather than manually copied
into every User document:

1.  Calculate what each participant paid.
2.  Calculate each participant's total share.
3.  Derive each participant's net balance.
4.  Account for completed settlements.
5.  Present who owes whom.

Pending settlements do not change actual balances. The tested behaviour
also says pending settlements reserve amounts in suggestions. Keep
**actual balance** and **suggested/available settlement amount**
conceptually separate in the UI.

A completed-to-pending transition reverses the completed settlement's
balance effect. The UI should reflect the returned status and refreshed
balance rather than assuming that a status change is cosmetic.

------------------------------------------------------------------------

## 6. Frontend architecture proposal

The source of truth specifies a separate React frontend communicating
with the backend through REST APIs. The exact frontend libraries and
current frontend folder are not visible in the supplied screenshot, so
treat the structure below as a proposed starting point, not an existing
implementation.

A beginner-friendly structure could be:

``` text
cashplit/
├── backend/
└── frontend/
    ├── public/
    ├── src/
    │   ├── app/
    │   │   ├── App.jsx
    │   │   └── router.jsx
    │   ├── assets/
    │   ├── components/
    │   │   ├── common/
    │   │   ├── layout/
    │   │   └── feedback/
    │   ├── features/
    │   │   ├── auth/
    │   │   ├── trips/
    │   │   ├── expenses/
    │   │   ├── balances/
    │   │   └── settlements/
    │   ├── pages/
    │   ├── services/
    │   │   ├── api.js
    │   │   ├── auth.api.js
    │   │   ├── trips.api.js
    │   │   └── settlements.api.js
    │   ├── hooks/
    │   ├── utils/
    │   └── styles/
    ├── .env
    ├── package.json
    └── ...
```

### Why organise by feature?

A feature folder keeps related UI and behaviour close together. For
example, settlement history, settlement forms, and settlement API
functions belong to the settlement feature. Shared buttons, navigation,
and layout belong in common component folders.

Do not create folders just to make the project look enterprise-sized.
Add structure when it helps locate and understand code.

### Suggested React concepts to learn as you build

  -----------------------------------------------------------------------
  Concept                             Where it becomes useful
  ----------------------------------- -----------------------------------
  Components and props                Reusable cards, rows, forms,
                                      navigation

  State and event handlers            Forms, filters, modal visibility

  `useEffect` or a data-fetching      Loading API data and synchronising
  library                             UI

  React Router                        Public pages, trip pages, protected
                                      pages

  Context or another shared-state     Current user/session information
  approach                            when needed

  Form validation                     Expense and settlement forms

  Custom hooks                        Reusing data-fetching or UI
                                      behaviour

  Error boundaries                    Handling unexpected rendering
                                      errors
  -----------------------------------------------------------------------

Do not add a state-management library, query library, or UI framework
simply because it is popular. First understand the application's actual
needs and the dependencies already installed.

------------------------------------------------------------------------

## 7. Frontend-to-backend integration rules

### 7.1 Inspect before connecting

For each feature, inspect the relevant backend files:

-   Route file: exact URL, HTTP method, middleware.
-   Controller: request parameters, body fields, response shape, status
    codes.
-   Service: business rules and status transitions.
-   Model: persisted field names and constraints.
-   Middleware: authentication and membership checks.

Create a small API contract note before writing the frontend call.

Example contract template (illustrative only; not a real endpoint):

``` text
Feature: Settlement history
Method: GET
Path: [confirm from backend route]
Authentication: [confirm]
Request parameters: [confirm]
Success response: [copy actual response shape]
Error responses: [confirm status and message]
```

Never invent endpoint names or response properties based only on a
filename.

### 7.2 Centralise HTTP configuration

Use one API client/configuration point rather than repeating the backend
base URL and session settings throughout components.

Illustrative Axios setup, if Axios is already installed or deliberately
selected:

``` js
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
});

export default api;
```

If the project uses a different build tool, environment variable syntax
may differ. Confirm whether the frontend uses Vite, Create React App, or
another setup before copying this snippet.

`withCredentials: true` is relevant when the backend uses cookie-based
sessions across frontend/backend origins. It must match the backend's
CORS and cookie configuration. Do not assume it is correct without
inspecting the server setup.

### 7.3 Keep secrets out of frontend variables

Frontend environment variables are bundled into browser-accessible code.
Never put database credentials, session secrets, private API keys, or
other secrets in frontend environment variables.

A public API base URL is generally fine.

### 7.4 Handle all UI states

Every data-driven screen should consider:

-   Loading: data is being requested.
-   Success: data is available.
-   Empty: request succeeded but there are no records.
-   Validation error: submitted data is invalid.
-   Unauthenticated: user needs to log in.
-   Forbidden: user is authenticated but lacks permission.
-   Network/server error: request failed.

Do not show a blank screen when an API request fails.

### 7.5 Do not move business rules into the browser

The frontend may provide convenient validation and previews, but the
backend remains authoritative for:

-   Authentication and authorisation.
-   Trip membership.
-   Who can create or confirm settlements.
-   Valid participant references.
-   Positive amounts and amount constraints.
-   Balance and settlement calculations.

A hidden or disabled button is not security. A user can call an API
without using the UI.

------------------------------------------------------------------------

## 8. First feature implementation plan: settlements

### Screen contents

A TripSplit settlement area should eventually communicate:

1.  **Current balances:** who owes and who is owed.
2.  **Suggested settlements:** proposed repayments from the backend.
3.  **Settlement history:** recorded repayments and their statuses.
4.  **Record settlement:** a form to record a repayment.
5.  **Pending actions:** confirm/reject controls only where the backend
    permits them.

### Suggested component breakdown

``` text
SettlementPage
├── BalanceSummary
├── SuggestedSettlements
│   └── SuggestedSettlementItem
├── SettlementHistory
│   └── SettlementHistoryItem
└── RecordSettlementForm
```

These are proposed component names, not existing code.

### Suggested UI behaviour

-   Fetch history and suggestions when the relevant trip screen loads.
-   Display currency using the backend's paise values.
-   Make pending and completed states visually distinct and textually
    clear.
-   Disable duplicate submission while a request is in progress.
-   Show backend validation messages in a useful way.
-   After a successful create/confirm/reject action, refresh the
    affected history, suggestions, and balances (or update cached state
    consistently).
-   Do not optimistically claim a settlement is completed before the
    server confirms success.
-   Respect the backend's exact role and permission rules.

### Settlement test checklist for frontend integration

-   [ ] History renders when records exist.
-   [ ] Empty history has a useful empty state.
-   [ ] Suggested settlements render correctly.
-   [ ] Pending settlements are not presented as completed payments.
-   [ ] Record form sends the exact expected payload.
-   [ ] Invalid input displays a useful error.
-   [ ] Successful creation appears in history.
-   [ ] Confirmation updates the displayed status after server success.
-   [ ] Reversal to pending is reflected correctly.
-   [ ] Balances update according to the backend response.
-   [ ] A non-member sees an appropriate forbidden state for `403`.
-   [ ] Network/server failures do not crash the page.

------------------------------------------------------------------------

## 9. Authentication and security considerations

The product source of truth specifies Passport.js, local signup/login,
bcrypt password hashing, and persistent sessions using `express-session`
with `connect-mongo`. Google OAuth is a later enhancement.

The screenshot shows `passport.js` and `isAuthenticated.js`, but does
not establish the exact current authentication implementation.

Before frontend auth integration, verify:

-   How login and signup endpoints work.
-   Whether the backend returns user data or only a status/message.
-   Whether sessions use cookies.
-   Whether the current-user endpoint exists.
-   Whether logout destroys the server session.
-   CORS origin and credential configuration.
-   Cookie `sameSite`, `secure`, and domain settings for local
    development and production.
-   How protected frontend routes discover the current user.

Do not store a session secret or password in React. Do not treat
frontend route protection as a replacement for backend authentication.

------------------------------------------------------------------------

## 10. Development workflow with ChatGPT and VS Code Copilot

Use this document as shared context, but keep the actual source code as
the authority for implementation details.

### Before asking Copilot to implement a feature

Give it a focused task and ask it to inspect the existing code first.

Example prompt:

``` text
Read the project's README.md first.

We are implementing the TripSplit settlement history UI.
Before changing code:
1. Inspect the existing backend settlement routes, controller, service, and model.
2. Identify the exact endpoint, HTTP method, authentication requirements,
   response shape, and possible error status codes.
3. Inspect the existing frontend structure and dependencies.
4. Report a concise implementation plan.

Do not invent endpoints or backend response fields.
Do not modify backend code unless you identify a concrete integration blocker.
Wait for my approval before making changes.
```

After reviewing the plan, ask Copilot to implement one small part at a
time.

### Useful working habits

-   Make a Git commit after a working milestone.
-   Keep `.env` files out of Git.
-   Test APIs independently before debugging React.
-   Use the browser Network tab to inspect requests and responses.
-   Read error messages instead of immediately changing random code.
-   Ask Copilot to explain unfamiliar code and trade-offs.
-   Review generated code before accepting it.
-   Avoid asking an AI tool to rewrite many files at once.
-   Keep this README updated when a meaningful product or architecture
    decision changes.

### A good prompt for a learner

``` text
Help me implement this feature step by step.

For each step:
1. Explain what we are going to build.
2. Identify the files we need to create or edit.
3. Show the code for one logical part.
4. Briefly explain the code.
5. Explain deeper concepts where they matter.
6. Give me a small task or question to check my understanding.
7. Do not move to the next major step until I understand this one.

Prefer simple, maintainable code over unnecessary abstractions.
```

------------------------------------------------------------------------

## 11. Interview preparation: questions you should be able to answer

These are likely discussion areas for a project review or junior
full-stack interview. They are preparation questions, not claims that
every feature is already implemented.

### A. Product and architecture

**1. What problem does Cashplit solve?**

It helps people calculate and manage shared expenses, see who owes whom,
and record repayments.

**2. Why are there three experiences?**

BillSplit supports quick guest calculations; GroupSplit supports one
account holder managing a group; TripSplit supports collaboration
between registered users.

**3. Why use one Group model for GroupSplit and TripSplit?**

They share group, participant, expense, and balance concepts. A type
field and application rules distinguish participation modes, reducing
duplicated data models and business logic.

**4. Why separate frontend and backend?**

The frontend handles presentation and user interaction. The backend owns
persistence, business rules, and security. REST APIs provide a boundary
between them.

**5. Explain the request lifecycle.**

A request reaches an Express route, passes through applicable
middleware, reaches a controller, may invoke a service, interacts with a
model/database, and returns an HTTP response.

### B. React and frontend integration

**6. What is a React component?**

A reusable unit of UI that receives inputs (props), can manage state,
and returns elements for React to render.

**7. What is the difference between props and state?**

Props are inputs supplied by a parent; state is data managed by a
component or a state-management mechanism and can change over time.

**8. Why separate API calls from UI components?**

It keeps networking and endpoint details reusable and makes components
easier to read, test, and maintain.

**9. What are loading, empty, and error states?**

They represent different outcomes of a data request. A screen should
communicate each clearly instead of rendering nothing or assuming data
always exists.

**10. What is a protected route?**

A frontend navigation guard that prevents an unauthenticated user from
viewing a protected page in the UI. The backend must still enforce
access independently.

**11. How would you debug a failed API request?**

Inspect the browser Network tab: URL, method, request headers/body,
cookies, status code, and response body. Then inspect backend logs and
trace the route/controller/service.

### C. Backend, database, and security

**12. Why use MongoDB and Mongoose?**

MongoDB stores document data; Mongoose provides schemas, validation,
model methods, and a structured way to interact with MongoDB.

**13. What is middleware in Express?**

A function in the request-response pipeline that can inspect or modify
the request/response, perform checks, pass control onward, or end the
response.

**14. What is the difference between a controller and a service?**

A controller handles HTTP concerns. A service contains reusable
application/business logic that should not depend on Express request and
response objects.

**15. Why is backend authorisation necessary if the frontend hides
buttons?**

Clients can be modified or API requests can be sent directly. Only the
backend can reliably enforce permissions.

**16. Why should a TripSplit member be checked on every protected trip
operation?**

Being logged in does not imply membership in every trip. The backend
must verify access to the specific trip and operation.

**17. Why use invitation tokens instead of exposing a database ID?**

A database ID is an identifier, not a secure credential. A high-entropy,
non-guessable token reduces the risk of unauthorised joining through
guessed identifiers.

### D. Expense and settlement domain

**18. Why store money as paise instead of floating-point rupees?**

Integer paise avoids common binary floating-point precision problems and
makes exact reconciliation easier.

**19. Why are expenses and settlements separate records?**

An expense records the original cost allocation. A settlement records a
later repayment. Keeping them separate preserves the original financial
history.

**20. What does a positive or negative net balance mean?**

The exact display convention should be defined by the application.
Conceptually, a net balance compares what a participant paid with what
they were responsible for, then accounts for completed repayments.

**21. Why don't pending settlements affect actual balances?**

They have not been completed, so they should not be treated as money
already repaid. They can still reserve amounts in suggestions to avoid
proposing duplicate repayments.

**22. What happens when a completed settlement becomes pending again?**

Its effect on actual balances must be reversed. The UI should reflect
the server's resulting state.

**23. Why validate that participant shares add up to the expense
total?**

It prevents money from being created or lost through inconsistent split
data.

**24. What is a settlement suggestion algorithm?**

It derives repayments from net balances, commonly matching participants
who owe money with participants who should receive money. A greedy
approach can reduce the number of suggested transfers, though the exact
algorithm should be explained from the implementation.

### E. Testing and engineering judgement

**25. What does HTTP 403 mean?**

The server understood the request but refuses to authorise it. It
differs from `401 Unauthorized`, which generally indicates missing or
invalid authentication.

**26. Why test both valid and invalid settlement data?**

Happy-path tests show expected behaviour; negative tests verify that
invalid input is rejected and data integrity is preserved.

**27. Why test a non-member's access?**

It verifies an important authorisation boundary, not merely whether the
endpoint works for a valid user.

**28. How would you test the settlement frontend?**

Test rendering, empty/loading/error states, form validation, API
success, API failure, status transitions, balance refresh, and forbidden
access.

**Interview rule:** Be honest about what you implemented, what you
tested, and what remains planned. A clear explanation of a real design
decision is stronger than claiming a feature you cannot demonstrate.

------------------------------------------------------------------------

## 12. Known facts, inferences, and items to verify

This distinction is important because the README is shared with AI
coding tools. It should not accidentally turn assumptions into
requirements.

### Confirmed by the project source of truth

-   Cashplit is a MERN-based expense-splitting application.
-   The product has BillSplit, GroupSplit, and TripSplit experiences.
-   React is the planned frontend.
-   Frontend and backend are separate and communicate through REST APIs.
-   Passport.js and persistent sessions are the planned initial
    authentication approach.
-   Core models are User, Group, Expense, and Settlement.
-   Money is represented in integer paise.
-   Backend security and validation are authoritative.
-   Payment gateway and automatic UPI transfers are out of initial
    scope.

### Confirmed by the supplied backend screenshot

-   The visible backend has config, controllers, middleware, models,
    routes, and services directories.
-   Visible controller files cover auth, balance, expense, group, and
    settlement.
-   Visible model files are Expense, Group, Settlement, and User.
-   Visible services are balance, settlement, and split services.
-   Visible config files are `db.js` and `passport.js`.
-   `isAuthenticated.js`, `app.js`, and `server.js` are present.
-   Route folder contents and file contents are not visible.

### Reported as tested in the previous development phase

-   Settlement creation and invalid-data rejection.
-   Pending/completed balance behaviour.
-   Completed-to-pending reversal.
-   Pending reservation in suggestions.
-   Settlement history retrieval.
-   Non-member access returns 403.

These are reported test results from the development conversation; this
README does not independently rerun those tests.

### Must be inspected before frontend implementation

-   Exact route filenames and endpoint paths.
-   HTTP methods and request/response JSON shapes.
-   Authentication/session implementation and current-user endpoint.
-   CORS and cookie configuration.
-   Existing frontend folder, framework version, and dependencies.
-   Whether TripSplit create/join/invite APIs are complete.
-   Whether expense CRUD and balance APIs are complete.
-   Exact settlement confirmation/rejection permissions and endpoint
    behaviour.
-   Existing error response format and validation conventions.

------------------------------------------------------------------------

## 13. Definition of a successful first release

The intended first release should allow:

-   Guests to use BillSplit without registering.
-   A registered creator to manage GroupSplit participants and expenses.
-   The creator to see accurate GroupSplit expense history and balances.
-   A registered user to create a TripSplit and invite other registered
    users.
-   Trip members to join, record their own expenses, and view shared
    expenses and balances.
-   Participants to record settlements and review settlement history.
-   Users to see GroupSplit records they created and trips they belong
    to from their dashboard.
-   The backend to enforce all access and permission rules.

### Explicitly out of scope for the initial release

-   Actual UPI/payment gateway integration.
-   Automatic bank transfers.
-   Chat or messaging.
-   Complex financial analytics.
-   Unnecessary microservices or duplicated expense engines.

------------------------------------------------------------------------

## 14. Working agreement for future AI-assisted development

When ChatGPT or Copilot uses this README:

1.  Treat confirmed project facts as requirements.
2.  Treat proposed frontend structure and component names as suggestions
    until adopted.
3.  Inspect actual source files before asserting API contracts.
4.  Do not invent routes, fields, dependencies, or completed features.
5.  Prefer small, reviewable changes.
6.  Explain code at a learner-friendly pace.
7.  Keep business logic and authorisation on the backend.
8.  Ask before making broad architectural changes.
9.  Update this README when implementation materially changes the
    documented design.
10. If source code conflicts with this README, identify the conflict and
    ask whether the code or documentation represents the intended
    current behaviour.

------------------------------------------------------------------------

## 15. Immediate next actions

-   [ ] Inspect `backend/routes/` and record the exact settlement,
    balance, and group endpoints.
-   [ ] Inspect the settlement and balance controllers/services to
    document actual request and response shapes.
-   [ ] Inspect `backend/app.js`, `server.js`, and Passport/session
    configuration for CORS and cookie behaviour.
-   [ ] Inspect the repository root to confirm whether a frontend
    already exists.
-   [ ] Confirm frontend tooling and installed dependencies before
    choosing Vite, routing, Axios, or other libraries.
-   [ ] Create the frontend foundation only after the reconnaissance
    above.
-   [ ] Implement settlement history as the first connected React
    feature.

**The immediate goal is not to build every screen. It is to complete one
trustworthy vertical slice: backend settlement data → API → React UI →
tested user interaction.**
