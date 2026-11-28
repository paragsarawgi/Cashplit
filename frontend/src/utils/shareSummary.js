/**
 * Reusable share-summary utilities for BillSplit and GroupSplit.
 *
 * generateBillSplitSummary(...)  → plain-text summary for clipboard / native share
 * generateGroupSplitSummary(...) → plain-text summary for clipboard / native share
 * copyToClipboard(text)          → copies text, returns true/false
 * shareText(text, title)         → native Web Share API if available, else clipboard
 * sanitizeFilename(raw)          → filesystem-safe filename
 */

import { formatCurrency } from "./billCalculations.js";

const LINE = "─".repeat(36);

// ── BillSplit summary ───────────────────────────────────────────────────
export function generateBillSplitSummary({
  title,
  totalPaise,
  payer,
  participants,
  shares,
}) {
  const lines = [];
  lines.push(LINE);
  lines.push("CASHPLIT – BILLSPLIT");
  lines.push("");
  lines.push(title || "Untitled Bill");
  lines.push("");
  lines.push(`Total Expense: ${formatCurrency(totalPaise)}`);
  lines.push(`Total People: ${participants.length}`);

  if (payer) {
    lines.push(`Paid by: ${payer.name}`);
  }

  const sharesMap = new Map(
    shares.map((s) => [s.participantId, s.amountPaise]),
  );

  if (payer) {
    const obligations = participants
      .filter((p) => p.id !== payer.id)
      .map((p) => ({
        from: p.name,
        to: payer.name,
        amount: sharesMap.get(p.id) ?? 0,
      }))
      .filter((o) => o.amount > 0);

    if (obligations.length > 0) {
      lines.push("");
      lines.push("WHO NEEDS TO PAY WHOM");
      lines.push("");
      let totalOutstanding = 0;
      obligations.forEach((o) => {
        lines.push(`${o.from} → ${o.to}: ${formatCurrency(o.amount)}`);
        totalOutstanding += o.amount;
      });
      lines.push("");
      lines.push(`Total Outstanding: ${formatCurrency(totalOutstanding)}`);
    }
  } else {
    const nonZeroShares = participants.filter(
      (p) => (sharesMap.get(p.id) ?? 0) > 0,
    );
    if (nonZeroShares.length > 0) {
      lines.push("");
      lines.push("SHARES");
      lines.push("");
      nonZeroShares.forEach((p) => {
        lines.push(`${p.name}: ${formatCurrency(sharesMap.get(p.id) ?? 0)}`);
      });
    }
  }

  lines.push(LINE);
  return lines.join("\n");
}

// ── GroupSplit summary ──────────────────────────────────────────────────
export function generateGroupSplitSummary({
  title,
  description,
  totalPaise,
  balances,
  settlements,
}) {
  const lines = [];
  lines.push(LINE);
  lines.push("CASHPLIT – GROUPSPLIT");
  lines.push("");
  lines.push(title || "Untitled Group");

  if (description) {
    lines.push("");
    lines.push("Description:");
    lines.push(description);
  }

  lines.push("");
  lines.push(`Total Expense: ${formatCurrency(totalPaise)}`);
  lines.push(`Total People: ${balances.length}`);

  const payers = balances.filter((b) => b.totalPaid > 0);
  if (payers.length > 0) {
    lines.push("");
    lines.push("PAID BY");
    lines.push("");
    payers.forEach((b) => {
      lines.push(`${b.name}: ${formatCurrency(b.totalPaid)}`);
    });
  }

  if (settlements.length > 0) {
    lines.push("");
    lines.push("WHO NEEDS TO PAY WHOM");
    lines.push("");
    settlements.forEach((s) => {
      lines.push(`${s.from} → ${s.to}: ${formatCurrency(s.amountPaise)}`);
    });
  } else {
    lines.push("");
    lines.push("Everyone is settled up.");
  }

  lines.push(LINE);
  return lines.join("\n");
}

// ── TripSplit summary ─────────────────────────────────────────────────────
export function generateTripSplitSummary({
  title,
  members,
  totalPaise,
  settlements,
}) {
  const lines = [];
  lines.push(LINE);
  lines.push("CASHPLIT – TRIP SPLIT");
  lines.push("");
  lines.push(title || "Untitled Trip");
  lines.push("");
  lines.push(`Total Expense: ${formatCurrency(totalPaise)}`);
  lines.push(`Total People: ${members.length}`);
  lines.push("");

  const payers = members
    .map((m) => ({ name: m.name, totalPaid: m.totalPaidPaise ?? 0 }))
    .filter((m) => m.totalPaid > 0);

  if (payers.length > 0) {
    lines.push("PAID BY");
    lines.push("");
    payers.forEach((p) => {
      lines.push(`${p.name}: ${formatCurrency(p.totalPaid)}`);
    });
  }

  if (settlements.length > 0) {
    lines.push("");
    lines.push("WHO NEEDS TO PAY WHOM");
    lines.push("");
    settlements.forEach((s) => {
      lines.push(`${s.fromName} → ${s.toName}: ${formatCurrency(s.amountPaise)}`);
    });
    lines.push("");
    const totalOutstanding = settlements.reduce(
      (sum, s) => sum + s.amountPaise,
      0,
    );
    lines.push(`Total Outstanding: ${formatCurrency(totalOutstanding)}`);
  } else {
    lines.push("");
    lines.push("Everyone is settled up.");
  }

  lines.push(LINE);
  return lines.join("\n");
}

// ── Clipboard / Share ───────────────────────────────────────────────────
export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const success = document.execCommand("copy");
    document.body.removeChild(textarea);
    return success;
  } catch {
    return false;
  }
}

export async function shareText(text, title) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch (err) {
      if (err.name === "AbortError") return "cancelled";
    }
  }
  const copied = await copyToClipboard(text);
  return copied ? "copied" : "failed";
}

// ── Filename sanitization ───────────────────────────────────────────────
export function sanitizeFilename(raw) {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "cashplit";
}
