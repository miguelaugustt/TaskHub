import React from "react";

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "elevated" | "outlined" | "filled";
  padding?: "none" | "sm" | "md" | "lg";
  hoverable?: boolean;
  onClick?: () => void;
}

export type CardComponent = React.FC<CardProps> & {
  Header: React.FC<CardHeaderProps>;
  Body: React.FC<CardBodyProps>;
  Footer: React.FC<CardFooterProps>;
};

const CardBase: React.FC<CardProps> = ({
  children,
  className = "",
  variant = "default",
  padding = "md",
  hoverable = false,
  onClick,
}) => {
  const variantClasses = {
    default: "th-card",
    elevated: "th-card th-card-elevated",
    outlined: "th-card th-card-outlined",
    filled: "th-card th-card-filled",
  };

  const paddingClasses = {
    none: "",
    sm: "th-card-p-sm",
    md: "th-card-p-md",
    lg: "th-card-p-lg",
  };

  const classNames = [
    variantClasses[variant],
    paddingClasses[padding],
    hoverable ? "th-card-hoverable" : "",
    onClick ? "th-card-clickable" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (onClick) {
    return (
      <button
        type="button"
        className={classNames}
        onClick={onClick}
        aria-pressed={false}
      >
        {children}
      </button>
    );
  }

  return <div className={classNames}>{children}</div>;
};

export interface CardHeaderProps {
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}

export const CardHeader: React.FC<CardHeaderProps> = ({
  children,
  className = "",
  action,
}) => (
  <div className={`th-card-header ${className}`}>
    <div className="th-card-header-content">{children}</div>
    {action && <div className="th-card-header-action">{action}</div>}
  </div>
);

export interface CardBodyProps {
  children: React.ReactNode;
  className?: string;
}

export const CardBody: React.FC<CardBodyProps> = ({ children, className = "" }) => (
  <div className={`th-card-body ${className}`}>{children}</div>
);

export interface CardFooterProps {
  children: React.ReactNode;
  className?: string;
}

export const CardFooter: React.FC<CardFooterProps> = ({ children, className = "" }) => (
  <div className={`th-card-footer ${className}`}>{children}</div>
);

export const Card: CardComponent = Object.assign(CardBase, {
  Header: CardHeader,
  Body: CardBody,
  Footer: CardFooter,
});

export default Card;