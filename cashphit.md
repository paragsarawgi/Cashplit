# CASHPLIT

## Product Source of Truth

**Project type:** MERN-based expense-splitting application\
**Status:** Development\
**Document purpose:** The single reference for Cashplit's product
behaviour, core features, data model direction, and technical decisions.

------------------------------------------------------------------------

## 1. Product overview

Cashplit (Cash + Split) is an expense-splitting application that helps
people calculate, record, and settle shared expenses.

The product supports three experiences:

1.  **BillSplit** --- quickly divide a bill without creating an account.
2.  **GroupSplit** --- one registered user manages a shared-expense
    record for a group of people. Other participants do not need
    Cashplit accounts.
3.  **TripSplit** --- registered users join a trip and collaboratively
    record their own expenses.

The central product idea is flexibility: users can either make a quick
calculation, manage expenses on behalf of everyone, or collaborate with
friends who each have an account.

## 2. Product principles

-   Make expense splitting quick and straightforward.
-   Do not force registration for simple calculations or creator-managed
    groups.
-   Keep the experience understandable for users who are not comfortable
    with finance apps.
-   Show clear expense histories and balances.
-   Reuse the same underlying expense and balance logic wherever
    possible.
-   Keep the first release focused. Do not add payment gateways,
    unnecessary financial features, or premature complexity.

------------------------------------------------------------------------

## 3. Landing page and public access

The public landing page is available at the root route.

### Navigation

The navigation bar should provide access to: - BillSplit - GroupSplit -
TripSplit - About - Login / Signup

BillSplit and GroupSplit should be usable without logging in. TripSplit
requires an account to create, join, or participate in a trip.

### Landing page content

-   Hero section introducing Cashplit and its main benefit.
-   A short product/demo video showing BillSplit, GroupSplit, and
    TripSplit.
-   Features section explaining the three experiences.
-   Clear calls to action, including **Get Started**.
-   Footer with the developer's GitHub and LinkedIn links.

Feature cards should link to their respective working application
routes. The public landing page should explain which experiences need an
account and which do not.

------------------------------------------------------------------------

## 4. The three product experiences

### 4.1 BillSplit --- quick, temporary calculations

**Purpose:** Let anyone divide a bill quickly, without registration.

Expected behaviour: - User opens `/billsplit`. - Enters a bill total and
the number of people, or adds participant names. - Defines how the bill
should be divided. - Sees each person's share and the resulting
amounts. - Can perform another calculation without creating an account.

BillSplit is primarily a calculator, not a collaborative
group-management feature. Guest calculations do not need to be saved to
the database. If a future save-to-account option is added,
authentication will be required.

### 4.2 GroupSplit --- creator-managed expenses

**Purpose:** Let one registered user manage all expenses and participant
details for a group, without requiring the other participants to create
Cashplit accounts.

Typical use case: A person goes out with friends and wants to track who
paid, who owes what, and how the total should be divided. The creator
can enter everyone else's details.

Expected behaviour: - The creator logs in and creates a GroupSplit
record. - The creator adds participants using names. These participants
are records within the group, not Cashplit user accounts. - The creator
records expenses, selects who paid, and specifies who shares each
expense. - A participant may pay for multiple expenses, and one expense
may be shared by several participants. - The creator can review the
expense history and each participant's balance. - The creator controls
the record and is the only person who can add, edit, or delete its
participants and expenses.

Important rules: - Only the creator needs a Cashplit account. - Other
participants do not need accounts or invitations. - GroupSplit
participant records must not be treated as registered users. -
GroupSplit data is saved to the creator's account and appears in their
dashboard/history. - The creator may add multiple GroupSplit records.

### 4.3 TripSplit --- collaborative trip expenses

**Purpose:** Let registered users share responsibility for recording
expenses during a trip.

Typical use case: Friends are travelling together. One person creates a
trip and invites the others. Each participant joins using their own
Cashplit account and records expenses they paid.

Expected behaviour: - A registered user creates a TripSplit trip. - The
creator becomes its admin. - The creator invites other registered users
using a joining/invitation link. - Invited users authenticate and join
the trip. - Each member can add an expense and identify who paid and
which trip members share it. - Members can view the shared expense
history and current balances. - The admin manages trip settings and
membership. - Trip records remain available after the trip ends so
members can review expenses and settle outstanding amounts.

Important rules: - Every TripSplit participant must be linked to a
registered Cashplit user account. - Only authenticated trip members can
access trip information and expenses. - A member can add an expense on
their own behalf. They must not be able to impersonate another member. -
Each expense must reference participants who belong to that trip. -
Invitation links must use secure, non-guessable tokens. They must not
expose a predictable database ID as the invitation credential. -
Invitation expiry and revocation should be supported when practical.

### 4.4 GroupSplit vs TripSplit

  -----------------------------------------------------------------------
  Behaviour               GroupSplit              TripSplit
  ----------------------- ----------------------- -----------------------
  Main purpose            Creator-managed shared  Collaborative trip
                          expenses                expenses

  Creator needs an        Yes                     Yes
  account                                         

  Other participants need No                      Yes
  accounts                                        

  Participant             Name and group          Registered User linked
  representation          participant ID          to group participant

  Who adds expenses       Creator only            All authorised trip
                                                  members

  Who manages members     Creator                 Trip admin

  Who can view records    Creator                 Authenticated trip
                                                  members

  Saved in                Creator's account       Each participating
  dashboard/history                               member's account
  -----------------------------------------------------------------------

**Key architectural decision:** GroupSplit and TripSplit are two
participation modes built on shared group, participant, expense, and
balance concepts. They should not become two separate expense engines.

------------------------------------------------------------------------

## 5. Authentication and user dashboard

### Authentication

Use Passport.js.

Initial authentication scope: - Local signup/login using username or
email and password. - Google OAuth can be added after local
authentication works. - Use secure password hashing (bcrypt). - Use
`express-session` with `connect-mongo` for persistent sessions. -
Protect private routes with authentication middleware.

### Dashboard

After login, the user should see: - Their recent BillSplit records, if
saving these is implemented. - GroupSplit records they created. - Trips
they created or joined. - Recent expenses and activity. - Outstanding
balances and settlement status. - Actions to create a GroupSplit or
TripSplit.

GroupSplit records belong to their creator. TripSplit records should be
visible to all authorised members.

------------------------------------------------------------------------

## 6. Core expense behaviour

An expense must capture: - The group/trip it belongs to. - A
description. - The total amount. - The participant who paid. - The
participants sharing the expense. - Each participant's share. - An
optional category and expense date. - The user who created the expense,
for audit and permission checks.

The person who paid and the people sharing the expense are not
necessarily the same. For example, one person can pay the full bill
while several people owe their respective shares.

Support these splitting cases: - Equal split. - Unequal/custom
amounts. - Selected participants only. - A participant paying for
multiple expenses. - Different participants paying different expenses.

### Money representation

Store money as integer paise, not JavaScript floating-point rupees.

Example: - ₹1,000 = `100000` paise. - ₹250.50 = `25050` paise.

Validate that the sum of all participant shares equals the expense
total. Handle any remainder from equal division deterministically so the
shares always add up exactly.

------------------------------------------------------------------------

## 7. Settlements and balances

An expense and a settlement are different records.

-   **Expense:** Records who paid and how the cost is shared.
-   **Settlement:** Records a repayment from one participant to another.

Example: - A pays ₹1,000 for an expense shared equally by A, B, C, and
D. - Each person's share is ₹250. - B later pays A ₹250. - The original
expense remains unchanged; the repayment is recorded as a settlement.

Settlement records should include: - The group/trip. - The participant
paying (`from`). - The participant receiving (`to`). - The amount in
paise. - Status (at minimum pending/completed). - Relevant timestamps. -
The user who recorded or confirmed the settlement, where applicable.

Balances should be calculated from expenses and completed settlements.
Do not rely on manually maintained balance values copied into every User
document.

A balance service should: 1. Calculate what each participant paid. 2.
Calculate each participant's total share. 3. Derive each participant's
net balance. 4. Account for completed settlements. 5. Present who owes
whom.

A later enhancement can use a greedy settlement algorithm to suggest a
smaller set of repayments. The initial version does not need a payment
gateway or automatic UPI transfer.

------------------------------------------------------------------------

## 8. Data model direction

Start with four primary Mongoose models:

### User

Represents a registered Cashplit account.

Initial fields: - `username` - `email` - `password` (hashed; never store
plain-text passwords) - `googleId` (optional, for Google OAuth) -
`avatar` (optional) - timestamps

### Group

Represents either a GroupSplit record or a TripSplit trip.

Initial fields: - `name` - `type`: `group` or `trip` - `createdBy`:
reference to User - `members`: participant subdocuments - `invite`
information for TripSplit, as needed - optional trip dates and
description - timestamps

Each member/participant subdocument should have its own MongoDB `_id` so
expenses can refer to a stable participant ID.

A participant should contain: - `name` - `user`: optional User
reference - `role`: for example `admin` or `member` - timestamps or join
metadata where useful

Rules: - GroupSplit participants have `user: null`. - TripSplit
participants have a required User reference. - The creator is a
registered user in both modes. - Enforce these rules in server-side
validation and business logic, not only in the frontend.

### Expense

Represents one expense within a GroupSplit or TripSplit record.

Initial fields: - `group`: reference to Group - `description` -
`amountPaise` - `paidBy`: participant ID within the referenced Group -
`splitBetween`: array of participant IDs and their `sharePaise` -
`category` (optional) - `expenseDate` - `createdBy`: reference to User -
timestamps

`paidBy` and `splitBetween` refer to Group member/participant
subdocument IDs, not directly to User IDs. This allows the same expense
logic to work for both guest participants in GroupSplit and registered
participants in TripSplit.

### Settlement

Represents a repayment between two participants.

Initial fields: - `group`: reference to Group - `from`: participant ID -
`to`: participant ID - `amountPaise` - `status` - `recordedBy`: User
reference - `settledAt` - timestamps

Validate that both participants belong to the referenced group, that the
amount is positive, and that the settlement is permitted for the group's
participation mode.

### Relationship overview

-   One User can create many GroupSplit records.
-   One User can create many TripSplit records.
-   A User can participate in many trips.
-   One Group contains many participants.
-   One Group contains many Expenses.
-   One Group contains many Settlements.
-   Each Expense belongs to one Group and references one payer plus one
    or more sharing participants.
-   Each Settlement belongs to one Group and references a payer and
    recipient participant.

**Do not create separate `GroupSplit` and `TripSplit` database models
initially.** Use one Group model with a `type` field and enforce the
different participation and permission rules in the application logic.

------------------------------------------------------------------------

## 9. Backend architecture

Keep the backend modular and beginner-friendly.

Suggested initial structure:

``` text
backend/
├── config/
│   └── db.js
├── models/
│   ├── User.js
│   ├── Group.js
│   ├── Expense.js
│   └── Settlement.js
├── routes/
│   ├── auth.routes.js
│   ├── group.routes.js
│   ├── expense.routes.js
│   └── settlement.routes.js
├── controllers/
│   ├── auth.controller.js
│   ├── group.controller.js
│   ├── expense.controller.js
│   └── settlement.controller.js
├── middleware/
│   ├── isAuthenticated.js
│   └── errorHandler.js
├── services/
│   └── balance.service.js
├── app.js
├── server.js
└── .env
```

Responsibilities: - **Models:** Define MongoDB schemas and references. -
**Routes:** Declare API endpoints and middleware. - **Controllers:**
Handle HTTP requests and responses. - **Services:** Hold reusable
business logic, especially balance calculations. - **Middleware:**
Authentication, authorization, validation, and error handling. -
**Config:** Database connection and other configuration.

Keep the frontend and backend separate:

``` text
cashplit/
├── backend/
└── frontend/
```

Use REST APIs for frontend/backend communication.

------------------------------------------------------------------------

## 10. Security and data integrity

The backend must enforce all important rules. Hiding a button in the
frontend is not authorization.

-   A user can only access their own private dashboard data.
-   Only a GroupSplit creator can modify that record.
-   Only TripSplit members can read trip details and expenses.
-   Only authorised trip members can add expenses.
-   A user cannot claim to be another trip member.
-   Expense participants and settlement participants must belong to the
    referenced group.
-   Validate all amounts and ensure shares reconcile with the total.
-   Validate ownership and permissions on edit/delete operations.
-   Use secure session and cookie settings in production.
-   Keep secrets and database credentials in environment variables.
-   Use non-guessable invitation tokens; store token hashes where
    appropriate.
-   Do not expose password hashes or sensitive session data in API
    responses.

------------------------------------------------------------------------

## 11. Initial API areas

Exact endpoint names can be decided while implementing, but the backend
will need these API areas:

### Authentication

-   Signup
-   Login
-   Logout
-   Current authenticated user

### Groups

-   Create GroupSplit
-   List GroupSplit records created by the user
-   View a GroupSplit record
-   Update/delete a GroupSplit record
-   Add, edit, and remove GroupSplit participants
-   Create TripSplit
-   List trips created or joined by the user
-   Get trip details
-   Invite/join a trip
-   Manage trip membership and settings

### Expenses

-   Add expense
-   List expenses for a group/trip
-   View an expense
-   Edit expense
-   Delete expense

### Balances and settlements

-   Get group/trip balances
-   Get suggested repayments
-   Record a settlement
-   Mark/confirm a settlement as completed
-   View settlement history

BillSplit can initially be implemented as frontend calculator logic. It
does not require a database model or authenticated API.

------------------------------------------------------------------------

## 12. Development scope and priorities

Build in this order:

1.  Express server, environment configuration, and MongoDB connection.
2.  Initial Mongoose models.
3.  Local authentication using Passport.js and persistent sessions.
4.  GroupSplit creation and creator-managed participants.
5.  GroupSplit expense creation, editing, history, and balances.
6.  TripSplit creation, invitations, membership, and permissions.
7.  Collaborative TripSplit expenses.
8.  Settlements and balance suggestions.
9.  React frontend and integration with the APIs.
10. UI refinement, testing, deployment, and Google OAuth.

This is an implementation order, not a requirement to design every
detail before coding. Make decisions when they become necessary and keep
this document updated when a meaningful product or architecture decision
changes.

------------------------------------------------------------------------

## 13. Explicitly out of scope for the initial version

Do not spend time on these before the core application works: - Actual
UPI/payment gateway integration. - Automatic bank transfers. - Chat or
messaging. - Complex analytics and financial reports. - Notifications
beyond what is necessary for invitations. - Unnecessary microservices or
elaborate architecture. - Separate, duplicated GroupSplit and TripSplit
expense systems.

------------------------------------------------------------------------

## 14. Definition of a successful first release

Cashplit's first release should allow:

-   A guest to use BillSplit without registering.
-   A registered creator to create and manage a GroupSplit with
    participants who have no accounts.
-   The creator to add expenses, specify payers and shares, and view
    accurate balances.
-   A registered user to create a TripSplit and invite other registered
    users.
-   Trip members to join, add their own expenses, and view shared
    expenses and balances.
-   Participants to record settlements and review their history.
-   Users to see the GroupSplit records they created and trips they
    belong to from their dashboard.
-   All access and permission rules to be enforced by the backend.

**Product principle to preserve:** BillSplit is quick calculation;
GroupSplit is one-person-managed expense tracking; TripSplit is
account-based collaborative expense tracking. All three should feel like
parts of one coherent Cashplit product.
