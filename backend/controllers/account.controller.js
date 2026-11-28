import bcrypt from "bcrypt";
import mongoose from "mongoose";
import User from "../models/User.js";
import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import Settlement from "../models/Settlement.js";
import BillSplit from "../models/BillSplit.js";

const isTransactionUnsupported = (error) =>
    error?.code === 20 ||
    error?.codeName === "IllegalOperation" ||
    /Transaction numbers are only allowed/i.test(error?.message || "");

/**
 * Executes all user data deletions and trip handovers.
 * Runs inside a MongoDB session when transactions are supported.
 */
const runAccountCleanup = async (userId, session = null) => {
    const opts = session ? { session } : {};

    // 1. GroupSplit cleanup (creator-owned)
    const ownedGroups = await Group.find(
        { createdBy: userId, type: "group" },
        "_id",
        opts,
    );
    const ownedGroupIds = ownedGroups.map((group) => group._id);

    if (ownedGroupIds.length > 0) {
        await Expense.deleteMany({ group: { $in: ownedGroupIds } }, opts);
        await Settlement.deleteMany({ group: { $in: ownedGroupIds } }, opts);
        await Group.deleteMany({ _id: { $in: ownedGroupIds } }, opts);
    }

    // 2. TripSplit cleanup (collaborative)
    const memberTrips = await Group.find(
        { type: "trip", "members.user": userId },
        null,
        opts,
    );

    for (const trip of memberTrips) {
        const userMember = trip.members.find(
            (member) => String(member.user) === String(userId),
        );
        const otherActiveMembers = trip.members.filter(
            (member) =>
                member.user &&
                !member.isDeleted &&
                String(member.user) !== String(userId),
        );

        if (otherActiveMembers.length === 0) {
            await Expense.deleteMany({ group: trip._id }, opts);
            await Settlement.deleteMany({ group: trip._id }, opts);
            await trip.deleteOne(opts);
            continue;
        }

        // Choose surviving admin or promote an eligible active member
        const existingOtherAdmin = otherActiveMembers.find(
            (member) => member.role === "admin",
        );
        const newAdmin = existingOtherAdmin || otherActiveMembers[0];

        if (userMember?.role === "admin" && !existingOtherAdmin) {
            newAdmin.role = "admin";
        }
        if (String(trip.createdBy) === String(userId)) {
            trip.createdBy = newAdmin.user;
        }

        // Anonymise departing member while preserving subdocument _id so
        // existing Expense/Settlement participant references stay valid.
        if (userMember) {
            userMember.name = "Deleted User";
            userMember.user = null;
            userMember.role = "member";
            userMember.isDeleted = true;
        }

        // Reassign required audit fields away from the deleted user
        await Expense.updateMany(
            { group: trip._id, createdBy: userId },
            { $set: { createdBy: newAdmin.user } },
            opts,
        );
        await Settlement.updateMany(
            { group: trip._id, recordedBy: userId },
            { $set: { recordedBy: newAdmin.user } },
            opts,
        );

        // Revoke active invitation so deleted user cannot rejoin via cached link
        trip.invitation = {
            tokenHash: undefined,
            tokenEncrypted: undefined,
            expiresAt: null,
            revokedAt: new Date(),
        };

        await trip.save(opts);
    }

    // 3. BillSplit cleanup
    await BillSplit.deleteMany({ createdBy: userId }, opts);

    // 4. Delete User profile
    await User.deleteOne({ _id: userId }, opts);
};

/**
 * DELETE /api/auth/account
 *
 * Permanently deletes the authenticated user's account and all associated data.
 * Requires the user's current password for confirmation.
 */
export const deleteAccount = async (req, res) => {
    const { password } = req.body;
    if (typeof password !== "string" || !password) {
        return res.status(400).json({ message: "Password is required" });
    }

    try {
        const userId = req.user._id;
        const user = await User.findById(userId).select("+password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Handle OAuth-only accounts safely (no local password)
        if (!user.password) {
            return res.status(400).json({
                message:
                    "Your account uses Google sign-in and cannot be deleted with a password. Please reauthenticate with Google or contact support.",
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: "Incorrect password" });
        }

        // Run cleanup in a MongoDB transaction if supported, otherwise fall back
        const session = await mongoose.startSession();
        try {
            await session.withTransaction(async () => {
                await runAccountCleanup(userId, session);
            });
        } catch (txError) {
            if (!isTransactionUnsupported(txError)) {
                throw txError;
            }
            await runAccountCleanup(userId, null);
        } finally {
            await session.endSession();
        }

        // Purge any other stored sessions for this user
        try {
            const sessionsCollection =
                mongoose.connection.db?.collection("sessions");
            if (sessionsCollection) {
                await sessionsCollection.deleteMany({
                    session: { $regex: String(userId) },
                });
            }
        } catch (sessionError) {
            console.error("Failed to purge additional sessions:", sessionError);
        }

        // Destroy current session and clear cookie with matching settings
        const cookieOptions = {
            path: "/",
            httpOnly: true,
            sameSite: "lax",
            secure: false,
        };

        req.logout((logoutError) => {
            if (logoutError) {
                console.error("Logout error during account deletion:", logoutError);
            }
            req.session.destroy((destroyError) => {
                res.clearCookie("connect.sid", cookieOptions);
                if (destroyError) {
                    console.error(
                        "Session destroy error during account deletion:",
                        destroyError,
                    );
                }
                return res.status(200).json({
                    message: "Account deleted successfully",
                });
            });
        });
    } catch (error) {
        console.error("Account deletion error:", error);
        return res.status(500).json({
            message: "Something went wrong while deleting your account",
        });
    }
};
