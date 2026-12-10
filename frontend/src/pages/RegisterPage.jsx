import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthFormField from '../components/AuthFormField';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const formRef = useRef(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (formRef.current && !formRef.current.checkValidity()) {
      formRef.current.reportValidity();
      return;
    }

    setIsSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create your account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      mode="register"
      title="Create your account"
      subtitle="Register once to book upcoming events and manage your passes."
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
          id="register-name"
          name="name"
          label="Full name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          errorMessage="Enter your full name."
          enterKeyHint="next"
        />

        <AuthFormField
          id="register-email"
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
          id="register-password"
          name="password"
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          hint="At least 6 characters"
          minLength={6}
          errorMessage="Password must be at least 6 characters."
          enterKeyHint="done"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 min-h-12 w-full rounded-lg bg-accent px-4 py-3 text-base font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-5 text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
