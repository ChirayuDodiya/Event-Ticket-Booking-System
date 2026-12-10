import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
      subtitle="Book upcoming events and manage your passes."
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
          hint="you@example.com"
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
          hint="min 6 chars"
          minLength={6}
          errorMessage="Password must be at least 6 characters."
          enterKeyHint="done"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 min-h-10 w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
