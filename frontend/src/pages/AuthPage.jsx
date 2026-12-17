import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FormField } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const next = {};
    if (isRegister && !name.trim()) next.name = 'Enter your name.';
    if (!email.trim()) next.email = 'Enter a valid email address.';
    if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    setServerError('');
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: name.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password });
      }
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message);
      if (err.fields) setErrors(err.fields);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-gutter-md py-gutter-xl">
      <div className="w-full max-w-md card flex flex-col gap-gutter-lg">
        <div className="flex items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-[28px] text-secondary" aria-hidden="true">
            account_balance_wallet
          </span>
          <span className="font-headline text-headline-md text-on-surface">Vespera Finance</span>
        </div>

        <div>
          <h1 className="font-headline text-headline-lg-mobile text-on-surface">
            {isRegister ? 'Create your account' : 'Sign in'}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            {isRegister
              ? 'Start tracking balances, budgets, savings pots, and bills.'
              : 'Welcome back. Enter your credentials to continue.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
          {serverError && (
            <p role="alert" className="rounded bg-error-container text-on-error-container px-3 py-2 font-body text-body-sm">
              {serverError}
            </p>
          )}
          {isRegister && (
            <FormField
              label="Full name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Clara Vance"
              error={errors.name}
            />
          )}
          <FormField
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            error={errors.email}
          />
          <FormField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            error={errors.password}
          />
          <button type="submit" disabled={submitting} className="btn-primary justify-center py-2.5 disabled:opacity-50">
            {submitting ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="font-body text-body-sm text-on-surface-variant text-center">
          {isRegister ? 'Already have an account? ' : 'Need an account? '}
          <Link to={isRegister ? '/login' : '/register'} className="font-label text-primary underline">
            {isRegister ? 'Sign in' : 'Register'}
          </Link>
        </p>
      </div>
    </div>
  );
}
