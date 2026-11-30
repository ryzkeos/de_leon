import { useState, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../state/auth';
import { useToast } from '../state/toast';
import { BrandMark } from '../components/ui/BrandMark';
import { TextField } from '../components/ui/TextField';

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
              <BrandMark size={38} />
              <span className="brand-text">
                <strong>Court</strong>Finder
              </span>
            </Link>
            <h1>Welcome Back</h1>
            <p>Sign In to Your Account to Continue.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <TextField
              ref={emailRef}
              type="email"
              id="email"
              name="email"
              label="Email"
              value={email}
              onChange={e => setEmail(e.target.value)}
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
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              disabled={loading}
              error={errors.password}
            />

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
