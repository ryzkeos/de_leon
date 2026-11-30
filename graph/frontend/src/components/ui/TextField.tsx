import { forwardRef, useId, useState } from 'react';
import type { InputHTMLAttributes } from 'react';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'placeholder'> {
  label: string;
  error?: string;
  hint?: string;
}

const FLOATED_TYPES = ['date', 'time', 'datetime-local'];

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, error, hint, id, type = 'text', className = '', disabled, ...rest },
  ref
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';
  const message = error || hint;
  const messageId = message ? `${fieldId}-message` : undefined;

  const wrapperClass = [
    'float-field',
    error ? 'float-field-invalid' : '',
    FLOATED_TYPES.includes(type) ? 'float-field-floated' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={wrapperClass}>
      <div className="float-field-control">
        <input
          {...rest}
          ref={ref}
          id={fieldId}
          type={isPassword && revealed ? 'text' : type}
          className={`float-field-input${isPassword ? ' float-field-input-action' : ''}`}
          placeholder=" "
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={messageId}
        />
        <label htmlFor={fieldId} className="float-field-label">
          {label}
        </label>
        {isPassword && (
          <button
            type="button"
            className="float-field-action"
            onClick={() => setRevealed(value => !value)}
            aria-label={revealed ? 'Hide Password' : 'Show Password'}
            aria-pressed={revealed}
            title={revealed ? 'Hide Password' : 'Show Password'}
            disabled={disabled}
          >
            {revealed ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 3l18 18" />
                <path d="M10.6 6.1A9.9 9.9 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 6.7C3.9 8.4 2 12 2 12s4 7 10 7c1.7 0 3.2-.5 4.5-1.2" />
                <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        )}
      </div>
      <p
        id={messageId}
        className={`float-field-message${error ? ' float-field-message-error' : ''}`}
        role={error ? 'alert' : undefined}
      >
        {message}
      </p>
    </div>
  );
});
