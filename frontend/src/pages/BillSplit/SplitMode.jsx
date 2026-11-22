import TuneRounded from "@mui/icons-material/TuneRounded";

const MODES = [
  {
    value: "equal",
    label: "Split equally",
    hint: "Everyone pays the same share",
  },
  {
    value: "custom",
    label: "Custom split",
    hint: "Set each person's amount",
  },
];

function SplitMode({ mode, onModeChange }) {
  return (
    <section className="bill-card split-mode" aria-labelledby="split-mode-title">
      <div className="bill-card__header">
        <div className="bill-card__heading">
          <span className="bill-card__icon" aria-hidden="true">
            <TuneRounded />
          </span>
          <div className="bill-card__text">
            <h2 className="bill-card__title" id="split-mode-title">
              How should it be split?
            </h2>
            <p className="bill-card__subtitle">Pick one, you can switch anytime</p>
          </div>
        </div>
      </div>

      <div className="mode-options" role="radiogroup" aria-label="Split mode">
        {MODES.map((option) => (
          <label
            className={`mode-option${mode === option.value ? " is-selected" : ""}`}
            key={option.value}
          >
            <input
              type="radio"
              name="split-mode"
              value={option.value}
              checked={mode === option.value}
              onChange={() => onModeChange(option.value)}
            />
            <span className="mode-option__text">
              <strong>{option.label}</strong>
              <small>{option.hint}</small>
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}

export default SplitMode;