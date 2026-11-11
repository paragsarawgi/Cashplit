import mongoose from "mongoose";
import Group from "./models/Group.js";
async function runTests() {
    const creatorId = new mongoose.Types.ObjectId();
    const userId = new mongoose.Types.ObjectId();
    // Test 1: Valid GroupSplit
    const validGroup = new Group({
        name: "Weekend Expenses",
        type: "group",
        createdBy: creatorId,
        members: [
            { name: "Creator", role: "admin", user: null },
            { name: "Alex", role: "member", user: null },
        ],
    });
    await validGroup.validate();
    console.log("Test 1 passed: Valid GroupSplit");
    // Test 2: Valid TripSplit
    const validTrip = new Group({
        name: "Goa Trip",
        type: "trip",
        createdBy: creatorId,
        members: [
            { name: "Creator", role: "admin", user: creatorId },
            { name: "Alex", role: "member", user: userId },
        ],
    });
    await validTrip.validate();
    console.log("Test 2 passed: Valid TripSplit");
    // Test 3: Invalid GroupSplit
    const invalidGroup = new Group({
        name: "Invalid Group",
        type: "group",
        createdBy: creatorId,
        members: [
            { name: "Alex", user: userId },
        ],
    });
    try {
        await invalidGroup.validate();
        console.error("Test 3 failed: Invalid GroupSplit was accepted");
    } catch (error) {
        console.log("Test 3 passed: GroupSplit rejected a User reference");
    }
    // Test 4: Invalid TripSplit
    const invalidTrip = new Group({
        name: "Invalid Trip",
        type: "trip",
        createdBy: creatorId,
        members: [
            { name: "Alex", user: null },
        ],
    });
    try {
        await invalidTrip.validate();
        console.error("Test 4 failed: Invalid TripSplit was accepted");
    } catch (error) {
        console.log("Test 4 passed: TripSplit rejected a guest participant");
    }
    // Test 5: Participant subdocument IDs
    console.log(
        "Participant IDs:",
        validGroup.members.map(member => member._id.toString())
    );
}
runTests().catch(console.error);
