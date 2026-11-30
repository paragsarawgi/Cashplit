import { useRef, useState, useCallback } from "react";
import ShareRounded from "@mui/icons-material/ShareRounded";
import DownloadRounded from "@mui/icons-material/DownloadRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { formatCurrency } from "../utils/billCalculations";
import {
  generateGroupSplitSummary,
  copyToClipboard,
  shareText,
  sanitizeFilename,
} from "../utils/shareSummary";
import {
  downloadElementAsPng,
  shareElementAsPng,
} from "../utils/saveImage";
import "./ShareSaveButtons.css";

function GroupSplitShareSave({
  groupName,
  defaultGroupName,
  groupDescription,
  defaultDescription,
  calculation,
}) {
  const captureRef = useRef(null);
  const [shareStatus, setShareStatus] = useState("");
  const [pngShareStatus, setPngShareStatus] = useState("");
  const [manualCopyText, setManualCopyText] = useState("");
  const [isSharingPng, setIsSharingPng] = useState(false);
  const [isSavingImage, setIsSavingImage] = useState(false);

  const effectiveTitle = (groupName || "").trim() || defaultGroupName;
  const effectiveDescription =
    (groupDescription || "").trim() || defaultDescription;

  const buildSummary = useCallback(
    () =>
      generateGroupSplitSummary({
        title: effectiveTitle,
        description: effectiveDescription,
        totalPaise: calculation.totalPaise,
        balances: calculation.balances,
        settlements: calculation.settlements,
      }),
    [effectiveTitle, effectiveDescription, calculation],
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
      const filename = `cashplit-groupsplit-${sanitizeFilename(effectiveTitle)}`;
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
      const filename = `cashplit-groupsplit-${sanitizeFilename(effectiveTitle)}`;
      await downloadElementAsPng(captureRef.current, filename);
    } catch (err) {
      console.error("Image save failed:", err);
    } finally {
      setIsSavingImage(false);
    }
  }, [effectiveTitle]);

  if (!calculation.isReady) return null;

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
        <div ref={captureRef} className="capture-card capture-card--group">
          <div className="capture-brand">CASHPLIT</div>
          <div className="capture-type">GROUPSPLIT</div>
          <h3 className="capture-title">{effectiveTitle}</h3>
          {effectiveDescription && (
            <p className="capture-description">{effectiveDescription}</p>
          )}
          <div className="capture-total">
            <span>Total Expense</span>
            <strong>{formatCurrency(calculation.totalPaise)}</strong>
          </div>
          <div className="capture-row">
            <span>Total People</span>
            <strong>{calculation.balances.length}</strong>
          </div>
          {calculation.balances.some((b) => b.totalPaid > 0) && (
            <>
              <div className="capture-divider" />
              <div className="capture-section-label">Paid By</div>
              {calculation.balances
                .filter((b) => b.totalPaid > 0)
                .map((b) => (
                  <div className="capture-row" key={b.name}>
                    <span>{b.name}</span>
                    <strong>{formatCurrency(b.totalPaid)}</strong>
                  </div>
                ))}
            </>
          )}
          {calculation.settlements.length > 0 && (
            <>
              <div className="capture-divider" />
              <div className="capture-section-label">Who Needs to Pay Whom</div>
              {calculation.settlements.map((s, i) => (
                <div className="capture-row" key={i}>
                  <span>{s.from} → {s.to}</span>
                  <strong>{formatCurrency(s.amountPaise)}</strong>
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

export default GroupSplitShareSave;
