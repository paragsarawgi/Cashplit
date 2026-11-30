import { useRef, useState, useCallback } from "react";
import ShareRounded from "@mui/icons-material/ShareRounded";
import DownloadRounded from "@mui/icons-material/DownloadRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { formatCurrency } from "../utils/billCalculations";
import {
  generateBillSplitSummary,
  copyToClipboard,
  shareText,
  sanitizeFilename,
} from "../utils/shareSummary";
import {
  downloadElementAsPng,
  shareElementAsPng,
} from "../utils/saveImage";
import "./ShareSaveButtons.css";

function BillSplitShareSave({
  title,
  defaultTitle,
  totalPaise,
  participants,
  shares,
  allocationValid,
}) {
  const captureRef = useRef(null);
  const [shareStatus, setShareStatus] = useState("");
  const [pngShareStatus, setPngShareStatus] = useState("");
  const [manualCopyText, setManualCopyText] = useState("");
  const [isSharingPng, setIsSharingPng] = useState(false);
  const [isSavingImage, setIsSavingImage] = useState(false);

  const payer = participants.find((p) => p.isCreator);
  const effectiveTitle = title.trim() || defaultTitle;

  const sharesMap = new Map(
    shares.map((s) => [s.participantId, s.amountPaise]),
  );

  const buildSummary = useCallback(
    () =>
      generateBillSplitSummary({
        title: effectiveTitle,
        totalPaise,
        payer,
        participants,
        shares,
      }),
    [effectiveTitle, totalPaise, payer, participants, shares],
  );

  const handleCopySummary = useCallback(async () => {
    const summary = buildSummary();
    const copied = await copyToClipboard(summary);
    if (copied) {
      setShareStatus("copied");
      setManualCopyText("");
      setTimeout(() => setShareStatus(""), 2500);
      return;
    }

    const result = await shareText(summary, `Cashplit – ${effectiveTitle}`);
    if (result === "shared") {
      setShareStatus("shared");
      setManualCopyText("");
      setTimeout(() => setShareStatus(""), 2500);
    } else if (result !== "cancelled") {
      setManualCopyText(summary);
    }
  }, [buildSummary, effectiveTitle]);

  const handleShareAsPng = useCallback(async () => {
    if (!captureRef.current) return;
    setIsSharingPng(true);
    try {
      const filename = `cashplit-billsplit-${sanitizeFilename(effectiveTitle)}`;
      const result = await shareElementAsPng(
        captureRef.current,
        filename,
        `Cashplit – ${effectiveTitle}`,
      );
      if (result === "shared" || result === "copied-png" || result === "downloaded") {
        setPngShareStatus(result);
        setTimeout(() => setPngShareStatus(""), 2500);
      }
    } catch (err) {
      console.error("Share as PNG failed:", err);
    } finally {
      setIsSharingPng(false);
    }
  }, [effectiveTitle]);

  const handleSave = useCallback(async () => {
    if (!captureRef.current) return;
    setIsSavingImage(true);
    try {
      const filename = `cashplit-billsplit-${sanitizeFilename(effectiveTitle)}`;
      await downloadElementAsPng(captureRef.current, filename);
    } catch (err) {
      console.error("Image save failed:", err);
    } finally {
      setIsSavingImage(false);
    }
  }, [effectiveTitle]);

  if (!allocationValid) return null;

  const obligations = payer
    ? participants
        .filter((p) => p.id !== payer.id && (sharesMap.get(p.id) ?? 0) > 0)
        .map((p) => ({
          from: p.name,
          to: payer.name,
          amount: sharesMap.get(p.id) ?? 0,
        }))
    : [];

  const totalOutstanding = obligations.reduce((sum, o) => sum + o.amount, 0);

  return (
    <div className="share-save-section">
      <div className="share-save-buttons">
        <button
          className="share-save-btn share-btn"
          onClick={handleCopySummary}
          type="button"
          title="Copy summary to clipboard"
        >
          {shareStatus === "copied" ? (
            <>
              <CheckCircleRounded /> Copied!
            </>
          ) : shareStatus === "shared" ? (
            <>
              <CheckCircleRounded /> Shared!
            </>
          ) : (
            <>
              <ContentCopyRounded /> Copy summary
            </>
          )}
        </button>
        <button
          className="share-save-btn share-btn"
          onClick={handleShareAsPng}
          disabled={isSharingPng}
          type="button"
          title="Copy PNG and share via device"
        >
          {pngShareStatus === "shared" ? (
            <>
              <CheckCircleRounded /> Shared!
            </>
          ) : pngShareStatus === "copied-png" ? (
            <>
              <CheckCircleRounded /> PNG Copied!
            </>
          ) : (
            <>
              <ShareRounded /> {isSharingPng ? "Preparing..." : "Share as PNG"}
            </>
          )}
        </button>
        <button
          className="share-save-btn save-btn"
          onClick={handleSave}
          disabled={isSavingImage}
          type="button"
          title="Save as PNG image"
        >
          <DownloadRounded />
          {isSavingImage ? "Saving..." : "Save"}
        </button>
      </div>

      {manualCopyText && (
        <div className="manual-copy-fallback">
          <div className="manual-copy-fallback__header">
            <span>Copy summary manually:</span>
            <button
              type="button"
              onClick={() => setManualCopyText("")}
              aria-label="Close manual copy"
            >
              <CloseRounded />
            </button>
          </div>
          <textarea
            readOnly
            rows={6}
            value={manualCopyText}
            onFocus={(e) => e.target.select()}
          />
        </div>
      )}

      {/* Hidden capture element for PNG generation */}
      <div
        style={{
          position: "absolute",
          left: "-9999px",
          top: 0,
          pointerEvents: "none",
        }}
        aria-hidden="true"
      >
        <div ref={captureRef} className="capture-card capture-card--bill">
          <div className="capture-brand">CASHPLIT</div>
          <div className="capture-type">BILLSPLIT</div>
          <h3 className="capture-title">{effectiveTitle}</h3>
          <div className="capture-total">
            <span>Total Expense</span>
            <strong>{formatCurrency(totalPaise)}</strong>
          </div>
          <div className="capture-row">
            <span>Total People</span>
            <strong>{participants.length}</strong>
          </div>
          {payer && (
            <div className="capture-row">
              <span>Paid by</span>
              <strong>{payer.name}</strong>
            </div>
          )}
          {obligations.length > 0 ? (
            <>
              <div className="capture-divider" />
              <div className="capture-section-label">Who Needs to Pay Whom</div>
              {obligations.map((o, i) => (
                <div className="capture-row" key={i}>
                  <span>{o.from} → {o.to}</span>
                  <strong>{formatCurrency(o.amount)}</strong>
                </div>
              ))}
              <div className="capture-divider" />
              <div className="capture-row capture-row--total">
                <span>Total Outstanding</span>
                <strong>{formatCurrency(totalOutstanding)}</strong>
              </div>
            </>
          ) : !payer && (
            <>
              <div className="capture-divider" />
              <div className="capture-section-label">Shares</div>
              {participants
                .filter((p) => (sharesMap.get(p.id) ?? 0) > 0)
                .map((p) => (
                  <div className="capture-row" key={p.id}>
                    <span>{p.name}</span>
                    <strong>{formatCurrency(sharesMap.get(p.id) ?? 0)}</strong>
                  </div>
                ))}
            </>
          )}
          <div className="capture-footer">Generated by Cashplit</div>
          <div className="capture-url">mycashplit.vercel.app</div>
        </div>
      </div>
    </div>
  );
}

export default BillSplitShareSave;
