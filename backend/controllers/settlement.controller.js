import { updateSettlementStatus } from "../services/settlement.service";
// PATCH /api/settlements/:settlementId/status
export const updateSettlementStatus = async (req, res, next) => {
  try {
    // 1. Extract data from the request
    const { settlementId } = req.params;
    const userId = req.user._id;
    const { status } = req.body;
    // 2. Delegate business logic to the service
    const updatedSettlement =
      await settlementService.updateSettlementStatus(
        settlementId,
        userId,
        status
      );
    // 3. Send successful response
    return res.status(200).json({
      success: true,
      message: "Settlement status updated successfully.",
      data: updatedSettlement,
    });
  } catch (error) {
    // 4. Forward errors to the global error handler
    next(error);
  }
};