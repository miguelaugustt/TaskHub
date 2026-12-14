import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      fullWidth = false,
      className = "",
      id,
      disabled,
      required,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const errorId = error ? `${inputId}-error` : undefined;
    const helperId = helperText && !error ? `${inputId}-helper` : undefined;

    const wrapperClasses = [
      "th-input-wrapper",
      fullWidth ? "th-input-full" : "",
      error ? "th-input-error" : "",
      disabled ? "th-input-disabled" : "",
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div className={wrapperClasses}>
        {label && (
          <label htmlFor={inputId} className="th-input-label">
            {label}
            {required && <span className="th-input-required" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="th-input-inner">
          {leftIcon && <span className="th-input-icon th-input-icon-left" aria-hidden="true">{leftIcon}</span>}
          <input
            ref={ref}
            id={inputId}
            className="th-input"
            disabled={disabled}
            required={required}
            aria-invalid={!!error}
            aria-describedby={errorId || helperId}
            {...props}
          />
          {rightIcon && <span className="th-input-icon th-input-icon-right" aria-hidden="true">{rightIcon}</span>}
        </div>
        {error && <span id={errorId} className="th-input-error-text" role="alert">{error}</span>}
        {helperText && !error && <span id={helperId} className="th-input-helper-text">{helperText}</span>}
      </div>
    );
  },
);

Input.displayName = "Input";

export default Input;