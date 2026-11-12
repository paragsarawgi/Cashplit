import express from "express";
const router = express.Router();
import isAuthenticated from "../middlewares/isAuthenticated.js";
import {
  updateSettlementStatus,
  getGroupSettlements,
  createSettlement
} from "../controllers/settlement.controller.js";
// PATCH /api/settlements/:settlementId/status
router.patch(
  "/:settlementId/status",
  isAuthenticated,
  updateSettlementStatus
);
// GET /api/settlements/group/:groupId
router.get(
  "/group/:groupId",
  isAuthenticated,
  getGroupSettlements
);
// POST /api/settlements
router.post("/", isAuthenticated, createSettlement);

export default router;