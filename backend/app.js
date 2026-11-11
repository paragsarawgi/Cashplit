// app.js creates server and configure it
import express from 'express';
import passport from 'passport';
import './config/passport.js'; // import passport configuration
import session from 'express-session';
import MongoStore from 'connect-mongo';
import authRoutes from "./routes/auth.routes.js";
const app = express();

// middleware to parse JSON request bodies
app.use(express.json());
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
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 24
    }
}));
// initialize passport and session middleware
app.use(passport.initialize());
app.use(passport.session());
// route middleware after passport and session middleware
app.use(authRoutes); // cashphilt.com/register

// root route for testing server
app.get('/', (req, res) => {
    res.send('Welcome to cashphit backend server!');
});

export default app;