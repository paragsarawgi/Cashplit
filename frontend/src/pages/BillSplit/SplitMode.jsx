function SplitMode({ mode, onModeChange }) {
  return (
    <section className="bill-card split-mode" aria-labelledby="split-mode-title">
      <div className="bill-card__heading">
        <div>
          <p className="bill-card__eyebrow">Allocation</p>
          <h2 id="split-mode-title">How should it be split?</h2>
        </div>
      </div>

      <div className="mode-options" role="radiogroup" aria-label="Split mode">
        <label className={`mode-option${mode === "equal" ? " is-selected" : ""}`}>
          <input
            type="radio"
            name="split-mode"
            value="equal"
            checked={mode === "equal"}
            onChange={() => onModeChange("equal")}
          />
          <span>
            <strong>Split equally</strong>
            <small>Everyone pays the same share</small>
          </span>
        </label>
        <label className={`mode-option${mode === "custom" ? " is-selected" : ""}`}>
          <input
            type="radio"
            name="split-mode"
            value="custom"
            checked={mode === "custom"}
            onChange={() => onModeChange("custom")}
          />
          <span>
            <strong>Custom split</strong>
            <small>Set each person&apos;s amount</small>
          </span>
        </label>
      </div>
    </section>
  );
}

export default SplitMode;
