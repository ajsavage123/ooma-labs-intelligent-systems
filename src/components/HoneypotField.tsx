import React from "react";

interface HoneypotFieldProps {
  value: string;
  onChange: (value: string) => void;
  fieldId?: string;
}

/**
 * Hidden trap field ignored by screen readers, keyboard navigation, and password autofill.
 * Automated form-scraping/spam bots fill it blindly, allowing submissions to be dropped safely.
 */
export const HoneypotField: React.FC<HoneypotFieldProps> = ({
  value,
  onChange,
  fieldId = "ooma_ext_fax_ref",
}) => (
  <div
    aria-hidden="true"
    style={{
      position: "absolute",
      left: "-9999px",
      width: "1px",
      height: "1px",
      overflow: "hidden",
      opacity: 0,
      pointerEvents: "none",
    }}
  >
    <label htmlFor={fieldId}>Leave this field empty</label>
    <input
      id={fieldId}
      name={fieldId}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      tabIndex={-1}
      autoComplete="new-password"
      data-lpignore="true"
      data-1p-ignore="true"
    />
  </div>
);

export default HoneypotField;
