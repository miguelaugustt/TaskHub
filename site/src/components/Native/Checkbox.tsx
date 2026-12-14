import React from "react";

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  description?: string;
  disabled?: boolean;
  indeterminate?: boolean;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      label,
      description,
      disabled = false,
      indeterminate = false,
      className = "",
      id,
      checked,
      onChange,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const checkboxId = id || generatedId;
    const refCallback = React.useCallback(
      (node: HTMLInputElement | null) => {
        if (node) {
          node.indeterminate = indeterminate;
        }
        if (typeof ref === "function") {
          ref(node);
        } else if (ref && typeof ref === "object") {
          ref.current = node;
        }
      },
      [ref, indeterminate],
    );

    const wrapperClasses = [
      "th-checkbox-wrapper",
      disabled ? "th-checkbox-disabled" : "",
      indeterminate ? "th-checkbox-indeterminate" : "",
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <label className={wrapperClasses}>
        <div className="th-checkbox">
          <input
            ref={refCallback}
            type="checkbox"
            id={checkboxId}
            className="th-checkbox-input"
            checked={checked}
            onChange={onChange}
            disabled={disabled}
            aria-checked={indeterminate ? "mixed" : checked}
            {...props}
          />
          <span className="th-checkbox-box" aria-hidden="true">
            {indeterminate ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            ) : checked ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : null}
          </span>
        </div>
        {(label || description) && (
          <div className="th-checkbox-labels">
            {label && <span className="th-checkbox-label">{label}</span>}
            {description && <span className="th-checkbox-description">{description}</span>}
          </div>
        )}
      </label>
    );
  },
);

Checkbox.displayName = "Checkbox";

export default Checkbox;