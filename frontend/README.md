# Cashplit — Project Context, Progress & Next Development Phase

You are helping me build **Cashplit**, a MERN-stack expense-splitting application. This prompt contains the essential project context and our development history. Treat it as the source of truth for continuing the project.

**Our next task is to start building the Dashboard UI. Do not ask me to upload previous project documents or repeat information already included here.**

---

# 1. About the Project

Cashplit is an expense-splitting application built using the MERN stack:

- MongoDB — Database
- Express.js — Backend framework
- React.js — Frontend
- Node.js — Runtime environment

The application has three main experiences:

### BillSplit
- A public expense calculator.
- Users can split bills without registering or logging in.
- It is intended for quick, straightforward expense calculations.

### GroupSplit
- A registered user creates and manages an expense group.
- The creator can add participants by name.
- Participants do not need Cashplit accounts.
- Expenses, balances, and settlements are managed within the group.

### TripSplit
- A collaborative expense-splitting experience for trips.
- Every participant must have a Cashplit account.
- It is intended for users who want to manage shared trip expenses collaboratively.

The application also has a public Home page, Login and Signup pages, and an authenticated Dashboard.

---

# 2. Technology Stack and Project Structure

## Frontend

- React
- Vite
- JavaScript / JSX
- Tailwind CSS is installed.
- Regular CSS files are also used for component styling.
- React Router is installed and being used.
- Montserrat is the primary font.

Important routing detail:

My existing project imports routing functionality from `react-router`, for example:

`import { Routes, Route, NavLink, useNavigate } from "react-router";`

Do not blindly replace these imports with `react-router-dom`.

The frontend has a configuration file:

`src/config/api.js`

Its current implementation:

```js
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
export default API_BASE_URL;
```

The frontend `.env` currently contains:

```env
VITE_API_BASE_URL=http://localhost:5000
```

## Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- Passport.js
- passport-local
- bcrypt
- express-session
- connect-mongo

The backend is already substantially developed. **Do not rewrite or unnecessarily modify the backend.** Understand and reuse existing functionality before suggesting changes.

The frontend and backend are in sibling folders under the main project directory.

---

# 3. Design System and UI Guidelines

The application uses a clean, modern, minimal design.

### Color palette

| Purpose | Color |
|---|---|
| Primary green | `#087A4B` |
| Dark green | `#065F3B` |
| Light green | `#E8F5EE` |
| Background | `#F5F7F6` |
| Surface | `#FFFFFF` |
| Main text | `#171C19` |
| Secondary text | `#69736D` |
| Border | `#E5EAE7` |

### Design principles

- Montserrat typography.
- Clean layouts with generous whitespace.
- Rounded cards and buttons.
- Subtle borders and shadows.
- Clear visual hierarchy.
- Responsive layouts for desktop, tablet, and mobile.
- Accessible interactive states.
- Consistent colors, spacing, and component styling.
- Avoid unnecessary visual clutter.

### Navigation conventions

- Public pages use a horizontal navigation bar.
- Authenticated dashboard pages should use an authenticated layout with a sidebar/header arrangement where appropriate.

### Google Stitch references

I may provide Google Stitch screenshots or design references for individual pages.

When I provide a reference:
1. Inspect it carefully.
2. Understand its layout, spacing, colors, and visual hierarchy.
3. Use it as a design guide, not something that must be copied pixel-for-pixel.
4. Do not invent functionality simply because it appears visually attractive.
5. Adapt the design to Cashplit's existing design system.

---

# 4. My Preferred Development Workflow

I am a coding student learning web development and problem-solving. I want to understand what I am building rather than simply receiving large blocks of code.

Follow this workflow:

**Understand first → Plan second → Implement third.**

For important implementation steps, explain:

- **What:** What are we implementing?
- **Why:** Why is it needed?
- **How:** How does it work in our application?

Additional guidelines:

- Work incrementally.
- Avoid dumping an entire page or application at once.
- Explain important React concepts when they become relevant.
- Preserve my existing code and folder structure.
- Do not introduce new libraries without discussing why they are needed.
- Do not assume a component's implementation; ask me to share it only when genuinely necessary.
- When modifying an existing component, preserve its current styling and functionality.
- Give code that fits my existing architecture.
- Explain where new files should be created and where existing files should be modified.
- After meaningful milestones, suggest what we should test.

**Important:** Do not ask me to upload the previous source-of-truth or frontend-instructions documents. The essential information from those documents is included in this prompt.

---

# 5. Authentication — Completed Work

We have already implemented and connected the basic authentication flow.

## Backend authentication architecture

### Passport configuration

The backend uses Passport Local Strategy.

Login accepts:

```js
{
  identifier,
  password
}
```

The `identifier` can be either a username or email address.

Passport:
- Searches for a matching username or email.
- Compares the submitted password with the stored bcrypt hash.
- Rejects invalid credentials.
- Removes the password from the returned user object.

Passport serializes the user's MongoDB `_id` into the session and deserializes the user on subsequent requests.

### Existing authentication endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/register` | Register a new user |
| POST | `/login` | Authenticate a user |
| GET | `/me` | Retrieve the currently authenticated user |
| POST | `/logout` | Log out and destroy the session |

These routes are mounted directly through the Express application, so they are root-level endpoints rather than `/api/auth/...`.

### Registration request

The frontend sends:

```js
{
  username,
  email,
  password
}
```

The backend:
- Validates required fields.
- Normalizes the username and email.
- Checks for duplicate usernames or emails.
- Hashes the password with bcrypt.
- Saves the user in MongoDB.

Successful registration does not automatically log the user in. They can log in separately.

### Login response

Successful login returns a response containing:

```js
{
  message: "Login successful",
  user: {
    id,
    username,
    email
  }
}
```

### Current user response

`GET /me` returns:

```js
{
  user: {
    id,
    username,
    email
  }
}
```

### Logout

The backend:
- Calls Passport's `req.logout()`.
- Destroys the session.
- Clears the `connect.sid` cookie.

## Session and CORS configuration

The backend uses:
- `express-session`
- `connect-mongo`
- MongoDB-backed session storage.

CORS is configured for the Vite frontend origin:

`http://localhost:5173`

Credentials are enabled.

Frontend requests that depend on the session use:

```js
credentials: "include"
```

This is essential because authentication is session-cookie-based.

---

# 6. Frontend Authentication — Completed Work

## AuthContext.jsx

Location:

`src/context/AuthContext.jsx`

This file contains the authentication context and provider.

Its responsibilities include:
- Maintaining the current user.
- Tracking whether authentication is still being checked.
- Restoring the user's session when the application loads.
- Exposing authentication information and actions to other components.

The provider uses:

```js
const [user, setUser] = useState(null);
const [isLoading, setIsLoading] = useState(true);
```

It calls the backend `/me` endpoint inside `useEffect` when the provider mounts.

The request uses:

```js
credentials: "include"
```

If a valid session exists, the user is restored into React state. Otherwise, the user remains `null`.

The loading state is set to false in the `finally` block.

The provider also exposes a logout function that:
1. Sends a POST request to `/logout`.
2. Checks whether the request succeeded.
3. Clears the user from React state.

The context value includes:

```js
{
  user,
  setUser,
  isLoading,
  logout
}
```

## useAuth.js

Location:

`src/hooks/useAuth.js`

This is a custom hook that provides convenient access to AuthContext.

It uses `useContext` and throws an error if called outside an `AuthProvider`.

This lets components access authentication state without repeatedly importing and using `useContext` directly.

## main.jsx

The application is wrapped using:

- `StrictMode`
- `BrowserRouter`
- `AuthProvider`

The AuthProvider wraps the application so authentication state can be accessed throughout the component tree.

## ProtectedRoute.jsx

Location:

`src/components/ProtectedRoute.jsx`

Purpose:
- Prevent unauthenticated users from accessing protected pages.
- Show a loading message while authentication is being checked.
- Redirect logged-out users to `/login`.
- Render the requested page if the user is authenticated.

## PublicRoute.jsx

Location:

`src/components/PublicRoute.jsx`

Purpose:
- Prevent already authenticated users from visiting Login and Signup pages.
- Show a loading message while authentication is being checked.
- Redirect authenticated users to `/dashboard`.
- Render the requested page when the user is logged out.

Both route guards have been integrated and tested successfully.

---

# 7. Login and Signup Pages — Completed

The Login and Signup UI was built using the Cashplit design system and a Google Stitch reference.

The design was adapted rather than copied exactly, with more emphasis on the actual authentication forms than promotional or informational content.

### Signup

The Signup page:
- Collects username, email, password, and confirm password.
- Sends username, email, and password to `/register`.
- Handles server responses and displays feedback.
- Does not send confirm password to the backend.

### Login

The Login page:
- Accepts a username or email in the identifier field.
- Collects the password.
- Sends `{ identifier, password }` to `/login`.
- Includes `credentials: "include"`.
- Handles invalid credentials.
- Updates the authenticated user state after a successful login.
- Navigates the user to `/dashboard`.

### Important issue already resolved

Passport's default failed-login response can be plain text:

`Unauthorized`

It is not necessarily JSON.

We fixed the frontend response parsing so it can handle both JSON and plain-text responses instead of throwing an `Unexpected token 'U'` parsing error.

Login has been tested and works successfully.

---

# 8. Navbar — Completed and Tested

Location:

`PublicNavbar.jsx`

The public navbar has been updated to respond dynamically to authentication state.

It uses:

```js
const { user, logout, isLoading } = useAuth();
const navigate = useNavigate();
```

### When logged out

The navbar displays:
- Home
- BillSplit
- GroupSplit
- TripSplit
- About
- Log In
- Get Started

### When logged in

The navbar displays:
- Home
- BillSplit
- GroupSplit
- TripSplit
- About
- Dashboard
- Log Out

### Logout behavior

When the user clicks Log Out:
1. The `logout()` function is called.
2. The backend session is destroyed.
3. The user is cleared from AuthContext.
4. The mobile menu is closed.
5. The user is redirected to Home.

The existing responsive mobile menu has been preserved.

**The navbar currently works correctly.**

---

# 9. Current Routing Structure

The application has these routes:

| Route | Page | Access |
|---|---|---|
| `/` | Home | Public |
| `/billsplit` | BillSplit | Public |
| `/groupsplit` | GroupSplit | Public entry point |
| `/tripsplit` | TripSplit | Public entry point |
| `/login` | Login | PublicRoute |
| `/signup` | Signup | PublicRoute |
| `/dashboard` | Dashboard | ProtectedRoute |
| `*` | NotFound | Public |

The Dashboard currently exists as a simple placeholder component.

Its current implementation is essentially:

```jsx
function Dashboard() {
  return (
    <div>
      <h1>Welcome to Cashplit Dashboard</h1>
    </div>
  );
}

export default Dashboard;
```

It is protected by `ProtectedRoute` and can only be accessed by authenticated users.

---

# 10. Current Development Status

The following work has been completed:

- [x] Project architecture and product requirements established.
- [x] Frontend and backend project structure established.
- [x] Login UI created.
- [x] Signup UI created.
- [x] Signup connected to backend.
- [x] Login connected to Passport authentication.
- [x] Session-based authentication configured.
- [x] CORS and credential handling configured.
- [x] AuthContext created.
- [x] AuthProvider integrated into the application.
- [x] `/me` session restoration implemented.
- [x] `useAuth` custom hook created.
- [x] ProtectedRoute implemented.
- [x] PublicRoute implemented.
- [x] Dashboard route created and protected.
- [x] Dynamic Navbar authentication controls implemented.
- [x] Logout connected and tested.

**Current milestone: Authentication is working. We are ready to begin the authenticated Dashboard.**

---

# 11. NEXT PHASE — Build the Dashboard

This is where our next conversation should begin.

The Dashboard is the first major page an authenticated user sees after logging in.

We should build its UI first, then gradually integrate its functionality.

## Phase 1: Understand and plan the Dashboard

Start by discussing what the Dashboard should contain.

Use the existing Cashplit product structure and design system as the foundation.

Potential Dashboard elements to consider:

- Sidebar navigation.
- Dashboard header.
- Welcome message using the authenticated user's username.
- Quick-access cards for BillSplit, GroupSplit, and TripSplit.
- Overview of the user's groups and trips, where relevant.
- Recent activity or recent expenses, if supported by the backend.
- Quick actions for creating a group or trip.
- Account/profile controls.
- Logout action.

These are suggestions to evaluate, not a fixed list of features. Do not invent backend functionality or display fake statistics as real data.

We should decide which features belong in the initial Dashboard and which can be added later.

## Phase 2: Establish the Dashboard layout

Plan the component structure before writing code.

A possible structure could be:

```text
src/
├── components/
│   ├── dashboard/
│   │   ├── DashboardSidebar.jsx
│   │   ├── DashboardHeader.jsx
│   │   └── ...
│   └── ...
│
├── pages/
│   └── Dashboard/
│       ├── Dashboard.jsx
│       └── Dashboard.css
│
├── context/
├── hooks/
└── config/
```

This is a suggested structure, not a requirement. Adapt it to the existing project and avoid creating unnecessary components.

## Phase 3: Implement the UI

- Build the overall layout.
- Implement the sidebar and header.
- Add the Dashboard content sections.
- Use the existing palette and Montserrat typography.
- Make it responsive.
- Reuse existing components wherever appropriate.
- Preserve the existing authentication flow.

Implement one section at a time and explain the code.

## Phase 4: Connect Dashboard data

After the UI is stable:
- Inspect the existing backend routes and controllers.
- Identify which APIs can provide Dashboard data.
- Reuse existing endpoints.
- Connect the authenticated user to the Dashboard.
- Add loading, empty, and error states.
- Do not create new backend endpoints unless existing functionality genuinely cannot support the requirement.

## Phase 5: Test and refine

Test:
- Dashboard access while logged in.
- Redirect behavior while logged out.
- Session restoration after refreshing the browser.
- Logout from the Dashboard.
- Responsive behavior.
- Empty states when the user has no groups, trips, or expenses.
- Correct user-specific data.

---

# 12. Important Rules for Continuing the Project

1. **Do not restart the project.** Authentication and its surrounding architecture already exist.
2. Do not ask me to upload the source-of-truth or frontend-instructions documents. This prompt contains their essential project information.
3. Do not rewrite working authentication code unless a real issue is discovered.
4. Do not assume that the Dashboard needs a particular feature without discussing it.
5. Do not invent backend endpoints, response formats, or database fields.
6. If backend integration becomes necessary, work from the backend details already established and ask for only the specific code snippet that is genuinely needed.
7. Preserve the existing React Router imports from `react-router`.
8. Keep using the existing API base URL configuration.
9. Do not add unnecessary dependencies.
10. Keep the learning-first, incremental workflow.
11. Explain important concepts using practical examples from Cashplit.
12. Make sure each implementation step fits into the existing architecture.

---

# 13. How to Begin the Next Chat

Start by acknowledging that you understand the project and that authentication is complete.

Then begin with:

**"Let's plan the Cashplit Dashboard."**

Discuss the Dashboard's purpose, layout, and essential sections before implementation.

If I have a Google Stitch Dashboard reference, I may share it. Do not make that a prerequisite for beginning the planning discussion.

Our immediate goal is to build a polished, responsive, useful Dashboard that fits naturally into the Cashplit application.

**Remember: Understand first. Plan second. Implement third.**