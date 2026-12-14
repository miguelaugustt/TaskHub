import React from "react";

export interface SkeletonProps {
  variant?: "text" | "rect" | "circle" | "avatar";
  width?: string | number;
  height?: string | number;
  lines?: number;
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  variant = "text",
  width,
  height,
  lines = 1,
  className = "",
}) => {
  const baseStyles: React.CSSProperties = {
    width: typeof width === "number" ? `${width}px` : width,
    height: typeof height === "number" ? `${height}px` : height,
  };

  if (variant === "text" && lines > 1) {
    return (
      <div className={`th-skeleton th-skeleton-text ${className}`} style={baseStyles} aria-hidden="true">
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} className="th-skeleton-line" style={{ width: i === lines - 1 ? "60%" : "100%" }} />
        ))}
      </div>
    );
  }

  const variantClasses = {
    text: "th-skeleton th-skeleton-text",
    rect: "th-skeleton th-skeleton-rect",
    circle: "th-skeleton th-skeleton-circle",
    avatar: "th-skeleton th-skeleton-avatar",
  };

  const classNames = [
    variantClasses[variant],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classNames} style={baseStyles} aria-hidden="true" />
  );
};

export default Skeleton;