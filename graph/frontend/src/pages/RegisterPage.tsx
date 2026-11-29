import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../state/auth';
import { useToast } from '../state/toast';
import type { SportType } from '../types';
import { SPORT_TYPES, sportLabel, todayISO } from '../lib/format';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { showToast } = useToast();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    dateOfBirth: '',
    preferredSports: [] as SportType[],
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [consent, setConsent] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name Is Required.';
    else if (formData.name.trim().length < 2) newErrors.name = 'Name Must Be at Least 2 Characters.';
    if (!formData.email) newErrors.email = 'Email Is Required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Invalid Email Format.';
    if (!formData.password) newErrors.password = 'Password Is Required.';
    else if (formData.password.length < 8) newErrors.password = 'Password Must Be at Least 8 Characters.';
    else if (!/[A-Z]/.test(formData.password)) newErrors.password = 'Password Must Contain an Uppercase Letter.';
    else if (!/[a-z]/.test(formData.password)) newErrors.password = 'Password Must Contain a Lowercase Letter.';
    else if (!/[0-9]/.test(formData.password)) newErrors.password = 'Password Must Contain a Number.';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords Do Not Match.';
    if (formData.phone && !/^\+?[\d\s-]{10,}$/.test(formData.phone)) newErrors.phone = 'Invalid Phone Number.';
    if (!consent) newErrors.consent = 'You Must Agree to the Terms of Service and Privacy Policy.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const focusFirstError = (nextErrors: Record<string, string>) => {
    if (nextErrors.name) nameRef.current?.focus();
    else if (nextErrors.email) emailRef.current?.focus();
    else if (nextErrors.password) passwordRef.current?.focus();
    else if (nextErrors.confirmPassword) confirmRef.current?.focus();
    else if (nextErrors.phone) phoneRef.current?.focus();
    else if (nextErrors.consent) consentRef.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const originalValidate = validate;
    originalValidate();
    // validate() sets state; recompute locally so the first invalid field can
    // be focused immediately.
    if (!formData.name.trim()) nextErrors.name = 'Name Is Required.';
    else if (formData.name.trim().length < 2) nextErrors.name = 'Name Must Be at Least 2 Characters.';
    if (!formData.email) nextErrors.email = 'Email Is Required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) nextErrors.email = 'Invalid Email Format.';
    if (!formData.password) nextErrors.password = 'Password Is Required.';
    else if (formData.password.length < 8) nextErrors.password = 'Password Must Be at Least 8 Characters.';
    else if (!/[A-Z]/.test(formData.password)) nextErrors.password = 'Password Must Contain an Uppercase Letter.';
    else if (!/[a-z]/.test(formData.password)) nextErrors.password = 'Password Must Contain a Lowercase Letter.';
    else if (!/[0-9]/.test(formData.password)) nextErrors.password = 'Password Must Contain a Number.';
    if (formData.password !== formData.confirmPassword) nextErrors.confirmPassword = 'Passwords Do Not Match.';
    if (formData.phone && !/^\+?[\d\s-]{10,}$/.test(formData.phone)) nextErrors.phone = 'Invalid Phone Number.';
    if (!consent) nextErrors.consent = 'You Must Agree to the Terms of Service and Privacy Policy.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      focusFirstError(nextErrors);
      return;
    }

    setLoading(true);
    try {
      await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        phone: formData.phone || undefined,
        dateOfBirth: formData.dateOfBirth || undefined,
        preferredSports: formData.preferredSports,
      });
      showToast('success', 'Account Created', 'Welcome to Court Finder.');
      navigate('/explore');
    } catch (error: any) {
      showToast('error', 'Registration Failed', error?.message || 'The Account Could Not Be Created.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    if (type === 'checkbox') {
      setFormData(prev => ({
        ...prev,
        preferredSports: checked
          ? [...prev.preferredSports, name as SportType]
          : prev.preferredSports.filter(s => s !== name),
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <Link to="/" className="auth-brand">
              <svg width="38" height="38" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <rect width="32" height="32" rx="6" fill="currentColor" />
                <rect x="6" y="6" width="20" height="20" rx="3" stroke="white" strokeWidth="2" />
                <path d="M10 16 L14 12 L18 16 L22 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <circle cx="16" cy="22" r="3" fill="currentColor" />
                <path d="M16 25 L16 27" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span className="brand-text">
                <strong>Court</strong>Finder
              </span>
            </Link>
            <h1>Create Account</h1>
            <p>Join Thousands of Players Finding Their Perfect Court.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="form-field">
              <label htmlFor="name" className="form-label">Full Name</label>
              <input
                ref={nameRef}
                type="text"
                id="name"
                name="name"
                className={`input ${errors.name ? 'input-error' : ''}`}
                value={formData.name}
                onChange={handleChange}
                placeholder="John Doe"
                autoComplete="name"
                disabled={loading}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'name-error' : undefined}
              />
              {errors.name && (
                <p id="name-error" className="form-error" role="alert">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="email" className="form-label">Email</label>
              <input
                ref={emailRef}
                type="email"
                id="email"
                name="email"
                className={`input ${errors.email ? 'input-error' : ''}`}
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={loading}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
              />
              {errors.email && (
                <p id="email-error" className="form-error" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="password" className="form-label">Password</label>
              <input
                ref={passwordRef}
                type="password"
                id="password"
                name="password"
                className={`input ${errors.password ? 'input-error' : ''}`}
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                autoComplete="new-password"
                disabled={loading}
                aria-invalid={!!errors.password}
                aria-describedby={`password-hint${errors.password ? ' password-error' : ''}`}
              />
              {errors.password && (
                <p id="password-error" className="form-error" role="alert">
                  {errors.password}
                </p>
              )}
              <p className="form-hint" id="password-hint">
                At Least 8 Characters With Uppercase, Lowercase, and a Number.
              </p>
            </div>

            <div className="form-field">
              <label htmlFor="confirmPassword" className="form-label">Confirm Password</label>
              <input
                ref={confirmRef}
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                className={`input ${errors.confirmPassword ? 'input-error' : ''}`}
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••"
                autoComplete="new-password"
                disabled={loading}
                aria-invalid={!!errors.confirmPassword}
                aria-describedby={errors.confirmPassword ? 'confirm-error' : undefined}
              />
              {errors.confirmPassword && (
                <p id="confirm-error" className="form-error" role="alert">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="phone" className="form-label">Phone (Optional)</label>
              <input
                ref={phoneRef}
                type="tel"
                id="phone"
                name="phone"
                className={`input ${errors.phone ? 'input-error' : ''}`}
                value={formData.phone}
                onChange={handleChange}
                placeholder="+1 (555) 000-0000"
                autoComplete="tel"
                disabled={loading}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? 'phone-error' : undefined}
              />
              {errors.phone && (
                <p id="phone-error" className="form-error" role="alert">
                  {errors.phone}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="dateOfBirth" className="form-label">Date of Birth (Optional)</label>
              <input
                type="date"
                id="dateOfBirth"
                name="dateOfBirth"
                className="input"
                value={formData.dateOfBirth}
                onChange={handleChange}
                max={todayISO()}
                disabled={loading}
              />
            </div>

            <fieldset className="form-field form-fieldset">
              <legend className="form-label form-legend">Favorite Sports</legend>
              <div className="sport-checkboxes">
                {SPORT_TYPES.map(sport => (
                  <label key={sport} className="sport-checkbox">
                    <input
                      type="checkbox"
                      name={sport}
                      checked={formData.preferredSports.includes(sport)}
                      onChange={handleChange}
                    />
                    <span>{sportLabel(sport)}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="form-field">
              <label className="checkbox-field" htmlFor="consent">
                <input
                  ref={consentRef}
                  type="checkbox"
                  id="consent"
                  checked={consent}
                  onChange={e => setConsent(e.target.checked)}
                  aria-invalid={!!errors.consent}
                  aria-describedby={errors.consent ? 'consent-error' : undefined}
                />
                <span>I Agree to the Terms of Service and Privacy Policy.</span>
              </label>
              <p className="form-hint">
                <Link to="/terms">Terms of Service</Link> · <Link to="/privacy">Privacy Policy</Link>
              </p>
              {errors.consent && (
                <p id="consent-error" className="form-error" role="alert">
                  {errors.consent}
                </p>
              )}
            </div>

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="auth-footer">
            Already Have an Account? <Link to="/login">Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
