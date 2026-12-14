import React from "react";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  fullWidth?: boolean;
  autoResize?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      error,
      helperText,
      fullWidth = false,
      autoResize = true,
      className = "",
      id,
      disabled,
      required,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const textareaId = id || generatedId;
    const errorId = error ? `${textareaId}-error` : undefined;
    const helperId = helperText && !error ? `${textareaId}-helper` : undefined;

    const wrapperClasses = [
      "th-input-wrapper",
      fullWidth ? "th-input-full" : "",
      error ? "th-input-error" : "",
      disabled ? "th-input-disabled" : "",
      className,
    ]
      .filter(Boolean)
      .join(" ");

    const innerRef = React.useRef<HTMLTextAreaElement>(null);
    React.useImperativeHandle(ref, () => innerRef.current as HTMLTextAreaElement);
    const [height, setHeight] = React.useState<number | string>("auto");

    React.useEffect(() => {
      if (autoResize && innerRef.current) {
        innerRef.current.style.height = "auto";
        const newHeight = innerRef.current.scrollHeight;
        setHeight(newHeight);
      }
    }, [props.value, autoResize]);

    return (
      <div className={wrapperClasses}>
        {label && (
          <label htmlFor={textareaId} className="th-input-label">
            {label}
            {required && <span className="th-input-required" aria-hidden="true">*</span>}
          </label>
        )}
        <textarea
          ref={innerRef}
          id={textareaId}
          className="th-textarea"
          disabled={disabled}
          required={required}
          aria-invalid={!!error}
          aria-describedby={errorId || helperId}
          style={{ height: autoResize ? height : undefined, minHeight: "80px" }}
          {...props}
        />
        {error && <span id={errorId} className="th-input-error-text" role="alert">{error}</span>}
        {helperText && !error && <span id={helperId} className="th-input-helper-text">{helperText}</span>}
      </div>
    );
  },
);

Textarea.displayName = "Textarea";

export default Textarea;