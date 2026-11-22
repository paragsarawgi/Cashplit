import BillSplit from "../models/BillSplit.js";
import Expense from "../models/Expense.js";
import Group from "../models/Group.js";

const toMs = (value) => {
  if (!value) return NaN;
  return new Date(value).getTime();
};

// Latest of: bumped-by-expense-hooks field (covers deletions), group edits, and the
// newest expense (backfills legacy groups). Invalid/missing values are ignored.
const resolveLastActivityAt = (...values) => {
  const timestamps = values.map(toMs).filter(Number.isFinite);
  return timestamps.length ? new Date(Math.max(...timestamps)).toISOString() : null;
};

export const getDashboard = async (req, res) => {
  try {
    const userId = req.user._id;
    const [billSplits, groups] = await Promise.all([
      BillSplit.find({ createdBy: userId })
        .select("title totalPaise splitMode participants createdAt updatedAt")
        .sort({ updatedAt: -1 })
        .lean(),
      Group.find({
        $or: [
          { createdBy: userId },
          { type: "trip", "members.user": userId },
        ],
      })
        .select("name type createdBy members createdAt updatedAt lastActivityAt")
        .sort({ updatedAt: -1 })
        .lean(),
    ]);

    const groupIds = groups.map((group) => group._id);
    const expenseTotals = groupIds.length
      ? await Expense.aggregate([
          { $match: { group: { $in: groupIds } } },
          {
            $group: {
              _id: "$group",
              totalPaise: { $sum: "$amountPaise" },
              expenseCount: { $sum: 1 },
              latestExpenseAt: { $max: "$updatedAt" },
            },
          },
        ])
      : [];
    const totalsByGroup = new Map(
      expenseTotals.map((total) => [String(total._id), total]),
    );

    const mapGroup = (group) => {
      const total = totalsByGroup.get(String(group._id));
      // Expose only what the dashboard needs. GroupSplit members have no `user`;
      // TripSplit members always do (enforced by the Group schema).
      const members = (group.members || []).map((member) => ({
        name: member.name,
        user: member.user ?? null,
        role: member.role,
      }));
      return {
        _id: group._id,
        name: group.name,
        type: group.type,
        createdBy: group.createdBy,
        members,
        memberCount: members.length,
        expenseCount: total?.expenseCount ?? 0,
        totalPaise: total?.totalPaise ?? 0,
        createdAt: group.createdAt,
        updatedAt: group.updatedAt,
        lastActivityAt: resolveLastActivityAt(
          group.lastActivityAt,
          group.updatedAt,
          total?.latestExpenseAt,
          group.createdAt,
        ),
      };
    };

    return res.status(200).json({
      // Lets the frontend's isTripAdmin() identify the current user.
      currentUserId: String(userId),
      billSplits,
      groups: groups.filter((group) => group.type === "group").map(mapGroup),
      trips: groups.filter((group) => group.type === "trip").map(mapGroup),
    });
  } catch (error) {
    console.error("Get dashboard error:", error);
    return res.status(500).json({
      message: "Something went wrong while fetching the dashboard",
    });
  }
};