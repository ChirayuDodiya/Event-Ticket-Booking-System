import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthFormField from '../components/AuthFormField';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const formRef = useRef(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const destination = location.state?.from || '/';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (formRef.current && !formRef.current.checkValidity()) {
      formRef.current.reportValidity();
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Check your email and password.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      mode="login"
      title="Sign in to StagePass"
      subtitle="Access upcoming events and your bookings."
    >
      {error ? (
        <div
          role="alert"
          className="mb-3 rounded-lg border border-danger/30 bg-danger-bg px-3 py-2 text-sm text-danger"
        >
          {error}
        </div>
      ) : null}

      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <AuthFormField
          id="login-email"
          name="email"
          label="Email address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          hint="you@example.com"
          errorMessage="Enter a valid email address."
          enterKeyHint="next"
          isIdentifier
        />

        <AuthFormField
          id="login-password"
          name="password"
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          errorMessage="Password is required."
          enterKeyHint="done"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 min-h-10 w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  );
}
