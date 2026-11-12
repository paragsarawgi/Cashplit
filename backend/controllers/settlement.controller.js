import * as settlementService from "../services/settlement.service.js";
// PATCH /api/settlements/:settlementId/status
export const updateSettlementStatus = async (req, res, next) => {
  try {
    const { settlementId } = req.params;
    const userId = req.user._id;
    const { status } = req.body;
    const updatedSettlement =
      await settlementService.updateSettlementStatus(
        settlementId,
        userId,
        status
      );
    return res.status(200).json({
      success: true,
      message: "Settlement status updated successfully.",
      data: updatedSettlement,
    });
  } catch (error) {
    next(error);
  }
};