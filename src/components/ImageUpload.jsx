import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { IMAGE_TYPES } from '../utils/constants';
import { validateImageFile } from '../utils/validation';

// Lets the user pick one image, validates it, and shows a preview.
export default function ImageUpload({ file, existingUrl, onFileChange, onRemoveExisting, error }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [localError, setLocalError] = useState(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!file) { setPreview(null); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handleFile(selected) {
    if (!selected) return;
    const problem = validateImageFile(selected);
    setLocalError(problem);
    if (!problem) onFileChange(selected);
    if (inputRef.current) inputRef.current.value = '';
  }

  const shownUrl = preview || existingUrl;

  if (shownUrl) {
    return (
      <div className="image-preview">
        <img src={shownUrl} alt="Selected issue" />
        <button
          type="button"
          className="image-remove"
          aria-label="Remove image"
          onClick={() => (file ? onFileChange(null) : onRemoveExisting?.())}
        >
          <X size={16} />
        </button>
        {file && <span className="image-name">{file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</span>}
      </div>
    );
  }

  return (
    <div>
      <div
        className={`dropzone ${dragging ? 'dragging' : ''} ${error || localError ? 'has-error' : ''}`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files?.[0]); }}
        role="button"
        tabIndex={0}
      >
        <ImagePlus size={28} />
        <strong>Click to upload or drag a photo here</strong>
        <span className="muted small">JPG, PNG or WEBP · max 5 MB</span>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        hidden
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      {(localError || error) && <p className="field-error">{localError || error}</p>}
    </div>
  );
}
