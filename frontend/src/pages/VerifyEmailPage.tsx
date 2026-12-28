import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth, useVerifyEmailMutation } from '../features/auth/authApi';
import AuthLayout from '../features/auth/AuthLayout';
import {
  fieldErrorClass,
  getApiErrorMessage,
  inputClass,
  inputErrorClass,
  labelClass,
  submitClass,
} from '../features/auth/authStyles';

/**
 * Landing page for the emailed verify link. Submits the token on mount: in
 * the browser that signed up, clicking the link was the only job. Opened
 * anywhere else, the server also wants the account's password, because the
 * address alone does not show who opened the account.
 */
function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const { isGuest } = useAuth();
  const [verifyEmail, { isSuccess, isError, isLoading, error, originalArgs }] =
    useVerifyEmailMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ password: string }>();

  const status = (error as { status?: unknown } | undefined)?.status;
  // Stays up while a password is being checked, when `error` is cleared.
  const needsPassword = status === 403 || Boolean(originalArgs?.password);
  const linkIsDead = status === 400;

  // Guard against React 18 StrictMode double-mount: the token is single-use,
  // so a second automatic POST would report failure after a success.
  const fired = useRef(false);
  useEffect(() => {
    if (!token || fired.current) return;
    fired.current = true;
    void verifyEmail({ token });
  }, [token, verifyEmail]);

  const body = !token ? (
    <p className="text-sm text-ink-muted leading-relaxed">
      This link is missing its token - try copying the whole link from the
      email into the address bar.
    </p>
  ) : isSuccess ? (
    <div className="space-y-3">
      <p className="text-sm text-ink leading-relaxed" role="status">
        Your email is verified - sharing is unlocked.
      </p>
      <Link
        to={isGuest ? '/login' : '/'}
        className="flex items-center justify-center w-full min-h-11 rounded-xl bg-brand-600 text-white text-sm font-medium hover:brightness-110"
      >
        {isGuest ? 'Sign in' : 'Back to your map'}
      </Link>
    </div>
  ) : needsPassword && !linkIsDead ? (
    <form
      onSubmit={handleSubmit(({ password }) => {
        void verifyEmail({ token, password });
      })}
      className="space-y-4"
      noValidate
    >
      <p className="text-sm text-ink leading-relaxed">
        You are not signed in to this account here. Enter the password you
        chose when you signed up.
      </p>
      {isError && originalArgs?.password && (
        <div
          role="alert"
          className="bg-danger-soft border border-danger/30 text-danger px-3 py-2 rounded-lg text-sm"
        >
          {getApiErrorMessage(error, 'Could not verify your email. Try again.')}
        </div>
      )}
      <div>
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          className={`${inputClass} ${errors.password ? inputErrorClass : ''}`}
          aria-invalid={Boolean(errors.password)}
          {...register('password', { required: 'Password is required' })}
        />
        {errors.password && (
          <p className={fieldErrorClass}>{errors.password.message}</p>
        )}
      </div>
      <button type="submit" disabled={isLoading} className={submitClass}>
        {isLoading ? 'Verifying…' : 'Verify my email'}
      </button>
      <p className="text-xs text-ink-muted leading-relaxed">
        Forgot it, or did not create this account?{' '}
        <Link
          to="/forgot-password"
          className="text-brand-text hover:text-brand-700 font-medium"
        >
          Set a new password
        </Link>{' '}
        instead. That verifies your email too and signs out everyone else.
      </p>
    </form>
  ) : isError ? (
    <div className="space-y-3">
      <div
        role="alert"
        className="bg-danger-soft border border-danger/30 text-danger px-3 py-2 rounded-lg text-sm"
      >
        {getApiErrorMessage(error, 'This link is invalid or has expired')}
      </div>
      <p className="text-xs text-ink-muted leading-relaxed">
        Links work once and expire after 24 hours. Sign in and use the resend
        button to get a fresh one.
      </p>
    </div>
  ) : (
    <p className="text-sm text-ink-muted" role="status">
      Verifying…
    </p>
  );

  return (
    <AuthLayout
      title="Email verification"
      subtitle="One click, and done"
      footer={
        <Link
          to="/"
          className="text-brand-text hover:text-brand-700 font-medium"
        >
          Back to the map
        </Link>
      }
    >
      {body}
    </AuthLayout>
  );
}

export default VerifyEmailPage;
