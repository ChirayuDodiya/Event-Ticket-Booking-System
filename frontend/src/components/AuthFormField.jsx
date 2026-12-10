import { useState } from 'react';

/**
 * Compact accessible form field with inline pre-input hint, post-interaction
 * validation, and an optional password visibility toggle.
 */
export default function AuthFormField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  autoComplete,
  hint,
  errorMessage,
  minLength,
  required = true,
  enterKeyHint = 'next',
  isIdentifier = false,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword && showPassword ? 'text' : type;
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <div className="mb-2.5">
      <div className="mb-0.5 flex items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <label htmlFor={id} className="text-sm font-medium text-ink">
            {label}
            {required ? <span className="ml-0.5 text-danger" aria-hidden="true">*</span> : null}
          </label>
          {hint ? (
            <span id={hintId} className="text-xs text-muted">
              ({hint})
            </span>
          ) : null}
        </div>
        {isPassword ? (
          <button
            type="button"
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((prev) => !prev)}
            className="shrink-0 rounded px-1.5 py-0.5 text-xs font-medium text-accent hover:underline"
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        ) : null}
      </div>

      <input
        id={id}
        name={name}
        type={resolvedType}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        minLength={minLength}
        required={required}
        enterKeyHint={enterKeyHint}
        aria-describedby={hintId}
        spellCheck={isIdentifier ? false : undefined}
        autoCorrect={isIdentifier ? 'off' : undefined}
        autoCapitalize={isIdentifier ? 'none' : undefined}
        className="field-input"
      />

      {errorMessage ? (
        <p className="field-error" role="status">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
