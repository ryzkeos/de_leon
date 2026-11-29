import { useState, useRef } from 'react';
import type { Amenity, CourtSurface, CourtType, OsmCandidate, SportType } from '../../types';
import { LocationPicker } from '../map/LocationPicker';
import { Section } from '../ui/Section';
import {
  ALL_AMENITIES,
  COURT_SURFACES,
  COURT_TYPE_VALUES,
  SPORT_TYPES,
  amenityLabel,
  courtTypeLabel,
  sportLabel,
  surfaceLabel,
} from '../../lib/format';

export interface DayHours {
  open: string;
  close: string;
  isClosed: boolean;
}

export type OpeningHours = Record<string, DayHours>;

export interface CourtFormValues {
  name: string;
  description: string;
  sportType: SportType;
  courtType: CourtType;
  surface: CourtSurface;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  coordinates: { lat: number; lng: number };
  amenities: Amenity[];
  hourlyRate: number;
  currency: string;
  openingHours: OpeningHours;
  contactPhone: string;
  contactEmail: string;
  website: string;
}

const DAYS = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
] as const;

const DAY_LABELS: Record<string, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

export const MAX_IMAGES = 10;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export const DEFAULT_OPENING_HOURS: OpeningHours = {
  monday: { open: '06:00', close: '22:00', isClosed: false },
  tuesday: { open: '06:00', close: '22:00', isClosed: false },
  wednesday: { open: '06:00', close: '22:00', isClosed: false },
  thursday: { open: '06:00', close: '22:00', isClosed: false },
  friday: { open: '06:00', close: '22:00', isClosed: false },
  saturday: { open: '08:00', close: '20:00', isClosed: false },
  sunday: { open: '08:00', close: '20:00', isClosed: false },
};

export const EMPTY_COURT_FORM: CourtFormValues = {
  name: '',
  description: '',
  sportType: 'tennis',
  courtType: 'outdoor',
  surface: 'hard',
  address: { street: '', city: '', state: '', postalCode: '', country: 'USA' },
  coordinates: { lat: 0, lng: 0 },
  amenities: [],
  hourlyRate: 25,
  currency: 'USD',
  openingHours: DEFAULT_OPENING_HOURS,
  contactPhone: '',
  contactEmail: '',
  website: '',
};

interface CourtFormProps {
  values: CourtFormValues;
  onChange: (values: CourtFormValues) => void;
  errors: Record<string, string>;
  existingImages?: string[];
  onRemoveExistingImage?: (url: string) => void;
  newPreviews: string[];
  onRemoveNewImage?: (index: number) => void;
  onFilesSelected: (files: File[]) => void;
  onSubmit: (e: React.FormEvent) => void;
  saving: boolean;
  submitLabel: string;
  savingLabel: string;
  onCancel: () => void;
  /** Shown under the photo picker. Create requires at least one photo. */
  requireImage?: boolean;
}

export function CourtForm({
  values,
  onChange,
  errors,
  existingImages = [],
  onRemoveExistingImage,
  newPreviews,
  onRemoveNewImage,
  onFilesSelected,
  onSubmit,
  saving,
  submitLabel,
  savingLabel,
  onCancel,
  requireImage = false,
}: CourtFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof CourtFormValues>(key: K, value: CourtFormValues[K]) =>
    onChange({ ...values, [key]: value });

  const setAddress = (key: keyof CourtFormValues['address'], value: string) =>
    onChange({ ...values, address: { ...values.address, [key]: value } });

  const setCoordinates = (key: keyof CourtFormValues['coordinates'], value: number) =>
    onChange({ ...values, coordinates: { ...values.coordinates, [key]: value } });

  const selectLocation = (lat: number, lng: number, place?: OsmCandidate) => {
    const next: CourtFormValues = { ...values, coordinates: { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) } };
    if (place?.name && !values.name.trim()) next.name = place.name;
    if (place?.sportType && (SPORT_TYPES as string[]).includes(place.sportType)) next.sportType = place.sportType as CourtFormValues['sportType'];
    onChange(next);
  };

  const setDay = (day: string, patch: Partial<DayHours>) =>
    onChange({
      ...values,
      openingHours: { ...values.openingHours, [day]: { ...values.openingHours[day], ...patch } },
    });

  const toggleAmenity = (amenity: Amenity, checked: boolean) =>
    onChange({
      ...values,
      amenities: checked
        ? [...values.amenities, amenity]
        : values.amenities.filter(value => value !== amenity),
    });

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilesSelected(Array.from(e.target.files || []));
    // Reset so choosing the same file twice still fires a change event.
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const imageCount = existingImages.length + newPreviews.length;

  return (
    <form onSubmit={onSubmit} noValidate>
      <Section title="Basic Information">
        <div className="form-field">
          <label htmlFor="court-name" className="form-label">Court Name *</label>
          <input
            type="text"
            id="court-name"
            name="name"
            className={`input ${errors.name ? 'input-error' : ''}`}
            value={values.name}
            onChange={e => set('name', e.target.value)}
            placeholder="e.g., Center Court Tennis Club"
            disabled={saving}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'court-name-error' : undefined}
          />
          {errors.name && <p id="court-name-error" className="form-error" role="alert">{errors.name}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="court-description" className="form-label">Description *</label>
          <textarea
            id="court-description"
            name="description"
            className={`textarea ${errors.description ? 'input-error' : ''}`}
            value={values.description}
            onChange={e => set('description', e.target.value)}
            rows={4}
            placeholder="Describe Your Court, Its Features, and What Makes It Special."
            disabled={saving}
            aria-invalid={!!errors.description}
            aria-describedby={errors.description ? 'court-description-error' : undefined}
          />
          {errors.description && (
            <p id="court-description-error" className="form-error" role="alert">{errors.description}</p>
          )}
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="court-sport" className="form-label">Sport *</label>
            <select
              id="court-sport"
              name="sportType"
              className="select"
              value={values.sportType}
              onChange={e => set('sportType', e.target.value as SportType)}
              disabled={saving}
            >
              {SPORT_TYPES.map(sport => (
                <option key={sport} value={sport}>{sportLabel(sport)}</option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="court-type" className="form-label">Court Type *</label>
            <select
              id="court-type"
              name="courtType"
              className="select"
              value={values.courtType}
              onChange={e => set('courtType', e.target.value as CourtType)}
              disabled={saving}
            >
              {COURT_TYPE_VALUES.map(type => (
                <option key={type} value={type}>{courtTypeLabel(type)}</option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="court-surface" className="form-label">Surface *</label>
            <select
              id="court-surface"
              name="surface"
              className="select"
              value={values.surface}
              onChange={e => set('surface', e.target.value as CourtSurface)}
              disabled={saving}
            >
              {COURT_SURFACES.map(surface => (
                <option key={surface} value={surface}>{surfaceLabel(surface)}</option>
              ))}
            </select>
          </div>
        </div>
      </Section>

      <Section title="Location">
        <div className="form-field">
          <label htmlFor="court-street" className="form-label">Street Address *</label>
          <input
            type="text"
            id="court-street"
            name="street"
            className={`input ${errors.street ? 'input-error' : ''}`}
            value={values.address.street}
            onChange={e => setAddress('street', e.target.value)}
            placeholder="123 Main Street"
            disabled={saving}
            aria-invalid={!!errors.street}
            aria-describedby={errors.street ? 'court-street-error' : undefined}
          />
          {errors.street && <p id="court-street-error" className="form-error" role="alert">{errors.street}</p>}
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="court-city" className="form-label">City *</label>
            <input
              type="text"
              id="court-city"
              name="city"
              className={`input ${errors.city ? 'input-error' : ''}`}
              value={values.address.city}
              onChange={e => setAddress('city', e.target.value)}
              placeholder="New York"
              disabled={saving}
              aria-invalid={!!errors.city}
              aria-describedby={errors.city ? 'court-city-error' : undefined}
            />
            {errors.city && <p id="court-city-error" className="form-error" role="alert">{errors.city}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="court-state" className="form-label">State or Province</label>
            <input
              type="text"
              id="court-state"
              name="state"
              className="input"
              value={values.address.state}
              onChange={e => setAddress('state', e.target.value)}
              placeholder="NY"
              disabled={saving}
            />
          </div>

          <div className="form-field">
            <label htmlFor="court-postal" className="form-label">Postal Code *</label>
            <input
              type="text"
              id="court-postal"
              name="postalCode"
              className={`input ${errors.postalCode ? 'input-error' : ''}`}
              value={values.address.postalCode}
              onChange={e => setAddress('postalCode', e.target.value)}
              placeholder="10001"
              disabled={saving}
              aria-invalid={!!errors.postalCode}
              aria-describedby={errors.postalCode ? 'court-postal-error' : undefined}
            />
            {errors.postalCode && (
              <p id="court-postal-error" className="form-error" role="alert">{errors.postalCode}</p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="court-country" className="form-label">Country</label>
            <select
              id="court-country"
              name="country"
              className="select"
              value={values.address.country}
              onChange={e => setAddress('country', e.target.value)}
              disabled={saving}
            >
              <option value="USA">United States</option>
              <option value="CAN">Canada</option>
              <option value="GBR">United Kingdom</option>
              <option value="AUS">Australia</option>
            </select>
          </div>
        </div>

        <div className="form-field">
          <span className="form-label">Location on the Map</span>
          <LocationPicker value={values.coordinates} onSelect={selectLocation} disabled={saving} />
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="court-lat" className="form-label">Latitude</label>
              <input
                type="number"
                step="any"
                id="court-lat"
                className="input"
                value={values.coordinates.lat}
                onChange={e => setCoordinates('lat', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>
            <div className="form-field">
              <label htmlFor="court-lng" className="form-label">Longitude</label>
              <input
                type="number"
                step="any"
                id="court-lng"
                className="input"
                value={values.coordinates.lng}
                onChange={e => setCoordinates('lng', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>
          </div>
          <p className="form-hint">These fill in when you use the map. Leave as 0, 0 if you do not know the location yet.</p>
        </div>
      </Section>

      <Section title="Pricing and Availability">
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="court-rate" className="form-label">Hourly Rate *</label>
            <div className="input-with-symbol">
              <span className="input-symbol" aria-hidden="true">$</span>
              <input
                type="number"
                id="court-rate"
                name="hourlyRate"
                className={`input ${errors.hourlyRate ? 'input-error' : ''}`}
                value={values.hourlyRate}
                onChange={e => set('hourlyRate', parseFloat(e.target.value) || 0)}
                min="1"
                max="1000"
                disabled={saving}
                aria-invalid={!!errors.hourlyRate}
                aria-describedby={errors.hourlyRate ? 'court-rate-error' : undefined}
              />
            </div>
            {errors.hourlyRate && (
              <p id="court-rate-error" className="form-error" role="alert">{errors.hourlyRate}</p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="court-currency" className="form-label">Currency</label>
            <select
              id="court-currency"
              name="currency"
              className="select"
              value={values.currency}
              onChange={e => set('currency', e.target.value)}
              disabled={saving}
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="CAD">CAD ($)</option>
              <option value="AUD">AUD ($)</option>
            </select>
          </div>
        </div>

        <div className="form-field">
          <span className="form-label">Opening Hours</span>
          <div className="opening-hours-grid">
            {DAYS.map(day => {
              const hours = values.openingHours[day];
              return (
                <div key={day} className="day-hours">
                  <label className="day-label">
                    <input
                      type="checkbox"
                      checked={!hours.isClosed}
                      onChange={e => setDay(day, { isClosed: !e.target.checked })}
                      disabled={saving}
                    />
                    <span>{DAY_LABELS[day]}</span>
                  </label>
                  <div className={`day-times${hours.isClosed ? ' day-times-disabled' : ''}`}>
                    <label className="visually-hidden" htmlFor={`${day}-open`}>{DAY_LABELS[day]} Opening Time</label>
                    <input
                      id={`${day}-open`}
                      type="time"
                      className="input input-sm"
                      value={hours.open}
                      onChange={e => setDay(day, { open: e.target.value })}
                      disabled={saving || hours.isClosed}
                    />
                    <span>to</span>
                    <label className="visually-hidden" htmlFor={`${day}-close`}>{DAY_LABELS[day]} Closing Time</label>
                    <input
                      id={`${day}-close`}
                      type="time"
                      className="input input-sm"
                      value={hours.close}
                      onChange={e => setDay(day, { close: e.target.value })}
                      disabled={saving || hours.isClosed}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Section>

      <Section title="Amenities">
        <p className="form-hint">Select Every Amenity Available at Your Court.</p>
        <div className="amenities-grid">
          {ALL_AMENITIES.map(amenity => (
            <label key={amenity} className="amenity-option">
              <input
                type="checkbox"
                name={amenity}
                checked={values.amenities.includes(amenity)}
                onChange={e => toggleAmenity(amenity, e.target.checked)}
                disabled={saving}
              />
              <span>{amenityLabel(amenity)}</span>
            </label>
          ))}
        </div>
      </Section>

      <Section title="Contact Information">
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="court-phone" className="form-label">Phone</label>
            <input
              type="tel"
              id="court-phone"
              className="input"
              value={values.contactPhone}
              onChange={e => set('contactPhone', e.target.value)}
              placeholder="+1 (555) 000-0000"
              disabled={saving}
            />
          </div>
          <div className="form-field">
            <label htmlFor="court-email" className="form-label">Email</label>
            <input
              type="email"
              id="court-email"
              className="input"
              value={values.contactEmail}
              onChange={e => set('contactEmail', e.target.value)}
              placeholder="court@example.com"
              disabled={saving}
            />
          </div>
          <div className="form-field">
            <label htmlFor="court-website" className="form-label">Website</label>
            <input
              type="url"
              id="court-website"
              className="input"
              value={values.website}
              onChange={e => set('website', e.target.value)}
              placeholder="https://yourcourt.com"
              disabled={saving}
            />
          </div>
        </div>
      </Section>

      <Section title="Photos">
        <p className="form-hint">
          Upload Up to {MAX_IMAGES} Photos of Your Court. Each Photo Must Be Smaller Than 10 MB.
        </p>
        <div className="image-upload">
          <label className="image-upload-area" htmlFor="court-images">
            <input
              ref={fileInputRef}
              id="court-images"
              type="file"
              accept="image/*"
              multiple
              onChange={handleFiles}
              disabled={saving || imageCount >= MAX_IMAGES}
            />
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="2" />
              <path d="M12 3v18M3 12h18" strokeWidth="1.5" />
            </svg>
            <p>Click to Browse for Photos</p>
            <p className="form-hint">
              JPG, PNG, and WebP up to 10 MB Each. {imageCount} of {MAX_IMAGES} Photos Selected.
            </p>
          </label>

          {existingImages.length > 0 && (
            <div className="image-previews">
              {existingImages.map((url, index) => (
                <div key={url} className="image-preview">
                  <img src={url} alt={`Current Court Photo ${index + 1}`} />
                  <button
                    type="button"
                    className="image-remove"
                    onClick={() => onRemoveExistingImage?.(url)}
                    disabled={saving}
                    aria-label={`Remove Current Photo ${index + 1}`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          {newPreviews.length > 0 && (
            <div className="image-previews">
              {newPreviews.map((preview, index) => (
                <div key={preview} className="image-preview">
                  <img src={preview} alt={`New Court Photo ${index + 1}`} />
                  <button
                    type="button"
                    className="image-remove"
                    onClick={() => onRemoveNewImage?.(index)}
                    disabled={saving}
                    aria-label={`Remove New Photo ${index + 1}`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          {errors.images && <p className="form-error" role="alert">{errors.images}</p>}
          {requireImage && imageCount === 0 && !errors.images && (
            <p className="form-hint">At Least One Photo Is Required to List a Court.</p>
          )}
        </div>
      </Section>

      <div className="form-actions-bar">
        <button type="button" className="btn btn-outline btn-lg" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
          {saving ? savingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
