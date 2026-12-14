import React from "react";

export interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "info" | "outline";
  size?: "sm" | "md" | "lg";
  dot?: boolean;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "default",
  size = "md",
  dot = false,
  className = "",
}) => {
  const variantClasses = {
    default: "th-badge",
    success: "th-badge th-badge-success",
    warning: "th-badge th-badge-warning",
    danger: "th-badge th-badge-danger",
    info: "th-badge th-badge-info",
    outline: "th-badge th-badge-outline",
  };

  const sizeClasses = {
    sm: "th-badge-sm",
    md: "th-badge-md",
    lg: "th-badge-lg",
  };

  const classNames = [
    variantClasses[variant],
    sizeClasses[size],
    dot ? "th-badge-dot" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classNames} aria-label={typeof children === "string" ? children : undefined}>
      {dot && <span className="th-badge-dot-indicator" aria-hidden="true" />}
      {children}
    </span>
  );
};

export default Badge;