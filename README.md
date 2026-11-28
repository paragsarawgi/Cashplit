# Cashplit v1.0.0

Cashplit is a shared expense management application that helps groups of people track, split, and settle shared costs. Users can create groups, add expenses, split bills, track balances, and settle up with friends.

## Features

- User registration and login with session-based authentication
- Create and manage expense groups
- Add expenses and split them among group members
- Track individual and group balances
- Settle up outstanding balances
- View trip-wise expense breakdowns
- Dashboard overview of groups and spending
- Account settings and profile management
- Real-time balance calculations

## Technologies

### Frontend
- React 19 with Vite
- Tailwind CSS
- Material UI (MUI)
- React Router
- Axios / Fetch for API calls

### Backend
- Node.js with Express
- MongoDB with Mongoose
- Passport.js for local authentication
- express-session with connect-mongo for session storage
- bcrypt for password hashing
- CORS for cross-origin requests

## Deployment

- Frontend is deployed on Vercel
- Backend is deployed on Render
- Database is hosted on MongoDB Atlas

## Getting Started

### Prerequisites
- Node.js installed
- MongoDB Atlas account or local MongoDB instance

### Backend Setup

1. Navigate to the backend directory:
   ```
   cd backend
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Create a `.env` file based on `.env.example`:
   ```
   PORT=5000
   MONGODB_URI=your_mongodb_connection_string
   SESSION_SECRET=your_long_random_secret
   FRONTEND_URL=http://localhost:5173
   ```

4. Start the development server:
   ```
   npm run dev
   ```

The backend runs on `http://localhost:5000`.

### Frontend Setup

1. Navigate to the frontend directory:
   ```
   cd frontend
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Create a `.env` file:
   ```
   VITE_API_BASE_URL=http://localhost:5000
   ```

4. Start the development server:
   ```
   npm run dev
   ```

The frontend runs on `http://localhost:5173`.

## Available Scripts

### Backend
- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon

### Frontend
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run lint` - Run ESLint
- `npm run preview` - Preview production build

## Project Structure

```
backend/
  controllers/    - Route controllers
  config/         - Database and Passport configuration
  middlewares/    - Authentication middleware
  models/         - Mongoose models
  routes/         - API route definitions
  services/       - Business logic
  utils/          - Utility functions
  app.js          - Express app setup
  server.js       - Server entry point

frontend/
  src/
    components/   - Reusable UI components
    pages/        - Page components
    config/       - API configuration
    hooks/        - Custom React hooks
    context/      - React context providers
  vite.config.js  - Vite configuration
```

## API Endpoints

### Authentication
- POST /register - Register a new user
- POST /login - Log in a user
- GET /me - Get current authenticated user
- POST /logout - Log out a user

### Groups
- Routes under /api/groups

### Expenses
- Routes under /api

### Settlements
- Routes under /api/settlements

### Balances
- Routes under /api/balances

### Bill Splits
- Routes under /api/billsplits

### Dashboard
- Routes under /api/dashboard

### Trips
- Routes under /api/trips

## Contributing

1. Fork the repository
2. Create a new branch for your feature or bug fix
3. Make your changes
4. Test locally by running both frontend and backend
5. Commit your changes with a descriptive message
6. Push to your fork and open a pull request

## Environment Variables

### Backend (.env)
- `PORT` - Server port (default: 5000)
- `MONGODB_URI` - MongoDB connection string
- `SESSION_SECRET` - Secret for session encryption
- `FRONTEND_URL` - Frontend origin for CORS

### Frontend (.env)
- `VITE_API_BASE_URL` - Backend API base URL
