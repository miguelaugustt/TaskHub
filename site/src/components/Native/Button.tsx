import React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      fullWidth = false,
      loading = false,
      leftIcon,
      rightIcon,
      asChild = false,
      className = "",
      disabled,
      children,
      ...props
    },
    ref,
  ) => {
    const baseClasses = "th-btn";
    const variantClasses = {
      primary: "th-btn-primary",
      secondary: "th-btn-secondary",
      outline: "th-btn-outline",
      ghost: "th-btn-ghost",
      danger: "th-btn-danger",
    };
    const sizeClasses = {
      sm: "th-btn-sm",
      md: "th-btn-md",
      lg: "th-btn-lg",
    };

    const classNames = [
      baseClasses,
      variantClasses[variant],
      sizeClasses[size],
      fullWidth ? "th-btn-full" : "",
      loading ? "th-btn-loading" : "",
      className,
    ]
      .filter(Boolean)
      .join(" ");

    if (asChild) {
      return (
        <button
          ref={ref}
          className={classNames}
          disabled={disabled || loading}
          aria-busy={loading}
          {...props}
        >
          {loading && (
            <span className="th-btn-spinner" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" strokeOpacity="1">
                  <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite" />
                </path>
              </svg>
            </span>
          )}
          {!loading && leftIcon && <span className="th-btn-icon-left" aria-hidden="true">{leftIcon}</span>}
          <span className="th-btn-text">{children}</span>
          {!loading && rightIcon && <span className="th-btn-icon-right" aria-hidden="true">{rightIcon}</span>}
        </button>
      );
    }

    return (
      <button
        ref={ref}
        className={classNames}
        disabled={disabled || loading}
        aria-busy={loading}
        {...props}
      >
        {loading && (
          <span className="th-btn-spinner" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
              <path d="M12 2a10 10 0 0 1 10 10" strokeOpacity="1">
                <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite" />
              </path>
            </svg>
          </span>
        )}
        {!loading && leftIcon && <span className="th-btn-icon-left" aria-hidden="true">{leftIcon}</span>}
        <span className="th-btn-text">{children}</span>
        {!loading && rightIcon && <span className="th-btn-icon-right" aria-hidden="true">{rightIcon}</span>}
      </button>
    );
  },
);

Button.displayName = "Button";

export default Button;