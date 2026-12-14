import React from "react";

export interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  label?: string;
  description?: string;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
}

export const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  (
    {
      label,
      description,
      disabled = false,
      size = "md",
      className = "",
      id,
      checked,
      onChange,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const switchId = id || generatedId;

    const wrapperClasses = [
      "th-switch-wrapper",
      `th-switch-${size}`,
      disabled ? "th-switch-disabled" : "",
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <label className={wrapperClasses}>
        <div className="th-switch-track">
          <input
            ref={ref}
            type="checkbox"
            id={switchId}
            className="th-switch-input"
            checked={checked}
            onChange={onChange}
            disabled={disabled}
            {...props}
          />
          <span className="th-switch-thumb" aria-hidden="true" />
        </div>
        {(label || description) && (
          <div className="th-switch-labels">
            {label && <span className="th-switch-label">{label}</span>}
            {description && <span className="th-switch-description">{description}</span>}
          </div>
        )}
      </label>
    );
  },
);

Switch.displayName = "Switch";

export default Switch;