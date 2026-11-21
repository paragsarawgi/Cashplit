import express from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import {
  createBillSplit,
  getBillSplits,
  getBillSplitById,
  deleteBillSplit,
} from "../controllers/billSplit.controller.js";

const router = express.Router();

router.post("/", isAuthenticated, createBillSplit);
router.get("/", isAuthenticated, getBillSplits);
router.get("/:billSplitId", isAuthenticated, getBillSplitById);
router.delete("/:billSplitId", isAuthenticated, deleteBillSplit);

export default router;