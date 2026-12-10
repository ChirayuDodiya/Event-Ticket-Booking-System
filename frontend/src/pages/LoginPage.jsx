import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
      subtitle="Enter your account email and password to view events and bookings."
    >
      {error ? (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-danger/30 bg-red-50 px-3.5 py-2.5 text-sm text-danger"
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
          hint="Format: you@example.com"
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
          className="mt-2 min-h-12 w-full rounded-lg bg-accent px-4 py-3 text-base font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="mt-5 text-sm text-muted">
        New to StagePass?{' '}
        <Link to="/register" className="font-medium text-accent hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
