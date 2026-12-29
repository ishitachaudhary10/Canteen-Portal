import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../api/client.js';
import { homePathForRole } from '../components/RouteGuards.jsx';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('consumer');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({ name, email, password, role });
      navigate(homePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create account. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-4 sm:py-10">
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-ink">Create your account</h1>
          <p className="mt-1 text-sm text-muted">
            Skip the canteen queue or start taking orders from students.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset>
            <legend className="mb-1.5 block text-sm font-medium text-ink">I am a...</legend>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { value: 'consumer', title: 'Student / Staff', hint: 'Order food' },
                { value: 'vendor', title: 'Vendor', hint: 'Manage a shop' },
              ].map((option) => {
                const selected = role === option.value;
                return (
                  <label
                    key={option.value}
                    className={`flex min-h-14 cursor-pointer flex-col justify-center rounded-xl border px-3.5 py-2.5 transition ${
                      selected
                        ? 'border-brand-600 bg-brand-50 text-brand-700'
                        : 'border-line bg-surface text-ink hover:bg-stone-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={option.value}
                      checked={selected}
                      onChange={() => setRole(option.value)}
                      className="sr-only"
                    />
                    <span className="text-sm font-semibold">{option.title}</span>
                    <span className="text-xs text-muted">{option.hint}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="reg-name" className="mb-1.5 block text-sm font-medium text-ink">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink placeholder:text-stone-400 focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1.5 block text-sm font-medium text-ink">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@campus.edu"
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink placeholder:text-stone-400 focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1.5 block text-sm font-medium text-ink">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink placeholder:text-stone-400 focus:border-brand-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand-600 px-4 text-base font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
