import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Field } from '../components/Field';
import { PageContainer } from '../components/Layout';
import { Spinner } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../lib/api';
import { safeNext } from '../lib/safeNext';
import { User } from '../lib/types';

const EMPTY = { username: '', fullName: '', phone: '', password: '', confirmPassword: '' };
type Form = typeof EMPTY;

function validate(f: Form): Partial<Form> {
  const e: Partial<Form> = {};
  const username = f.username.trim();
  if (username.length < 3 || username.length > 30) e.username = 'Username must be 3-30 characters';
  else if (!/^[a-zA-Z0-9_]+$/.test(username)) e.username = 'Only letters, digits and underscore';
  if (f.fullName.trim().length < 2) e.fullName = 'Enter your full name';
  if (!/^\d{10}$/.test(f.phone)) e.phone = 'Phone must be 10 digits';
  if (f.password.length < 8) e.password = 'Password must be at least 8 characters';
  if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords do not match';
  return e;
}

export default function SignUp() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Form>>({});
  const [touched, setTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user && !submitting) return <Navigate to={next} replace />;

  const set = (key: keyof Form, value: string) => {
    const f = { ...form, [key]: value };
    setForm(f);
    if (touched) setErrors(validate(f));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setFormError(null);
    try {
      const u = await api<User>('/auth/signup', {
        method: 'POST',
        body: { username: form.username.trim(), fullName: form.fullName.trim(), phone: form.phone, password: form.password },
      });
      setUser(u);
      toast('Account created. Welcome!');
      navigate(next, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setErrors({ username: err.message });
      else setFormError(err instanceof Error ? err.message : 'Sign up failed');
      setSubmitting(false);
    }
  };

  return (
    <PageContainer narrow>
      <div className="card mt-4 p-6 sm:mt-10 sm:p-8">
        <h1 className="text-2xl font-bold">Create account</h1>
        <p className="mt-1 text-sm text-slate-600">It takes 30 seconds.</p>
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <Field
            label="Username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            autoFocus
            value={form.username}
            onChange={(e) => set('username', e.target.value)}
            error={errors.username}
            hint="3-30 characters: letters, digits, underscore"
          />
          <Field
            label="Full name"
            name="fullName"
            autoComplete="name"
            value={form.fullName}
            onChange={(e) => set('fullName', e.target.value)}
            error={errors.fullName}
          />
          <Field
            label="Phone"
            name="phone"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            autoComplete="tel-national"
            value={form.phone}
            onChange={(e) => set('phone', e.target.value.replace(/\D/g, ''))}
            error={errors.phone}
            hint="10-digit mobile number"
          />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => set('password', e.target.value)}
            error={errors.password}
            hint="At least 8 characters"
          />
          <Field
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={(e) => set('confirmPassword', e.target.value)}
            error={errors.confirmPassword}
          />
          {formError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {formError}
            </p>
          )}
          <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
            {submitting && <Spinner className="h-4 w-4" />}
            {submitting ? 'Creating account…' : 'Sign up'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to={`/signin${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-brand-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </PageContainer>
  );
}
