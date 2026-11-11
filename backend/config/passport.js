import passport from "passport";
import bcrypt from "bcrypt";
import User from "../models/User.js";
import { Strategy as LocalStrategy } from "passport-local";

passport.use(
    new LocalStrategy({
            usernameField: "identifier",
            passwordField: "password",
        },
        async (identifier, password, done) => {
            try{
                // Find the user by username or email
                const user = await User.findOne({
                    $or: [
                        { username: identifier.trim() },
                        { email: identifier.trim().toLowerCase() }
                    ]
                });
                if (!user) {
                    return done(null, false, { message: "Invalid username or email" });
                }
                // check if the password is valid
                const isPasswordValid = await bcrypt.compare(password, user.password);
                if (!isPasswordValid) {
                    return done(null, false, { message: "Invalid password" });
                }
                const safeUser = user.toObject();
                delete safeUser.password; // to prevent password from being sent to the client
                return done(null, safeUser);
            } catch (error) {
                return done(error);
            }
        }
    )
);
// Serialize user to store in session
passport.serializeUser((user, done) => {
    done(null, user._id);
});
// Deserialize user from session
passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        if (!user) {
            return done(new Error("User not found"));
        }
        const safeUser = user.toObject();
        delete safeUser.password;
        return done(null, safeUser);
    } catch (error) {
        return done(error);
    }
});