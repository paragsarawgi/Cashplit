import express from "express";
const router = express.Router();
import isAuthenticated from "../middlewares/isAuthenticated.js";
import {
  updateSettlementStatus,
} from "../controllers/settlement.controller.js";
// PATCH /api/settlements/:settlementId/status
router.patch(
  "/:settlementId/status",
  isAuthenticated,
  updateSettlementStatus
);

export default router;