import React from "react";
import { Button, ButtonProps } from "./Button";

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: ButtonProps["variant"];
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className = "",
}) => {
  const classNames = ["th-empty-state", className].filter(Boolean).join(" ");

  return (
    <div className={classNames} role="status" aria-live="polite">
      {icon && <div className="th-empty-state-icon" aria-hidden="true">{icon}</div>}
      <h3 className="th-empty-state-title">{title}</h3>
      {description && <p className="th-empty-state-description">{description}</p>}
      {(action || secondaryAction) && (
        <div className="th-empty-state-actions">
          {secondaryAction && (
            <Button
              variant="ghost"
              size="sm"
              onClick={secondaryAction.onClick}
            >
              {secondaryAction.label}
            </Button>
          )}
          {action && (
            <Button
              variant={action.variant || "primary"}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default EmptyState;