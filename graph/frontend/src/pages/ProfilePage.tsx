import { useState, useEffect, useRef } from 'react';
import { IMAGE_ACCEPT, IMAGE_FORMAT_HINT, isAcceptedImage } from '../lib/image_files';
import { PageLoading } from '../components/ui/PageLoading';
import { useAuth } from '../state/auth';
import { useToast } from '../state/toast';
import { api } from '../lib/api';
import type { SportType } from '../types';
import { Section } from '../components/ui/Section';
import { SPORT_TYPES, sportLabel, todayISO } from '../lib/format';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export function ProfilePage() {
  const { user, updateProfile, setUser, isLoading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    preferredSports: [] as SportType[],
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    setFormData({
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      dateOfBirth: user.dateOfBirth || '',
      preferredSports: user.preferredSports || [],
    });
    // Only a different account resets the form, so an avatar upload keeps unsaved edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    setAvatarPreview(user?.avatarUrl || null);
    setAvatarFile(null);
  }, [user?.avatarUrl]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name Is Required.';
    else if (formData.name.trim().length < 2) newErrors.name = 'Name Must Be at Least 2 Characters.';
    if (!formData.email) newErrors.email = 'Email Is Required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Invalid Email Format.';
    if (formData.phone && !/^\+?[\d\s-]{10,}$/.test(formData.phone)) newErrors.phone = 'Invalid Phone Number.';
    setErrors(newErrors);
    return newErrors;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate();
    if (Object.keys(found).length > 0) {
      if (found.name) nameRef.current?.focus();
      else if (found.email) emailRef.current?.focus();
      else if (found.phone) phoneRef.current?.focus();
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        dateOfBirth: formData.dateOfBirth || undefined,
        preferredSports: formData.preferredSports,
      });
      showToast('success', 'Profile Updated', 'Your Changes Have Been Saved.');
    } catch (error: any) {
      showToast('error', 'Update Failed', error?.message || 'Your Profile Could Not Be Updated.');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    if (!user) return;
    setFormData({
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      dateOfBirth: user.dateOfBirth || '',
      preferredSports: user.preferredSports || [],
    });
    setErrors({});
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isAcceptedImage(file)) {
      showToast('error', 'Invalid File', IMAGE_FORMAT_HINT);
      e.target.value = '';
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      showToast('error', 'File Too Large', 'The Avatar Must Be Smaller Than 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = event => setAvatarPreview(event.target?.result as string);
    reader.readAsDataURL(file);
    setAvatarFile(file);
    e.target.value = '';
  };

  const uploadAvatar = async () => {
    if (!avatarFile || !user) return;
    setUploading(true);
    try {
      const result = await api.users.uploadAvatar(avatarFile);
      const avatarUrl = result.avatarUrl || result.user?.avatarUrl;
      if (!avatarUrl) throw new Error('The Server Did Not Return an Avatar URL.');
      setUser({ ...user, avatarUrl });
      setAvatarFile(null);
      showToast('success', 'Avatar Updated', 'Your Profile Picture Has Been Updated.');
    } catch (error: any) {
      showToast('error', 'Upload Failed', error?.message || 'The Avatar Could Not Be Uploaded.');
    } finally {
      setUploading(false);
    }
  };

  const deleteAvatar = async () => {
    if (!user) return;
    setUploading(true);
    try {
      await api.users.deleteAvatar();
      setUser({ ...user, avatarUrl: undefined });
      setAvatarPreview(null);
      setAvatarFile(null);
      showToast('success', 'Avatar Removed', 'Your Profile Picture Has Been Removed.');
    } catch (error: any) {
      showToast('error', 'Removal Failed', error?.message || 'The Avatar Could Not Be Removed.');
    } finally {
      setUploading(false);
    }
  };

  if (authLoading) {
    return <PageLoading className="profile-loading" />;
  }

  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1).replace('_', ' ')
    : '';

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : 'Unknown';

  return (
    <div className="profile-page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Profile</h1>
            <p className="page-subtitle">Your Account Details and Preferences.</p>
          </div>
        </div>

        <section className="profile-hero" aria-label="Account Summary">
          <div className="profile-avatar-section">
                <div className="avatar-upload">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="" className="avatar avatar-xl" />
                  ) : (
                    <div className="avatar avatar-xl" aria-hidden="true">
                      {user?.name?.charAt(0).toUpperCase() || 'U'}
                    </div>
                  )}
                  <label className="avatar-upload-btn">
                    <input
                      type="file"
                      accept={IMAGE_ACCEPT}
                      onChange={handleAvatarChange}
                      aria-label="Choose a Profile Picture"
                    />
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                  </label>
                </div>

          </div>
          <div className="profile-identity">
            <h2>{user?.name}</h2>
            <p className="profile-email">{user?.email}</p>
            {roleLabel && <span className={`role-badge role-${user?.role}`}>{roleLabel}</span>}
          </div>
          <dl className="profile-facts">
            <div>
              <dt>Account Type</dt>
              <dd>{roleLabel || 'Unknown'}</dd>
            </div>
            <div>
              <dt>Member Since</dt>
              <dd>{memberSince}</dd>
            </div>
          </dl>
          <div className="profile-hero-actions">
                {avatarFile && (
                  <div className="avatar-actions">
                    <button type="button" className="btn btn-primary btn-sm" onClick={uploadAvatar} disabled={uploading}>
                      {uploading ? 'Uploading...' : 'Save Avatar'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setAvatarFile(null);
                        setAvatarPreview(user?.avatarUrl || null);
                      }}
                      disabled={uploading}
                    >
                      Discard
                    </button>
                  </div>
                )}

                {!avatarFile && user?.avatarUrl && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={deleteAvatar} disabled={uploading}>
                    Remove Picture
                  </button>
                )}
          </div>
        </section>

        <form onSubmit={handleSave} noValidate>
          <div className="profile-columns">
            <Section className="profile-panel" title="Personal Information" subtitle="How You Appear Across Court Finder">
                <div className="form-grid">
                  <div className="form-field">
                    <label htmlFor="profile-name" className="form-label">Full Name</label>
                    <input
                      ref={nameRef}
                      type="text"
                      id="profile-name"
                      name="name"
                      className={`input ${errors.name ? 'input-error' : ''}`}
                      value={formData.name}
                      onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      disabled={saving}
                      aria-invalid={!!errors.name}
                      aria-describedby={errors.name ? 'profile-name-error' : undefined}
                    />
                    {errors.name && (
                      <p id="profile-name-error" className="form-error" role="alert">{errors.name}</p>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="profile-email" className="form-label">Email</label>
                    <input
                      ref={emailRef}
                      type="email"
                      id="profile-email"
                      name="email"
                      className={`input ${errors.email ? 'input-error' : ''}`}
                      value={formData.email}
                      onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      disabled={saving}
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? 'profile-email-error' : undefined}
                    />
                    {errors.email && (
                      <p id="profile-email-error" className="form-error" role="alert">{errors.email}</p>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="profile-phone" className="form-label">Phone (Optional)</label>
                    <input
                      ref={phoneRef}
                      type="tel"
                      id="profile-phone"
                      name="phone"
                      className={`input ${errors.phone ? 'input-error' : ''}`}
                      value={formData.phone}
                      onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                      disabled={saving}
                      aria-invalid={!!errors.phone}
                      aria-describedby={errors.phone ? 'profile-phone-error' : undefined}
                    />
                    {errors.phone && (
                      <p id="profile-phone-error" className="form-error" role="alert">{errors.phone}</p>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="profile-dob" className="form-label">Date of Birth (Optional)</label>
                    <input
                      type="date"
                      id="profile-dob"
                      name="dateOfBirth"
                      className="input"
                      value={formData.dateOfBirth}
                      onChange={e => setFormData(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                      max={todayISO()}
                      disabled={saving}
                    />
                  </div>
                </div>

            </Section>
            <Section className="profile-panel" title="Preferred Sports" subtitle="Used to Suggest Courts You Might Like">
                <div className="form-field">
                  <span className="form-label" id="profile-sports-label">Preferred Sports (Optional)</span>
                  <div className="sport-checkboxes" role="group" aria-labelledby="profile-sports-label">
                    {SPORT_TYPES.map(sport => (
                      <label key={sport} className="sport-checkbox">
                        <input
                          type="checkbox"
                          name={sport}
                          checked={formData.preferredSports.includes(sport)}
                          onChange={e => setFormData(prev => ({
                            ...prev,
                            preferredSports: e.target.checked
                              ? [...prev.preferredSports, sport]
                              : prev.preferredSports.filter(value => value !== sport),
                          }))}
                          disabled={saving}
                        />
                        <span>{sportLabel(sport)}</span>
                      </label>
                    ))}
                  </div>
                </div>

            </Section>
          </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-outline" onClick={resetForm} disabled={saving}>
                    Reset Changes
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
        </form>
      </div>
    </div>
  );
}
