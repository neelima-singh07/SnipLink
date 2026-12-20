import { useEffect, useState } from 'react';
import { AlertIcon, ArrowRightIcon } from './Icons.jsx';

export default function AuthForm({ initialMode = 'login', onAuthenticate }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  const isRegister = mode === 'register';

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (isRegister && trimmedName.length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (isRegister && password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      await onAuthenticate(mode, {
        name: trimmedName,
        email: trimmedEmail,
        password,
      });
    } catch (authError) {
      setError(authError.message || 'Authentication failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="card auth-card">
      <div className="auth-card-heading">
        <h2>{isRegister ? 'Create Free Account' : 'Log In to SNIPLINK'}</h2>
        <p>
          {isRegister
            ? 'Shorten links with custom aliases and track clicks privately.'
            : 'Access your saved links and daily click analytics.'}
        </p>
      </div>

      <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
        <button
          type="button"
          role="tab"
          aria-selected={!isRegister}
          className={`auth-tab ${!isRegister ? 'auth-tab-active' : ''}`}
          onClick={() => switchMode('login')}
        >
          Log In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isRegister}
          className={`auth-tab ${isRegister ? 'auth-tab-active' : ''}`}
          onClick={() => switchMode('register')}
        >
          Sign Up
        </button>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {isRegister && (
          <div className="form-group">
            <label htmlFor="auth-name" className="field-label">
              Full Name
            </label>
            <input
              id="auth-name"
              type="text"
              className="tool-input"
              placeholder="Jane Doe"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError('');
              }}
              disabled={isSubmitting}
              autoComplete="name"
              required
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="auth-email" className="field-label">
            Email Address
          </label>
          <input
            id="auth-email"
            type="email"
            className="tool-input"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) setError('');
            }}
            disabled={isSubmitting}
            autoComplete="email"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="auth-password" className="field-label">
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            className="tool-input"
            placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (error) setError('');
            }}
            disabled={isSubmitting}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            required
          />
        </div>

        {error && (
          <p className="feedback feedback-error" role="alert">
            <AlertIcon size={16} />
            <span>{error}</span>
          </p>
        )}

        <button type="submit" className="btn btn-green auth-submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <span className="spinner" aria-hidden="true" />
              <span>{isRegister ? 'Creating account...' : 'Logging in...'}</span>
            </>
          ) : (
            <>
              <span>{isRegister ? 'Create Free Account' : 'Log In'}</span>
              <ArrowRightIcon size={16} />
            </>
          )}
        </button>
      </form>
    </section>
  );
}
