import Expense from "../models/Expense.js";

const toMs = (value) => {
  if (!value) return NaN;
  return new Date(value).getTime();
};

/**
 * Adds a reliable `lastActivityAt` (ISO string) to GroupSplit/TripSplit records.
 * One aggregation for the whole list (no N+1). Pass lean() docs or Mongoose docs;
 * `_id`s must be ObjectIds (aggregate does not cast strings).
 */
export async function withLastActivity(groups) {
  if (!groups?.length) return groups || [];

  const latestExpenses = await Expense.aggregate([
    { $match: { group: { $in: groups.map((group) => group._id) } } },
    { $group: { _id: "$group", latestAt: { $max: "$updatedAt" } } },
  ]);
  const latestByGroupId = new Map(
    latestExpenses.map((row) => [String(row._id), row.latestAt])
  );

  return groups.map((group) => {
    const plain = typeof group.toObject === "function" ? group.toObject() : group;
    const candidates = [
      plain.lastActivityAt,        // bumped by expense hooks (covers deletions)
      plain.updatedAt,             // group edits, member changes
      latestByGroupId.get(String(plain._id)), // backfill for legacy groups
      plain.createdAt,
    ]
      .map(toMs)
      .filter(Number.isFinite);

    return {
      ...plain,
      lastActivityAt: candidates.length
        ? new Date(Math.max(...candidates)).toISOString()
        : null,
    };
  });
}