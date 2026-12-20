import { useEffect, useRef, useState } from 'react';
import { MapPinned, Send } from 'lucide-react';
import LocationPicker from './LocationPicker';
import ImageUpload from './ImageUpload';
import PriorityScore from './PriorityScore';
import DuplicateWarning from './DuplicateWarning';
import { Spinner } from './Loader';
import { CATEGORIES, PRIORITIES } from '../utils/constants';
import { validateIssueForm } from '../utils/validation';
import { findSimilarIssues } from '../utils/duplicates';
import { formatCoords } from '../utils/format';
import { getDuplicateCandidates } from '../services/issueService';
import { reverseGeocode } from '../services/geocodeService';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../utils/errors';

const EMPTY = {
  title: '', category: '', description: '', address: '',
  latitude: '', longitude: '', priority: 'medium',
};

export default function IssueForm({
  initialValues, initialImageUrl = null, excludeId, voteCount = 0,
  submitting, submitLabel = 'Submit report', onSubmit,
}) {
  const toast = useToast();
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [imageFile, setImageFile] = useState(null);
  const [existingImage, setExistingImage] = useState(initialImageUrl);
  const [errors, setErrors] = useState({});
  const [duplicates, setDuplicates] = useState([]);
  const [geocoding, setGeocoding] = useState(false);
  const candidatesCache = useRef({});

  const set = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((err) => ({ ...err, [key]: undefined }));
  };

  function setLocation(lat, lng) {
    setValues((v) => ({ ...v, latitude: lat.toFixed(6), longitude: lng.toFixed(6) }));
    setErrors((err) => ({ ...err, location: undefined }));
  }

  // ---- Duplicate detection (debounced) ----
  const debounced = useDebounce(values, 600);
  useEffect(() => {
    const { category, title, address } = debounced;
    if (!category || (title.trim().length < 4 && address.trim().length < 4 && !debounced.latitude)) {
      setDuplicates([]);
      return;
    }
    let active = true;
    (async () => {
      try {
        if (!candidatesCache.current[category]) {
          candidatesCache.current[category] = await getDuplicateCandidates(category);
        }
        const draft = {
          ...debounced,
          latitude: debounced.latitude === '' ? null : Number(debounced.latitude),
          longitude: debounced.longitude === '' ? null : Number(debounced.longitude),
        };
        if (active) setDuplicates(findSimilarIssues(draft, candidatesCache.current[category], excludeId));
      } catch {
        // Duplicate checks are a helper only - failures should not block the form.
      }
    })();
    return () => { active = false; };
  }, [debounced, excludeId]);

  async function fillAddressFromPin() {
    if (values.latitude === '') return;
    setGeocoding(true);
    try {
      const address = await reverseGeocode(values.latitude, values.longitude);
      setValues((v) => ({ ...v, address }));
      setErrors((err) => ({ ...err, address: undefined }));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setGeocoding(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const validation = validateIssueForm(values, imageFile);
    setErrors(validation);
    if (Object.keys(validation).length) {
      toast.error('Please fix the highlighted fields.');
      document.querySelector('.field-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    onSubmit({ values, imageFile, existingImage });
  }

  return (
    <form className="issue-form" onSubmit={handleSubmit} noValidate>
      <div className="form-main">
        <section className="card form-section">
          <h2 className="section-title">1. What is the problem?</h2>
          <div className="field">
            <label htmlFor="title">Title *</label>
            <input
              id="title" value={values.title} onChange={set('title')} maxLength={120}
              placeholder="e.g. Deep pothole on Nizami Street" className={errors.title ? 'invalid' : ''}
            />
            <div className="field-foot">
              {errors.title ? <p className="field-error">{errors.title}</p> : <span />}
              <span className="muted small">{values.title.length}/120</span>
            </div>
          </div>

          <div className="field">
            <label>Category *</label>
            <div className={`category-grid ${errors.category ? 'invalid' : ''}`}>
              {CATEGORIES.map((c) => {
                const Icon = c.icon;
                return (
                  <button
                    type="button" key={c.value}
                    className={`category-option ${values.category === c.value ? 'selected' : ''}`}
                    onClick={() => { setValues((v) => ({ ...v, category: c.value })); setErrors((er) => ({ ...er, category: undefined })); }}
                  >
                    <Icon size={20} /> <span>{c.label}</span>
                  </button>
                );
              })}
            </div>
            {errors.category && <p className="field-error">{errors.category}</p>}
          </div>

          <div className="field">
            <label htmlFor="description">Description *</label>
            <textarea
              id="description" rows={5} value={values.description} onChange={set('description')} maxLength={2000}
              placeholder="Describe the problem, how long it has existed and why it matters..."
              className={errors.description ? 'invalid' : ''}
            />
            <div className="field-foot">
              {errors.description ? <p className="field-error">{errors.description}</p> : <span />}
              <span className="muted small">{values.description.length}/2000</span>
            </div>
          </div>
        </section>

        <section className="card form-section">
          <h2 className="section-title">2. Where is it?</h2>
          <p className="muted small">Click on the map to drop a pin, or drag the pin to adjust it.</p>
          <LocationPicker latitude={values.latitude} longitude={values.longitude} onChange={setLocation} />
          {errors.location && <p className="field-error">{errors.location}</p>}

          <div className="form-row">
            <div className="field">
              <label htmlFor="latitude">Latitude</label>
              <input id="latitude" value={values.latitude} onChange={set('latitude')} placeholder="40.4093" inputMode="decimal" />
            </div>
            <div className="field">
              <label htmlFor="longitude">Longitude</label>
              <input id="longitude" value={values.longitude} onChange={set('longitude')} placeholder="49.8671" inputMode="decimal" />
            </div>
          </div>

          <div className="field">
            <label htmlFor="address">Address or landmark *</label>
            <div className="input-with-button">
              <input
                id="address" value={values.address} onChange={set('address')} maxLength={255}
                placeholder="e.g. Nizami Street 25, Sabail, Baku" className={errors.address ? 'invalid' : ''}
              />
              <button
                type="button" className="btn btn-secondary btn-sm" onClick={fillAddressFromPin}
                disabled={values.latitude === '' || geocoding} title="Fill the address from the map pin"
              >
                {geocoding ? <Spinner size={14} /> : <MapPinned size={16} />} From pin
              </button>
            </div>
            {errors.address && <p className="field-error">{errors.address}</p>}
          </div>
        </section>

        <section className="card form-section">
          <h2 className="section-title">3. Add a photo <span className="muted small">(optional)</span></h2>
          <ImageUpload
            file={imageFile}
            existingUrl={existingImage}
            onFileChange={(f) => { setImageFile(f); setErrors((er) => ({ ...er, image: undefined })); }}
            onRemoveExisting={() => setExistingImage(null)}
            error={errors.image}
          />
        </section>
      </div>

      <aside className="form-side">
        <section className="card form-section">
          <h2 className="section-title">Priority *</h2>
          <div className="priority-options">
            {PRIORITIES.map((p) => (
              <label key={p.value} className={`priority-option priority-${p.value} ${values.priority === p.value ? 'selected' : ''}`}>
                <input type="radio" name="priority" value={p.value} checked={values.priority === p.value} onChange={set('priority')} />
                {p.label}
              </label>
            ))}
          </div>
          {errors.priority && <p className="field-error">{errors.priority}</p>}
          {values.category && (
            <PriorityScore priority={values.priority} category={values.category} voteCount={voteCount} />
          )}
          {values.latitude !== '' && (
            <p className="muted small coords-line">Pin: {formatCoords(values.latitude, values.longitude)}</p>
          )}
        </section>

        <DuplicateWarning matches={duplicates} />

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          {submitting ? <Spinner size={18} /> : <Send size={18} />}
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </aside>
    </form>
  );
}
