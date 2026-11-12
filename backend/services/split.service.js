import mongoose from "mongoose";
export const calculateEqualSplit = (amountPaise, participantIds) => {
    // Validate the total amount
    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
        throw new Error("Amount must be a positive integer in paise");
    }
    // Validate the participants
    if (!Array.isArray(participantIds) || participantIds.length === 0) {
        throw new Error("At least one participant is required");
    }
    // Prevent the same participant from appearing more than once
    const uniqueIds = new Set(participantIds.map(id => String(id)));
    if (uniqueIds.size !== participantIds.length) {
        throw new Error("Duplicate participants are not allowed");
    }
    // Every participant must receive at least 1 paise
    if (amountPaise < participantIds.length) {
        throw new Error("Amount is too small to split among these participants");
    }
    // Calculate the base share and remainder
    const baseShare = Math.floor(amountPaise / participantIds.length);
    const remainder = amountPaise % participantIds.length;
    // Distribute the remainder one paise at a time
    return participantIds.map((participant, index) => ({
        participant,
        sharePaise: baseShare + (index < remainder ? 1 : 0)
    }));
};
export const calculateCustomSplit = (amountPaise, splitBetween) => {
    // Validate the total amount
    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
        throw new Error("Amount must be a positive integer in paise");
    }
    // Validate the participants
    if (!Array.isArray(splitBetween) || splitBetween.length === 0) {
        throw new Error("At least one participant is required");
    }
    // Validate each participant's share
    const isValid = splitBetween.every(item => {
        return (
            item &&
            typeof item === "object" &&
            mongoose.Types.ObjectId.isValid(item.participant) &&
            Number.isSafeInteger(item.sharePaise) &&
            item.sharePaise > 0
        );
    });
    if (!isValid) {
        throw new Error("Invalid participant share data");
    }
    // Prevent duplicate participants
    const uniqueIds = new Set(
        splitBetween.map(item => String(item.participant))
    );
    if (uniqueIds.size !== splitBetween.length) {
        throw new Error("Duplicate participants are not allowed");
    }
    // total share should be safe integer and equal to amountPaise
    const totalShares = splitBetween.reduce((total, item) => {
        return total + item.sharePaise;
    }, 0);
    if (!Number.isSafeInteger(totalShares) || totalShares !== amountPaise) {
        throw new Error("Total shares must equal the total amount");
    }
    // return the validated splitBetween array
    return splitBetween;
};