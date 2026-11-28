import mongoose from "mongoose";
import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import { calculateEqualSplit } from "../services/split.service.js";

export const createGroup = async (req, res) => {
    try {
        const { name, description, members = [], expenses = [] } = req.body;
        // 1. Validate group name
        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                message: "A valid group name is required",
            });
        }
        // 2. Validate description
        if (
            description !== undefined &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                message: "Description must be a string",
            });
        }
        // 3. Validate members array
        if (!Array.isArray(members)) {
            return res.status(400).json({
                message: "Members must be an array",
            });
        }
        if (!Array.isArray(expenses)) {
            return res.status(400).json({
                message: "Expenses must be an array",
            });
        }
        // 4. Validate each participant
        for (const member of members) {
            if (
                !member ||
                typeof member !== "object" ||
                typeof member.name !== "string" ||
                !member.name.trim()
            ) {
                return res.status(400).json({
                    message: "Every participant must have a valid name",
                });
            }
        }
        // 5. Get authenticated creator
        const creatorId = req.user._id;
        // 6. Construct participant records
        const groupMembers = [
            {
                name: req.user.username,
                user: null,
                role: "admin",
            },
            ...members.map((member) => ({
                name: member.name.trim(),
                user: null,
                role: "member",
            })),
        ];
        const memberNames = new Set(groupMembers.map((member) => member.name));
        if (memberNames.size !== groupMembers.length) {
            return res.status(400).json({
                message: "Participant names must be unique",
            });
        }
        for (const expense of expenses) {
            if (
                !expense ||
                typeof expense.description !== "string" ||
                !expense.description.trim() ||
                !Number.isSafeInteger(expense.amountPaise) ||
                expense.amountPaise <= 0 ||
                typeof expense.payer !== "string" ||
                !memberNames.has(expense.payer.trim())
            ) {
                return res.status(400).json({
                    message: "Every saved expense must have a valid amount, description, and payer",
                });
            }
        }
        // 7. Create GroupSplit document
        const group = await Group.create({
            name: name.trim(),
            description: description?.trim(),
            type: "group",
            createdBy: creatorId,
            members: groupMembers,
        });
        if (expenses.length > 0) {
            const participantIds = group.members.map((member) => member._id);
            await Expense.insertMany(
                expenses.map((expense) => ({
                    createdBy: creatorId,
                    group: group._id,
                    description: expense.description.trim(),
                    amountPaise: expense.amountPaise,
                    paidBy: group.members.find(
                        (member) => member.name === expense.payer.trim(),
                    )._id,
                    splitBetween: calculateEqualSplit(
                        expense.amountPaise,
                        participantIds,
                    ),
                })),
            );
        }
        // 8. Send response
        return res.status(201).json({
            message: "Group created successfully",
            group,
        });
    } catch (error) {
        console.error("Create group error:", error);
        return res.status(500).json({
            message: "Something went wrong while creating the group",
        });
    }
};
export const getGroups = async (req, res) => {
    try {
        const groups = await Group.find({
            createdBy: req.user._id,
            type: "group"
        }).sort({ updatedAt: -1 });

        return res.status(200).json({
            message: "Groups fetched successfully",
            groups
        });
    } catch (error) {
        console.error("Get groups error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching groups"
        });
    }
};

export const getGroupById = async (req, res) => {
    try {
        const { groupId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(groupId)) {
            return res.status(400).json({ message: "Invalid group ID" });
        }

        const group = await Group.findOne({
            _id: groupId,
            createdBy: req.user._id,
            type: "group",
        }).lean();
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        const expenses = await Expense.find({ group: group._id })
            .sort({ createdAt: 1 })
            .lean();
        return res.status(200).json({ group, expenses });
    } catch (error) {
        console.error("Get group error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching the group",
        });
    }
};
export const deleteGroup = async (req, res, next) => {
  try {
    const { groupId } = req.params;

    // Only the user who created this GroupSplit can delete it
    const group = await Group.findOne({
      _id: groupId,
      createdBy: req.user._id,
      type: "group",
    });

    if (!group) {
      return res.status(404).json({
        message: "GroupSplit not found or you are not authorized to delete it.",
      });
    }

    // Delete expenses associated with this group
    await Expense.deleteMany({ group: group._id });

    // Delete the group itself
    await group.deleteOne();

    return res.status(200).json({
      message: "GroupSplit deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

export const updateGroup = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const { name, description, members = [], expenses = [] } = req.body;

    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      return res.status(400).json({ message: "Invalid group ID" });
    }

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "A valid group name is required" });
    }
    if (description !== undefined && typeof description !== "string") {
      return res.status(400).json({ message: "Description must be a string" });
    }
    if (!Array.isArray(members) || !Array.isArray(expenses)) {
      return res.status(400).json({ message: "Members and expenses must be arrays" });
    }

    const group = await Group.findOne({
      _id: groupId,
      createdBy: req.user._id,
      type: "group",
    });
    if (!group) {
      return res.status(404).json({
        message: "GroupSplit not found or you are not authorized to update it.",
      });
    }

    const groupMembers = [
      { name: req.user.username, user: null, role: "admin" },
      ...members.map((member) => ({ name: member.name.trim(), user: null, role: "member" })),
    ];
    const memberNames = new Set(groupMembers.map((member) => member.name));
    if (memberNames.size !== groupMembers.length) {
      return res.status(400).json({ message: "Participant names must be unique" });
    }

    for (const expense of expenses) {
      if (
        !expense ||
        typeof expense.description !== "string" ||
        !expense.description.trim() ||
        !Number.isSafeInteger(expense.amountPaise) ||
        expense.amountPaise <= 0 ||
        typeof expense.payer !== "string" ||
        !memberNames.has(expense.payer.trim())
      ) {
        return res.status(400).json({
          message: "Every saved expense must have a valid amount, description, and payer",
        });
      }
    }

    group.name = name.trim();
    group.description = description?.trim();
    group.members = groupMembers;
    await group.save();

    const participantIds = group.members.map((member) => member._id);
    await Expense.deleteMany({ group: group._id });
    if (expenses.length > 0) {
      await Expense.insertMany(
        expenses.map((expense) => ({
          createdBy: req.user._id,
          group: group._id,
          description: expense.description.trim(),
          amountPaise: expense.amountPaise,
          paidBy: group.members.find(
            (member) => member.name === expense.payer.trim()
          )._id,
          splitBetween: calculateEqualSplit(expense.amountPaise, participantIds),
        }))
      );
    }

    return res.status(200).json({
      message: "GroupSplit updated successfully",
      group,
    });
  } catch (error) {
    console.error("Update group error:", error);
    return res.status(500).json({
      message: "Something went wrong while updating this GroupSplit",
    });
  }
};