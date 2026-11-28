import crypto from "crypto";
import mongoose from "mongoose";
import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import Settlement from "../models/Settlement.js";
import { calculateEqualSplit } from "../services/split.service.js";

const tokenHash = (token) => crypto.createHash("sha256").update(token).digest("hex");
const invitationKey = () => crypto.createHash("sha256").update(process.env.INVITATION_ENCRYPTION_KEY || process.env.SESSION_SECRET || "cashplit-development-invitation-key").digest();
const encryptToken = (value) => {
    const iv = crypto.randomBytes(12); const cipher = crypto.createCipheriv("aes-256-gcm", invitationKey(), iv);
    const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
    return `${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${encrypted.toString("base64url")}`;
};
const decryptToken = (value) => {
    const [iv, tag, encrypted] = value.split("."); const decipher = crypto.createDecipheriv("aes-256-gcm", invitationKey(), Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url")); return Buffer.concat([decipher.update(Buffer.from(encrypted, "base64url")), decipher.final()]).toString("utf8");
};
const JOIN_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = () => Array.from({ length: 16 }, () => JOIN_CODE_ALPHABET[crypto.randomInt(JOIN_CODE_ALPHABET.length)]).join("");
const token = () => crypto.randomBytes(32).toString("base64url");
const publicTrip = (trip) => ({
    _id: trip._id, name: trip.name, destination: trip.destination, description: trip.description,
    startDate: trip.startDate, endDate: trip.endDate, members: trip.members, createdBy: trip.createdBy,
    type: trip.type, createdAt: trip.createdAt, updatedAt: trip.updatedAt,
});
const membership = (trip, userId) => trip.members.find((member) => String(member.user?._id || member.user) === String(userId));
const inviteUrl = (req, invitationToken) => {
    const base = process.env.FRONTEND_BASE_URL || req.get("origin") || `${req.protocol}://${req.get("host")}`;
    return `${base.replace(/\/$/, "")}/trips/join/${invitationToken}`;
};

export const createTrip = async (req, res, next) => {
    try {
        const { name, destination, description, startDate, endDate } = req.body;
        if (typeof name !== "string" || !name.trim()) return res.status(400).json({ message: "A trip name is required" });
        if (startDate && !Number.isFinite(Date.parse(startDate)) || endDate && !Number.isFinite(Date.parse(endDate))) return res.status(400).json({ message: "Trip dates are invalid" });
        if (startDate && endDate && new Date(endDate) < new Date(startDate)) return res.status(400).json({ message: "End date cannot be before start date" });
        let joinCode = code();
        while (await Group.exists({ joinCode })) joinCode = code();
        const invitationToken = token();
        const defaultStart = new Date();
        const defaultEnd = new Date(defaultStart);
        defaultEnd.setMonth(defaultEnd.getMonth() + 1);
        const trip = await Group.create({
            name: name.trim(), destination: typeof destination === "string" ? destination.trim() : undefined,
            description: typeof description === "string" ? description.trim() : undefined,
            startDate: startDate || defaultStart, endDate: endDate || defaultEnd, type: "trip", createdBy: req.user._id,
            joinCode, invitation: { tokenHash: tokenHash(invitationToken), tokenEncrypted: encryptToken(invitationToken) },
            members: [{ name: req.user.username, user: req.user._id, role: "admin" }],
        });
        res.status(201).json({ message: "Trip created successfully", trip: publicTrip(trip), joinCode, invitationUrl: inviteUrl(req, invitationToken) });
    } catch (error) { next(error); }
};

export const getTrips = async (req, res, next) => {
    try {
        const trips = await Group.find({ type: "trip", "members.user": req.user._id }).sort({ updatedAt: -1 }).lean();
        res.json({ trips: trips.map((trip) => ({ ...publicTrip(trip), role: membership(trip, req.user._id)?.role })) });
    } catch (error) { next(error); }
};

export const getTrip = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.tripId)) return res.status(400).json({ message: "Invalid trip ID" });
        const trip = await Group.findOne({ _id: req.params.tripId, type: "trip", "members.user": req.user._id }).populate("members.user", "username avatar").lean();
        if (!trip) return res.status(404).json({ message: "Trip not found" });
        res.json({ trip: { ...publicTrip(trip), role: membership(trip, req.user._id)?.role } });
    } catch (error) { next(error); }
};

export const previewInvitation = async (req, res, next) => {
    try {
        const trip = await Group.findOne({ type: "trip", "invitation.tokenHash": tokenHash(req.params.token) }).lean();
        if (!trip || trip.invitation?.revokedAt || (trip.invitation?.expiresAt && trip.invitation.expiresAt < new Date())) return res.status(404).json({ message: "This invitation is invalid, expired, or revoked" });
        res.json({ trip: { name: trip.name, destination: trip.destination, startDate: trip.startDate, endDate: trip.endDate, memberCount: trip.members.length } });
    } catch (error) { next(error); }
};

export const joinTrip = async (req, res, next) => {
    try {
        const { invitationToken, joinCode } = req.body;
        if (typeof invitationToken !== "string" && typeof joinCode !== "string") return res.status(400).json({ message: "Invitation token or joining code is required" });
        const query = typeof invitationToken === "string" ? { "invitation.tokenHash": tokenHash(invitationToken) } : { joinCode: joinCode.trim().toUpperCase() };
        const trip = await Group.findOne({ ...query, type: "trip" }).select("+invitation.tokenHash");
        if (!trip || trip.invitation?.revokedAt || (trip.invitation?.expiresAt && trip.invitation.expiresAt < new Date())) return res.status(404).json({ message: "This invitation is invalid, expired, or revoked" });
        const joinedTrip = await Group.findOneAndUpdate(
            { _id: trip._id, "members.user": { $ne: req.user._id } },
            { $push: { members: { name: req.user.username, user: req.user._id, role: "member" } } },
            { returnDocument: "after" },
        );
        // A newly joined member shares existing trip expenses per the product
        // rule (new members split existing expenses). Persist this in the
        // database so balances/settlements are consistent after refresh.
        if (joinedTrip) {
            try {
                const memberIds = joinedTrip.members.map((member) =>
                    String(member._id),
                );
                const expenses = await Expense.find({ group: trip._id });
                for (const expense of expenses) {
                    try {
                        const splits = calculateEqualSplit(
                            expense.amountPaise,
                            memberIds,
                        );
                        expense.splitBetween = splits;
                        await expense.save();
                    } catch (splitError) {
                        // Keep the existing split for expenses too small to
                        // divide among every member; never fail a join over this.
                        console.error(
                            "Skipping split recalculation for expense",
                            expense._id,
                            splitError.message,
                        );
                    }
                }
            } catch (recalcError) {
                console.error(
                    "Failed to recalculate expense splits after join:",
                    recalcError.message,
                );
            }
        }
        res.json({ message: joinedTrip ? "You joined the trip" : "You are already a member of this trip", alreadyMember: !joinedTrip, trip: publicTrip(joinedTrip || trip) });
    } catch (error) { next(error); }
};

export const refreshInvitation = async (req, res, next) => {
    try {
        const trip = await Group.findOne({ _id: req.params.tripId, type: "trip" });
        if (!trip) return res.status(404).json({ message: "Trip not found" });
        if (membership(trip, req.user._id)?.role !== "admin") return res.status(403).json({ message: "Only the trip admin can manage invitations" });
        const invitationToken = token(); trip.invitation = { tokenHash: tokenHash(invitationToken), tokenEncrypted: encryptToken(invitationToken), expiresAt: null, revokedAt: null }; await trip.save();
        res.json({ joinCode: trip.joinCode, invitationUrl: inviteUrl(req, invitationToken) });
    } catch (error) { next(error); }
};

export const getInvitation = async (req, res, next) => {
    try {
        const trip = await Group.findOne({ _id: req.params.tripId, type: "trip" }).select("+invitation.tokenEncrypted");
        if (!trip) return res.status(404).json({ message: "Trip not found" });
        if (membership(trip, req.user._id)?.role !== "admin") return res.status(403).json({ message: "Only the trip admin can view invitation information" });
        if (trip.invitation?.revokedAt || (trip.invitation?.expiresAt && trip.invitation.expiresAt < new Date())) return res.status(410).json({ message: "This invitation is no longer active" });
        // Legacy invitations only stored a one-way hash. Rotate those once so
        // admins can see a valid link without exposing stored plaintext.
        if (!trip.invitation?.tokenEncrypted) {
            const rotatedToken = token();
            trip.invitation.tokenHash = tokenHash(rotatedToken);
            trip.invitation.tokenEncrypted = encryptToken(rotatedToken);
            await trip.save();
        }
        const invitationToken = decryptToken(trip.invitation.tokenEncrypted);
        res.json({ joinCode: trip.joinCode, invitationUrl: inviteUrl(req, invitationToken) });
    } catch (error) { next(error); }
};

export const revokeInvitation = async (req, res, next) => {
    try {
        const trip = await Group.findOne({ _id: req.params.tripId, type: "trip" });
        if (!trip) return res.status(404).json({ message: "Trip not found" });
        if (membership(trip, req.user._id)?.role !== "admin") return res.status(403).json({ message: "Only the trip admin can manage invitations" });
        trip.invitation.revokedAt = new Date(); await trip.save(); res.json({ message: "Invitation revoked" });
    } catch (error) { next(error); }
};

const findAdminTrip = async (tripId, userId) => {
    if (!mongoose.Types.ObjectId.isValid(tripId)) return null;
    const trip = await Group.findOne({ _id: tripId, type: "trip" });
    return membership(trip || { members: [] }, userId)?.role === "admin" ? trip : null;
};

export const updateTrip = async (req, res, next) => {
    try {
        const trip = await findAdminTrip(req.params.tripId, req.user._id);
        if (!trip) return res.status(403).json({ message: "Only the trip admin can edit this trip" });
        const { name, description, startDate, endDate } = req.body;
        if (typeof name !== "string" || !name.trim()) return res.status(400).json({ message: "A trip name is required" });
        if (description !== undefined && typeof description !== "string") return res.status(400).json({ message: "Description must be a string" });
        if (startDate && !Number.isFinite(Date.parse(startDate)) || endDate && !Number.isFinite(Date.parse(endDate))) return res.status(400).json({ message: "Trip dates are invalid" });
        if (startDate && endDate && new Date(endDate) < new Date(startDate)) return res.status(400).json({ message: "End date cannot be before start date" });
        trip.name = name.trim(); trip.description = description?.trim(); trip.startDate = startDate || trip.startDate; trip.endDate = endDate || trip.endDate;
        await trip.save(); res.json({ message: "Trip settings saved", trip: publicTrip(trip) });
    } catch (error) { next(error); }
};

export const removeTripMember = async (req, res, next) => {
    try {
        const trip = await findAdminTrip(req.params.tripId, req.user._id);
        if (!trip) return res.status(403).json({ message: "Only the trip admin can manage members" });
        const member = trip.members.id(req.params.memberId);
        if (!member) return res.status(404).json({ message: "Member not found" });
        if (member.role === "admin") return res.status(400).json({ message: "The trip admin cannot be removed" });

        const removedMemberId = String(member._id);
        const remainingMembers = trip.members.filter(
            (m) => String(m._id) !== removedMemberId,
        );
        if (remainingMembers.length === 0) {
            return res.status(400).json({ message: "Cannot remove the only remaining member" });
        }
        // Reassume expenses paid by the removed member so no expense is left
        // with an orphaned payer. The surviving admin (or first member) takes them over.
        const newPayer = remainingMembers[0];

        // Remove the member from the trip while preserving historical records elsewhere.
        member.deleteOne();

        // Recalculate every expense in the trip so the removed member no longer
        // appears in split records and their share is redistributed.
        const expenses = await Expense.find({ group: trip._id });
        for (const expense of expenses) {
            let modified = false;
            if (String(expense.paidBy) === removedMemberId) {
                expense.paidBy = newPayer._id;
                modified = true;
            }
            const remainingParticipantIds = expense.splitBetween
                .map((split) => String(split.participant))
                .filter((id) => id !== removedMemberId);
            const removedFromSplit =
                remainingParticipantIds.length !== expense.splitBetween.length;
            if (removedFromSplit) {
                modified = true;
                let newSplits;
                if (remainingParticipantIds.length === 0) {
                    // Removed member was the only participant; transfer the
                    // whole expense to the member assuming it.
                    newSplits = [{ participant: newPayer._id, sharePaise: expense.amountPaise }];
                } else {
                    try {
                        const calc = calculateEqualSplit(
                            expense.amountPaise,
                            remainingParticipantIds,
                        );
                        newSplits = calc.map((split) => ({
                            participant: split.participant,
                            sharePaise: split.sharePaise,
                        }));
                    } catch {
                        // Amount too small to split among remaining members;
                        // assign the full amount to the member assuming it.
                        newSplits = [{ participant: newPayer._id, sharePaise: expense.amountPaise }];
                    }
                }
                expense.splitBetween = newSplits;
            }
            if (modified) await expense.save();
        }

        // Remove stale settlement references involving the removed member so
        // they no longer appear in the active trip's balances.
        await Settlement.deleteMany({
            group: trip._id,
            $or: [{ from: removedMemberId }, { to: removedMemberId }],
        });

        await trip.save();
        res.json({ message: "Member removed and trip expenses recalculated" });
    } catch (error) { next(error); }
};

export const deleteTrip = async (req, res, next) => {
    try {
        const trip = await findAdminTrip(req.params.tripId, req.user._id);
        if (!trip) return res.status(403).json({ message: "Only the trip admin can delete this trip" });
        await Promise.all([
            Expense.deleteMany({ group: trip._id }),
            Settlement.deleteMany({ group: trip._id }),
            trip.deleteOne(),
        ]);
        res.json({ message: "Trip deleted" });
    } catch (error) { next(error); }
};
