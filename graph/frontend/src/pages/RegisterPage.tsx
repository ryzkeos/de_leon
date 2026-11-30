import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../state/auth';
import { useToast } from '../state/toast';
import type { SportType } from '../types';
import { SPORT_TYPES, sportLabel, todayISO } from '../lib/format';
import { BrandMark } from '../components/ui/BrandMark';
import { TextField } from '../components/ui/TextField';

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
              <BrandMark size={38} />
              <span className="brand-text">
                <strong>Court</strong>Finder
              </span>
            </Link>
            <h1>Create Account</h1>
            <p>Join Thousands of Players Finding Their Perfect Court.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <TextField
              ref={nameRef}
              type="text"
              id="name"
              name="name"
              label="Full Name"
              value={formData.name}
              onChange={handleChange}
              autoComplete="name"
              disabled={loading}
              error={errors.name}
            />

            <TextField
              ref={emailRef}
              type="email"
              id="email"
              name="email"
              label="Email"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              disabled={loading}
              error={errors.email}
            />

            <TextField
              ref={passwordRef}
              type="password"
              id="password"
              name="password"
              label="Password"
              value={formData.password}
              onChange={handleChange}
              autoComplete="new-password"
              disabled={loading}
              error={errors.password}
              hint="At Least 8 Characters With Uppercase, Lowercase, and a Number."
            />

            <TextField
              ref={confirmRef}
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              label="Confirm Password"
              value={formData.confirmPassword}
              onChange={handleChange}
              autoComplete="new-password"
              disabled={loading}
              error={errors.confirmPassword}
            />

            <TextField
              ref={phoneRef}
              type="tel"
              id="phone"
              name="phone"
              label="Phone (Optional)"
              value={formData.phone}
              onChange={handleChange}
              autoComplete="tel"
              disabled={loading}
              error={errors.phone}
            />

            <TextField
              type="date"
              id="dateOfBirth"
              name="dateOfBirth"
              label="Date of Birth (Optional)"
              value={formData.dateOfBirth}
              onChange={handleChange}
              max={todayISO()}
              disabled={loading}
            />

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
