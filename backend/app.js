// app.js creates server and configure it
import express from 'express';
import passport from 'passport';
import './config/passport.js'; // import passport configuration
import session from 'express-session';
import MongoStore from 'connect-mongo';
import authRoutes from "./routes/auth.routes.js";
import groupRoutes from "./routes/group.routes.js";
import expenseRoutes from "./routes/expense.routes.js";
import settlementRoutes from "./routes/settlement.routes.js";
import balanceRoutes from "./routes/balance.routes.js";
import billSplitRoutes from "./routes/billSplit.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import tripRoutes from "./routes/trip.routes.js";
import cors from 'cors';
const app = express();
app.set('trust proxy', 1);
// configure CORS to allow requests from the frontend
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173', // replace with your frontend URL
    credentials: true
}));
// middleware to parse JSON request bodies
app.use(express.json());
// middleware to parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }));
// session store configuration
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: process.env.MONGODB_URI,
        collectionName: 'sessions'
    }),
    cookie: {
        httpOnly: true,
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 24
    }
}));
// initialize passport and session middleware
app.use(passport.initialize());
app.use(passport.session());
// route middleware after passport and session middleware
app.use(authRoutes); // cashphilt.com/register
// group routes
app.use("/api/groups", groupRoutes);
// expense routes
app.use("/api", expenseRoutes);
// settlement routes
app.use("/api/settlements", settlementRoutes);
// balance routes
app.use("/api/balances", balanceRoutes);
app.use("/api/billsplits", billSplitRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/trips", tripRoutes);

// root route for testing server
app.get('/', (req, res) => {
    res.send('Welcome to cashphit backend server!');
});

export default app;
