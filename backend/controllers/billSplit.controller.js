import mongoose from "mongoose";
import BillSplit from "../models/BillSplit.js";

const isSafePaise = (value, allowZero = false) =>
  Number.isSafeInteger(value) && (allowZero ? value >= 0 : value > 0);

const validateBillSplit = ({
  title,
  splitMode,
  totalPaise,
  expenses,
  participants,
}) => {
  if (typeof title !== "string" || !title.trim()) {
    return "A valid BillSplit title is required";
  }
  if (!["equal", "custom"].includes(splitMode)) {
    return "Split mode must be equal or custom";
  }
  if (!isSafePaise(totalPaise) || !Array.isArray(expenses) || !expenses.length) {
    return "A valid total and at least one expense are required";
  }
  if (!Array.isArray(participants) || !participants.length) {
    return "At least one participant is required";
  }

  for (const expense of expenses) {
    if (
      !expense ||
      typeof expense.description !== "string" ||
      !expense.description.trim() ||
      !isSafePaise(expense.amountPaise)
    ) {
      return "Every expense must have a description and valid amount";
    }
  }

  for (const participant of participants) {
    if (
      !participant ||
      typeof participant.name !== "string" ||
      !participant.name.trim() ||
      !isSafePaise(participant.sharePaise, true)
    ) {
      return "Every participant must have a valid name and share";
    }
  }

  const participantTotal = participants.reduce(
    (total, participant) => total + participant.sharePaise,
    0,
  );
  const expenseTotal = expenses.reduce(
    (total, expense) => total + expense.amountPaise,
    0,
  );

  if (expenseTotal !== totalPaise || participantTotal !== totalPaise) {
    return "BillSplit amounts do not balance";
  }

  return null;
};

export const createBillSplit = async (req, res) => {
  try {
    const {
      title = "Saved BillSplit",
      splitMode,
      totalPaise,
      expenses,
      participants,
    } = req.body;
    const validationError = validateBillSplit({
      title,
      splitMode,
      totalPaise,
      expenses,
      participants,
    });

    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const billSplit = await BillSplit.create({
      createdBy: req.user._id,
      title: title.trim(),
      splitMode,
      totalPaise,
      expenses: expenses.map((expense) => ({
        description: expense.description.trim(),
        amountPaise: expense.amountPaise,
      })),
      participants: participants.map((participant) => ({
        name: participant.name.trim(),
        sharePaise: participant.sharePaise,
      })),
    });

    return res.status(201).json({
      message: "BillSplit saved successfully",
      billSplit,
    });
  } catch (error) {
    console.error("Create BillSplit error:", error);
    return res.status(500).json({
      message: "Something went wrong while saving this BillSplit",
    });
  }
};

export const getBillSplits = async (req, res) => {
  try {
    const billSplits = await BillSplit.find({ createdBy: req.user._id })
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({ billSplits });
  } catch (error) {
    console.error("Get BillSplits error:", error);
    return res.status(500).json({
      message: "Something went wrong while fetching saved BillSplits",
    });
  }
};

export const getBillSplitById = async (req, res) => {
  try {
    const { billSplitId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(billSplitId)) {
      return res.status(400).json({ message: "Invalid BillSplit ID" });
    }

    const billSplit = await BillSplit.findOne({
      _id: billSplitId,
      createdBy: req.user._id,
    }).lean();

    if (!billSplit) {
      return res.status(404).json({ message: "BillSplit not found" });
    }

    return res.status(200).json({ billSplit });
  } catch (error) {
    console.error("Get BillSplit error:", error);
    return res.status(500).json({
      message: "Something went wrong while fetching this BillSplit",
    });
  }
};
export const deleteBillSplit = async (req, res, next) => {
  try {
    const { billSplitId } = req.params;

    const billSplit = await BillSplit.findOneAndDelete({
      _id: billSplitId,
      createdBy: req.user._id,
    });

    if (!billSplit) {
      return res.status(404).json({
        message: "BillSplit not found or you are not authorized to delete it.",
      });
    }

    return res.status(200).json({
      message: "BillSplit deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

export const updateBillSplit = async (req, res) => {
  try {
    const { billSplitId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(billSplitId)) {
      return res.status(400).json({ message: "Invalid BillSplit ID" });
    }
    const { title, splitMode, totalPaise, expenses, participants } = req.body;
    const validationError = validateBillSplit({
      title,
      splitMode,
      totalPaise,
      expenses,
      participants,
    });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const billSplit = await BillSplit.findOne({
      _id: billSplitId,
      createdBy: req.user._id,
    });

    if (!billSplit) {
      return res.status(404).json({
        message: "BillSplit not found or you are not authorized to update it.",
      });
    }

    billSplit.title = title.trim();
    billSplit.splitMode = splitMode;
    billSplit.totalPaise = totalPaise;
    billSplit.expenses = expenses.map((expense) => ({
      description: expense.description.trim(),
      amountPaise: expense.amountPaise,
    }));
    billSplit.participants = participants.map((participant) => ({
      name: participant.name.trim(),
      sharePaise: participant.sharePaise,
    }));

    await billSplit.save();

    return res.status(200).json({
      message: "BillSplit updated successfully",
      billSplit,
    });
  } catch (error) {
    console.error("Update BillSplit error:", error);
    return res.status(500).json({
      message: "Something went wrong while updating this BillSplit",
    });
  }
};
