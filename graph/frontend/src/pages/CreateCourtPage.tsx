import { useState, useEffect, useCallback, useRef } from 'react';
import { PH_ZIP_PATTERN } from '../lib/philippines';
import { isAcceptedImage } from '../lib/image_files';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../state/auth';
import { api } from '../lib/api';
import { useToast } from '../state/toast';
import {
  CourtForm,
  EMPTY_COURT_FORM,
  MAX_IMAGES,
  MAX_IMAGE_BYTES,
  type CourtFormValues,
} from '../components/court/CourtForm';

export function CreateCourtPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [values, setValues] = useState<CourtFormValues>(EMPTY_COURT_FORM);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const previewsRef = useRef<string[]>([]);
  previewsRef.current = previews;

  useEffect(() => () => previewsRef.current.forEach(url => URL.revokeObjectURL(url)), []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated && !authLoading) {
      navigate('/login', { state: { from: '/court/create' } });
    }
  }, [isAuthenticated, authLoading, navigate]);

  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};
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
    if (files.length === 0) newErrors.images = 'At Least One Photo Is Required.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [values, files]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }

    setSaving(true);
    try {
      await api.courts.create(values, files);
      showToast('success', 'Court Created', 'Your Court Has Been Listed on Court Finder.');
      navigate('/my-courts');
    } catch (error: any) {
      showToast('error', 'Creation Failed', error?.message || 'The Court Could Not Be Created.');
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
      if (files.length + accepted.length >= MAX_IMAGES) {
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

  return (
    <div className="create-court-page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">List Your Court</h1>
            <p className="page-subtitle">Fill in the Details Below to List Your Court on Court Finder.</p>
          </div>
        </div>

        <CourtForm
          values={values}
          onChange={setValues}
          errors={errors}
          newPreviews={previews}
          onRemoveNewImage={removeNewImage}
          onFilesSelected={handleFilesSelected}
          onSubmit={handleSubmit}
          saving={saving}
          submitLabel="List Court"
          savingLabel="Creating Court..."
          onCancel={() => navigate('/my-courts')}
          requireImage
        />
      </div>
    </div>
  );
}
