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