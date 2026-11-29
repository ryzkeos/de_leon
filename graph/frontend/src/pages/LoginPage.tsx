import { useState, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../state/auth';
import { useToast } from '../state/toast';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // Callers pass either a plain path or a location-shaped object.
  const state = location.state as any;
  const from =
    typeof state?.from === 'string'
      ? state.from
      : state?.from?.pathname || '/explore';

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!email) newErrors.email = 'Email Is Required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Invalid Email Format.';
    if (!password) newErrors.password = 'Password Is Required.';
    else if (password.length < 8) newErrors.password = 'Password Must Be at Least 8 Characters.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      (errors.email ? emailRef : passwordRef).current?.focus();
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      showToast('success', 'Welcome Back', 'You Have Been Logged In Successfully.');
      navigate(from, { replace: true });
    } catch (error: any) {
      showToast('error', 'Login Failed', error?.message || 'Invalid Email or Password.');
    } finally {
      setLoading(false);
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
            <h1>Welcome Back</h1>
            <p>Sign In to Your Account to Continue.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="form-field">
              <label htmlFor="email" className="form-label">Email</label>
              <input
                ref={emailRef}
                type="email"
                id="email"
                name="email"
                className={`input ${errors.email ? 'input-error' : ''}`}
                value={email}
                onChange={e => setEmail(e.target.value)}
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
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                disabled={loading}
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'password-error' : undefined}
              />
              {errors.password && (
                <p id="password-error" className="form-error" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <p className="auth-footer">
            Don&apos;t Have an Account? <Link to="/register">Sign Up</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
