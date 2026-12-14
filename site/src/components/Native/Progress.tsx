import React from "react";

export interface ProgressProps {
  value: number;
  max?: number;
  variant?: "default" | "success" | "warning" | "danger" | "info";
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  label?: string;
  className?: string;
}

export const Progress: React.FC<ProgressProps> = ({
  value,
  max = 100,
  variant = "default",
  size = "md",
  showLabel = false,
  label,
  className = "",
}) => {
  const percentage = Math.max(0, Math.min(100, (value / max) * 100));

  const variantClasses = {
    default: "th-progress",
    success: "th-progress th-progress-success",
    warning: "th-progress th-progress-warning",
    danger: "th-progress th-progress-danger",
    info: "th-progress th-progress-info",
  };

  const sizeClasses = {
    sm: "th-progress-sm",
    md: "th-progress-md",
    lg: "th-progress-lg",
  };

  const classNames = [
    variantClasses[variant],
    sizeClasses[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classNames} role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div
        className="th-progress-fill"
        style={{ width: `${percentage}%` }}
      />
      {showLabel && (
        <span className="th-progress-label">
          {label ?? `${Math.round(percentage)}%`}
        </span>
      )}
    </div>
  );
};

export default Progress;