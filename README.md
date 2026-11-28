# Cashplit v1.0.1

**A shared expense management application built to make splitting expenses, tracking balances, and settling debts between groups simpler.**

Cashplit allows users to manage shared expenses across groups and trips, maintain transparent financial records, and keep track of who owes whom. Whether it is a group trip, shared accommodation, or everyday expenses with friends, Cashplit brings all shared financial activities into one place.

---

## Overview

Managing shared expenses among multiple people can quickly become complicated. Tracking individual contributions, calculating everyone's share, and keeping records of outstanding payments often requires manual calculations or scattered records.

Cashplit aims to simplify this process through a centralized expense management system where users can:

- Create groups and manage their members.
- Record expenses and distribute costs among participants.
- Track individual contributions and outstanding balances.
- View group-wise and trip-wise spending.
- Settle outstanding amounts and maintain updated financial records.

The application provides a structured way to manage shared finances while keeping expense records and balances accessible to everyone involved.

---

## Key Features

### 1. User Authentication & Account Management

- User registration and login.
- Session-based authentication using Passport.js.
- Persistent login sessions using MongoDB session storage.
- Authenticated access to personal groups and financial records.
- Profile and account settings management.

### 2. Group Management

- Create and manage expense groups.
- Organize shared expenses among group members.
- Maintain group-specific expense records.
- View individual group spending and outstanding balances.

### 3. Expense Management

- Add and manage shared expenses.
- Associate expenses with specific groups.
- Record expense amounts and contributors.
- Split expenses among group participants.
- Maintain individual expense records for better tracking.

### 4. Balance Tracking

- Calculate individual balances based on contributions and expense shares.
- Track how much each member owes or is owed.
- View outstanding balances at both individual and group levels.
- Keep financial records updated as expenses and settlements change.

### 5. Settlements

- Record payments between group members.
- Track outstanding amounts.
- Update balances after settlements.
- Maintain a record of settled transactions.

### 6. Trip Management

- Organize expenses around individual trips.
- View trip-wise expense breakdowns.
- Track spending associated with a particular trip.
- Keep trip-related financial records separate from other groups.

### 7. Dashboard

- Centralized overview of expense groups.
- Quick access to spending information.
- Overview of group activities and balances.
- A single place to access important financial information.

---

## How Cashplit Works

The application follows a straightforward expense management workflow:

1. **Create an account:** Users register and authenticate themselves.
2. **Create a group:** A user creates a group for a trip, shared accommodation, or any other shared expense activity.
3. **Add expenses:** Members' expenses are recorded within the relevant group.
4. **Split expenses:** Costs are distributed among the applicable participants.
5. **Calculate balances:** The system calculates individual contributions, shares, and outstanding balances.
6. **Settle up:** Members record payments to settle outstanding amounts.
7. **Track expenses:** Users can revisit their groups and review expense histories and balances.

---

## Application Architecture

Cashplit follows a client-server architecture with a React frontend, an Express backend, and MongoDB as its database.

### Architecture Overview

```text
              CLIENT
        React + Vite + Tailwind
                  |
                  | HTTP Requests
                  | Axios / Fetch
                  |
                  v
             BACKEND API
             Node.js + Express
                  |
        +---------+----------+
        |         |          |
        v         v          v
   Controllers  Middleware  Services
        |         |          |
        +---------+----------+
                  |
                  v
             Mongoose ODM
                  |
                  v
              MongoDB
```

### Frontend

The frontend is responsible for rendering the user interface, handling user interactions, managing application state, and communicating with the backend API.

**Technologies:**
- React 19
- Vite
- Tailwind CSS
- Material UI
- React Router
- Axios / Fetch

### Backend

The backend handles application logic, authentication, API requests, expense operations, balance calculations, and database communication.

**Technologies:**
- Node.js
- Express.js
- MongoDB
- Mongoose
- Passport.js

### Database

MongoDB is used to store application data, including user accounts, groups, expenses, settlements, and other related records.

Mongoose provides schema definitions, validation, and database interaction.

---

## Authentication & Session Management

Cashplit uses session-based authentication with Passport.js.

The authentication workflow involves:

- Passport Local Strategy for username/password authentication.
- bcrypt for password hashing.
- express-session for managing user sessions.
- connect-mongo for persisting sessions in MongoDB.
- CORS configuration for communication between the frontend and backend.

This approach allows authenticated users to maintain their sessions across requests without manually managing authentication tokens on the frontend.

---

## Technology Stack

| Category | Technology |
|---|---|
| Frontend Library | React 19 |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| UI Components | Material UI |
| Routing | React Router |
| API Communication | Axios / Fetch |
| Backend Runtime | Node.js |
| Backend Framework | Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | Passport.js |
| Session Management | express-session |
| Session Storage | connect-mongo |
| Password Hashing | bcrypt |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Database Hosting | MongoDB Atlas |

---

## Project Structure

```text
Cashplit/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── app.js
│   └── server.js
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── config/
│   │   ├── hooks/
│   │   └── context/
│   └── vite.config.js
│
└── README.md
```

### Backend Organization

- **config:** Database and authentication configuration.
- **controllers:** Handle incoming requests and responses.
- **middlewares:** Authentication and request-processing middleware.
- **models:** MongoDB schemas and models.
- **routes:** API endpoint definitions.
- **services:** Application and business logic.
- **utils:** Shared utility functions.

### Frontend Organization

- **components:** Reusable UI components.
- **pages:** Application pages and views.
- **config:** API and application configuration.
- **hooks:** Custom React hooks.
- **context:** Shared application state and context providers.

---

## API Overview

The backend exposes REST API endpoints organized around application functionality.

| Module | Description |
|---|---|
| Authentication | Registration, login, logout and current user |
| Groups | Group creation and management |
| Expenses | Expense creation and management |
| Settlements | Payment and settlement records |
| Balances | Individual and group balance information |
| Bill Splits | Expense distribution among participants |
| Dashboard | Aggregated dashboard information |
| Trips | Trip-specific expense management |

---

## Deployment & Infrastructure

Cashplit uses separate hosting services for the frontend, backend, and database.

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |

The frontend communicates with the deployed backend through HTTP requests. Environment variables are used to configure API URLs, database connections, session secrets, and cross-origin access.

---

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or local MongoDB instance
- Git

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Cashplit
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
SESSION_SECRET=your_long_random_secret
FRONTEND_URL=http://localhost:5173
```

Start the backend:

```bash
npm run dev
```

The backend will run at `http://localhost:5000`.

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file:

```env
VITE_API_BASE_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

The frontend will run at `http://localhost:5173`.

---

## Available Scripts

### Backend

| Command | Description |
|---|---|
| `npm start` | Start the production server |
| `npm run dev` | Start the development server using Nodemon |

### Frontend

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the frontend for production |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build |

---

## Future Improvements

Potential areas for further development:

- Advanced expense splitting options.
- Improved settlement optimization.
- Expense analytics and visual reports.
- Notifications for outstanding balances.
- Exportable expense and settlement reports.
- Enhanced group collaboration features.

---

## Project Information

**Project:** Cashplit  
**Version:** 1.0.0  
**Category:** Full-Stack Web Application  
**Architecture:** Client-Server  

---

Built to make shared expenses simpler, clearer, and easier to manage.