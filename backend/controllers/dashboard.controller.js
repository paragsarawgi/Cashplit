import BillSplit from "../models/BillSplit.js";
import Expense from "../models/Expense.js";
import Group from "../models/Group.js";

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
        .select("name type createdBy members createdAt updatedAt")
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
            },
          },
        ])
      : [];
    const totalsByGroup = new Map(
      expenseTotals.map((total) => [String(total._id), total]),
    );

    const mapGroup = (group) => {
      const total = totalsByGroup.get(String(group._id));
      return {
        _id: group._id,
        name: group.name,
        type: group.type,
        memberCount: group.members.length,
        expenseCount: total?.expenseCount ?? 0,
        totalPaise: total?.totalPaise ?? 0,
        createdAt: group.createdAt,
        updatedAt: group.updatedAt,
      };
    };

    return res.status(200).json({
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
