import { useState, useEffect, useCallback, useRef } from 'react';
import { PH_COUNTRY, PH_CURRENCY, PH_ZIP_PATTERN } from '../lib/philippines';
import { isAcceptedImage } from '../lib/image_files';
import { PageLoading } from '../components/ui/PageLoading';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../state/auth';
import { api } from '../lib/api';
import { useToast } from '../state/toast';
import type { Court } from '../types';
import {
  CourtForm,
  DEFAULT_OPENING_HOURS,
  MAX_IMAGES,
  MAX_IMAGE_BYTES,
  type CourtFormValues,
} from '../components/court/CourtForm';

function toFormValues(court: Court): CourtFormValues {
  return {
    name: court.name || '',
    description: court.description || '',
    sportType: court.sportType,
    courtType: court.courtType,
    surface: court.surface,
    address: {
      street: court.address?.street || '',
      city: court.address?.city || '',
      state: court.address?.state || '',
      postalCode: court.address?.postalCode || '',
      country: PH_COUNTRY,
    },
    coordinates: {
      lat: court.coordinates?.lat || 0,
      lng: court.coordinates?.lng || 0,
    },
    amenities: court.amenities || [],
    hourlyRate: court.hourlyRate || 0,
    currency: PH_CURRENCY,
    openingHours: { ...DEFAULT_OPENING_HOURS, ...(court.openingHours || {}) },
    contactPhone: court.contactPhone || '',
    contactEmail: court.contactEmail || '',
    website: court.website || '',
  };
}

export function EditCourtPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [court, setCourt] = useState<Court | null>(null);
  const [values, setValues] = useState<CourtFormValues | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const previewsRef = useRef<string[]>([]);
  previewsRef.current = previews;

  useEffect(() => () => previewsRef.current.forEach(url => URL.revokeObjectURL(url)), []);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isAuthenticated && !authLoading) {
      navigate('/login', { state: { from: `/court/${id}/edit` } });
    }
  }, [isAuthenticated, authLoading, navigate, id]);

  const loadCourt = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await api.courts.get(id!);
      setCourt(data);
      setValues(toFormValues(data));
      setExistingImages(data.images || []);
    } catch (error: any) {
      setLoadError(error?.message || 'The Court Could Not Be Loaded.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id && isAuthenticated) loadCourt();
  }, [id, isAuthenticated, loadCourt]);

  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};
    if (!values) return false;
    if (!values.name.trim()) newErrors.name = 'Court Name Is Required.';
    if (!values.description.trim()) newErrors.description = 'Description Is Required.';
    else if (values.description.trim().length < 10) {
      newErrors.description = 'Description Must Be at Least 10 Characters.';
    }
    if (!values.address.street.trim()) newErrors.street = 'Street and Barangay Is Required.';
    if (!values.address.city.trim()) newErrors.city = 'City or Municipality Is Required.';
    if (!values.address.state.trim()) newErrors.state = 'Select a Province or Region.';
    if (!values.address.postalCode.trim()) newErrors.postalCode = 'ZIP Code Is Required.';
    else if (!PH_ZIP_PATTERN.test(values.address.postalCode.trim())) newErrors.postalCode = 'Enter a 4 Digit ZIP Code.';
    if (values.hourlyRate <= 0) newErrors.hourlyRate = 'Hourly Rate Must Be Greater Than 0.';
    if (existingImages.length + files.length === 0) {
      newErrors.images = 'At Least One Photo Is Required.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [values, existingImages, files]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!values) return;
    if (!validate()) {
      setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }

    setSaving(true);
    try {
      await api.courts.update(id!, values, files, imagesToDelete);
      showToast('success', 'Court Updated', 'Your Court Details Have Been Saved.');
      navigate('/my-courts');
    } catch (error: any) {
      showToast('error', 'Update Failed', error?.message || 'The Court Could Not Be Updated.');
    } finally {
      setSaving(false);
    }
  };

  const handleFilesSelected = (selected: File[]) => {
    const accepted: File[] = [];
    let rejected = 0;

    for (const file of selected) {
      if (!isAcceptedImage(file)) {
        rejected += 1;
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        rejected += 1;
        continue;
      }
      if (existingImages.length + files.length + accepted.length >= MAX_IMAGES) {
        rejected += 1;
        continue;
      }
      accepted.push(file);
    }

    if (rejected > 0) {
      showToast(
        'warning',
        'Some Photos Were Skipped',
        `${rejected} File${rejected === 1 ? ' Was' : 's Were'} Not a JPG, PNG or WebP Image, Too Large, or Over the ${MAX_IMAGES} Photo Limit.`,
      );
    }

    if (accepted.length === 0) return;

    setFiles(prev => [...prev, ...accepted]);
    setPreviews(prev => [
      ...prev,
      ...accepted.map(file => URL.createObjectURL(file)),
    ]);
  };

  const removeNewImage = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => {
      const removed = prev[index];
      if (removed) URL.revokeObjectURL(removed);
      return prev.filter((_, i) => i !== index);
    });
  };

  const removeExistingImage = (url: string) => {
    setImagesToDelete(prev => [...prev, url]);
    setExistingImages(prev => prev.filter(image => image !== url));
  };

  if (loading) return <PageLoading />;

  if (loadError || !values) {
    return (
      <div className="court-detail-not-found">
        <h1 className="not-found-code">404</h1>
        <h2 className="page-title">Court Not Found</h2>
        <p>{loadError || 'This Court Is No Longer Available.'}</p>
        <Link to="/my-courts" className="btn btn-primary">
          Back to My Courts
        </Link>
      </div>
    );
  }

  return (
    <div className="edit-court-page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Edit Court</h1>
            <p className="page-subtitle">Update the Details of {court?.name}.</p>
          </div>
        </div>

        <CourtForm
          values={values}
          onChange={setValues}
          errors={errors}
          existingImages={existingImages}
          onRemoveExistingImage={removeExistingImage}
          newPreviews={previews}
          onRemoveNewImage={removeNewImage}
          onFilesSelected={handleFilesSelected}
          onSubmit={handleSubmit}
          saving={saving}
          submitLabel="Save Changes"
          savingLabel="Saving Changes..."
          onCancel={() => navigate('/my-courts')}
        />
      </div>
    </div>
  );
}
