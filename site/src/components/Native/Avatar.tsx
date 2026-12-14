import React from "react";

export interface AvatarProps {
  src?: string;
  alt?: string;
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  shape?: "circle" | "square";
  status?: "online" | "offline" | "busy" | "away";
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt,
  name,
  size = "md",
  shape = "circle",
  status,
  className = "",
}) => {
  const sizeClasses = {
    xs: "th-avatar-xs",
    sm: "th-avatar-sm",
    md: "th-avatar-md",
    lg: "th-avatar-lg",
    xl: "th-avatar-xl",
  };

  const shapeClasses = {
    circle: "th-avatar-circle",
    square: "th-avatar-square",
  };

  const classNames = [
    "th-avatar",
    sizeClasses[size],
    shapeClasses[shape],
    status ? `th-avatar--${status}` : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const initials = name
    ?.split(" ")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "?";

  return (
    <div className={classNames} role="img" aria-label={alt || name || "Avatar"}>
      {src ? (
        <img src={src} alt={alt || name || ""} className="th-avatar-image" />
      ) : (
        <span className="th-avatar-initials">{initials}</span>
      )}
      {status && (
        <span
          className={`th-avatar-status th-avatar-status--${status}`}
          aria-label={`Status: ${status}`}
        />
      )}
    </div>
  );
};

export default Avatar;