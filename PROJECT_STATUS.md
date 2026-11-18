# Cashplit project status

Last updated: 19 November 2026

## What Cashplit can do now

### Authentication and app shell

- Registered users can sign up, log in, log out, and access protected areas using session-based authentication.
- Dashboard lists saved BillSplits, owned GroupSplits, and TripSplits the user created or joined.
- Authentication redirects preserve an invitation destination when a user opens a TripSplit invite before logging in.

### BillSplit

- Guests can calculate shared bills without an account.
- The interface supports the existing equal/custom split calculation flow and displays balances and suggested repayments.

### GroupSplit

- A registered creator can save a group with named, non-account participants.
- The creator can record group expenses, select a payer and sharing participants, and view derived balances.
- GroupSplit access rules remain creator-owned; its participants are not required to have Cashplit accounts.

### TripSplit

- Any authenticated user can create a TripSplit. The creator becomes both an account-linked participant and the admin.
- Trips use one shared Group/Expense/Settlement model rather than a duplicate expense engine.
- A trip receives a cryptographically secure invitation token and a 16-character, ambiguity-resistant joining code.
- Invitation tokens are validated by hash and encrypted at rest so admins can retrieve a valid share link after reload. Existing legacy invitations are safely rotated once when the admin first opens invitation information.
- Registered users can join through an invitation URL or a joining code. Atomic membership creation prevents duplicate membership, including concurrent join requests.
- Only trip members can view trip details, expenses, balances, and settlements.
- Every member can add an expense paid by themselves. The backend derives the payer from the authenticated membership, preventing payer impersonation.
- Equal and custom split validation is shared with GroupSplit; all shares must reconcile exactly with positive integer-paise amounts.
- All sharing participants and settlement participants are validated against the trip membership.
- Expense history is shared between members and identifies the actual payer.
- Balances and repayment suggestions are derived from expenses and completed/pending settlements; no copied balance is stored on User records.
- Members can record their own outgoing suggested settlement. Admin/receiver permission checks remain enforced by the settlement backend.
- Admins can edit trip metadata, remove non-admin members, view/copy invite code and link, and delete a trip. Deletion removes associated expenses and settlements.
- The TripSplit listing and details views have a compact Cashplit/GroupSplit-aligned visual treatment, with responsive layouts and clear suggested-settlement presentation.

## Current API additions for TripSplit

- `POST /api/trips` — create a trip.
- `GET /api/trips` and `GET /api/trips/:tripId` — list and view a member's trips.
- `GET /api/trips/invite/:token` and `POST /api/trips/join` — preview and join securely.
- `GET /api/trips/:tripId/invitation` — admin-only active invitation information.
- `PUT /api/trips/:tripId`, `DELETE /api/trips/:tripId` — admin settings and deletion.
- `DELETE /api/trips/:tripId/members/:memberId` — remove a non-admin member.
- Existing shared expense, balance, and settlement endpoints now authorize valid TripSplit members where applicable.

## Verification completed

- The frontend production build (`npm run build` in `frontend`) passes.
- Modified TripSplit backend files pass Node syntax checks.
- Git whitespace validation passes.
- The repository-wide lint command is not fully green because of a pre-existing unused `heroImage` import in `frontend/src/pages/NotFound/NotFound.jsx`; TripSplit produces no lint errors.

## Remaining work

### Important before production

- Add automated backend integration tests for creation, joining, authorization boundaries, payer impersonation, invitation revocation/expiry, expenses, and settlements.
- Add frontend component/end-to-end tests for admin/member views, copy actions, joining, and mobile layouts.
- Configure production environment values, especially `FRONTEND_BASE_URL`, `SESSION_SECRET`, `MONGODB_URI`, and a dedicated `INVITATION_ENCRYPTION_KEY`.
- Add rate limiting and audit logging around authentication and invitation/join endpoints.
- Confirm production cookie/CORS settings for the deployed frontend origin and HTTPS.

### Product improvements still open

- Trip expense edit/delete controls and settlement-history/confirmation controls need a complete frontend UI, although supporting backend behavior exists.
- Admin invitation revocation and explicit expiry controls need UI exposure.
- Add a self-service leave-trip flow and an admin transfer flow before allowing an admin to leave.
- Add richer member profile/avatar handling and accessible confirmation dialogs in place of browser `window.confirm`.
- Consider pagination/filtering for long trip expense histories.

## Key architectural decisions

- Money is represented as integer paise on the backend.
- GroupSplit and TripSplit share Group, Expense, Settlement, split, and balance infrastructure; `type` and authorization rules distinguish their behavior.
- The backend is the authorization source of truth; frontend visibility is convenience only.
