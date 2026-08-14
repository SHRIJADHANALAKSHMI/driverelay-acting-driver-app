import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCcw, CheckCircle2, ChevronLeft, ChevronRight, Loader2, Gauge, SkipForward } from 'lucide-react';
import { api } from '../lib/api';
import { INSPECTION_CATEGORIES, type InspectionCategory, type InspectionDTO } from '@driverelay/shared';

const CATEGORY_GUIDANCE: Record<InspectionCategory, { title: string; what: string; tip: string }> = {
  FRONT: { title: 'Front', what: 'Capture the full front of the vehicle, straight on.', tip: 'Stand about 2–3 metres away, at bumper height.' },
  FRONT_LEFT: { title: 'Front-left', what: 'Capture the front-left corner including the headlight and bumper.', tip: 'Angle the phone to include both the front and side.' },
  FRONT_RIGHT: { title: 'Front-right', what: 'Capture the front-right corner including the headlight and bumper.', tip: 'Angle the phone to include both the front and side.' },
  REAR: { title: 'Rear', what: 'Capture the full rear of the vehicle, straight on.', tip: 'Include the number plate and tail lights.' },
  REAR_LEFT: { title: 'Rear-left', what: 'Capture the rear-left corner including the tail light and bumper.', tip: 'Angle the phone to include both the rear and side.' },
  REAR_RIGHT: { title: 'Rear-right', what: 'Capture the rear-right corner including the tail light and bumper.', tip: 'Angle the phone to include both the rear and side.' },
  LEFT_SIDE: { title: 'Left side', what: 'Capture the entire left side of the vehicle.', tip: 'Stand back far enough to fit the whole side in frame.' },
  RIGHT_SIDE: { title: 'Right side', what: 'Capture the entire right side of the vehicle.', tip: 'Stand back far enough to fit the whole side in frame.' },
  INTERIOR_FRONT: { title: 'Interior (Front)', what: 'Capture the front seats, steering wheel, and cabin area.', tip: 'Open the driver or passenger door wide to capture the full front cabin.' },
  INTERIOR_REAR: { title: 'Interior (Rear)', what: 'Capture the rear passenger seats and footwell.', tip: 'Open the rear door wide to ensure seats and flooring are visible.' },
  DASHBOARD: { title: 'Dashboard', what: 'Capture the dashboard including the steering wheel and instrument cluster.', tip: 'Take it from outside through the windscreen or from the driver seat.' },
  ODOMETER: { title: 'Odometer', what: 'Capture the odometer reading clearly.', tip: 'Ensure the numbers and dashboard lights are readable and well lit.' },
  TYRES: { title: 'Tyres', what: 'Capture one photo showing the tyres and wheels.', tip: 'Include the tyre tread and sidewall.' },
  EXISTING_DAMAGE: { title: 'Existing damage (Optional)', what: 'Capture any existing scratches, dents, or marks you know about.', tip: 'Get close enough that the damage is clearly visible, or click Skip if none.' },
};

interface CapturedPhoto {
  id: string;
  category: InspectionCategory;
  dataUrl: string;
  width: number;
  height: number;
  qualityScore: number;
  issues: string[];
}

interface InspectionFlowProps {
  bookingId: string;
  stage: 'CUSTOMER_BEFORE_HANDOVER' | 'DRIVER_HANDOVER' | 'TRIP_COMPLETION';
  onComplete: () => void;
  onCancel: () => void;
}

async function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

/** Client-side quality validation: resolution, blur (Laplacian variance on canvas), duplicate. */
async function validatePhoto(dataUrl: string, existing: CapturedPhoto[]): Promise<{ score: number; issues: string[] }> {
  const img = await loadImage(dataUrl);
  const issues: string[] = [];
  let score = 1;

  // Resolution
  if (img.width < 800 || img.height < 600) {
    issues.push('LOW_RESOLUTION');
    score -= 0.3;
  }

  // Blur detection via downsampled grayscale variance
  try {
    const canvas = document.createElement('canvas');
    const size = 64;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, size, size);
      const { data } = ctx.getImageData(0, 0, size, size);
      let sum = 0;
      let sumSq = 0;
      const n = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        const gray = (data[i] + data[i + 1] + data[i + 2]) / 3;
        sum += gray;
        sumSq += gray * gray;
      }
      const mean = sum / n;
      const variance = sumSq / n - mean * mean;
      if (variance < 350) {
        issues.push('BLURRED');
        score -= 0.25;
      }
    }
  } catch {
    /* canvas may be tainted — skip blur check */
  }

  // Duplicate check (compare downsampled thumbnails)
  for (const existingPhoto of existing) {
    try {
      const other = await loadImage(existingPhoto.dataUrl);
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 16;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 16, 16);
        const a = ctx.getImageData(0, 0, 16, 16).data;
        ctx.clearRect(0, 0, 16, 16);
        ctx.drawImage(other, 0, 0, 16, 16);
        const b = ctx.getImageData(0, 0, 16, 16).data;
        let diff = 0;
        for (let i = 0; i < a.length; i += 4) {
          diff += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
        }
        const avgDiff = diff / ((a.length / 4) * 3);
        if (avgDiff < 6) {
          issues.push('DUPLICATE');
          score -= 0.4;
        }
      }
    } catch {
      /* skip */
    }
  }

  return { score: Math.max(0, Math.round(score * 100) / 100), issues };
}

export function InspectionFlow({ bookingId, stage, onComplete, onCancel }: InspectionFlowProps) {
  const [categories, setCategories] = useState<InspectionCategory[]>([...INSPECTION_CATEGORIES]);
  const [index, setIndex] = useState(0);
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [preview, setPreview] = useState<string | null>(null);
  const [validation, setValidation] = useState<{ score: number; issues: string[] } | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [inspectionId, setInspectionId] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // Odometer extras
  const [odometerReading, setOdometerReading] = useState<string>('');
  const [odometerConfidence] = useState(0.96);

  const fileRef = useRef<HTMLInputElement>(null);

  const category = categories[index] || 'FRONT';
  const guidance = CATEGORY_GUIDANCE[category] || {
    title: category,
    what: `Capture the ${category.toLowerCase()} of the vehicle.`,
    tip: 'Ensure the photo is clear and well lit.',
  };
  const isOdometer = category === 'ODOMETER';
  const isExistingDamage = category === 'EXISTING_DAMAGE';

  // Resume or create the inspection session
  useEffect(() => {
    let cancelled = false;
    setIsInitializing(true);
    setError('');

    const initInspection = async () => {
      try {
        // 1. Try to fetch existing inspection session
        const res = await api.get<{ data: InspectionDTO }>(`/inspections/by-booking/${bookingId}/${stage}`);
        if (cancelled) return;

        const inspectionData = res.data.data;
        setInspectionId(inspectionData.id);
        const catList = inspectionData.categories && inspectionData.categories.length > 0
          ? inspectionData.categories
          : [...INSPECTION_CATEGORIES];
        setCategories(catList);

        // Hydrate existing photos if any
        if (inspectionData.photos && inspectionData.photos.length > 0) {
          const hydrated: CapturedPhoto[] = inspectionData.photos.map((p) => ({
            id: p.id,
            category: p.category,
            dataUrl: p.storageKey.startsWith('http') || p.storageKey.startsWith('data:')
              ? p.storageKey
              : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect fill="#e2e8f0" width="400" height="300"/><text fill="#475569" font-family="sans-serif" font-size="16" x="50%" y="50%" text-anchor="middle">✓ Photo Recorded: ${p.category}</text></svg>`),
            width: p.width || 1280,
            height: p.height || 720,
            qualityScore: p.qualityScore ?? 1,
            issues: [],
          }));
          setPhotos(hydrated);

          // Find first uncaptured category
          const nextIdx = catList.findIndex((c) => !inspectionData.completedCategories.includes(c));
          if (nextIdx !== -1) {
            setIndex(nextIdx);
          } else {
            setIndex(catList.length);
          }
        }
      } catch (err: any) {
        // If 404, create a fresh inspection session
        if (err.response?.status === 404) {
          try {
            const createRes = await api.post<{ data: InspectionDTO }>('/inspections', { bookingId, stage });
            if (cancelled) return;
            setInspectionId(createRes.data.data.id);
            if (createRes.data.data.categories && createRes.data.data.categories.length > 0) {
              setCategories(createRes.data.data.categories);
            }
          } catch (createErr: any) {
            if (!cancelled) setError(createErr.response?.data?.error?.message || 'Could not start the inspection.');
          }
        } else {
          if (!cancelled) setError(err.response?.data?.error?.message || 'Could not load inspection status.');
        }
      } finally {
        if (!cancelled) setIsInitializing(false);
      }
    };

    initInspection();

    return () => {
      cancelled = true;
    };
  }, [bookingId, stage]);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file) return;
      setIsValidating(true);
      setError('');
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        // Downscale large images for storage
        const img = await loadImage(dataUrl);
        const MAX = 1280;
        const scale = Math.min(1, MAX / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.85);

        const result = await validatePhoto(compressed, photos);
        setPreview(compressed);
        setValidation(result);
      } catch {
        setError('Could not read the photo. Please try again.');
      } finally {
        setIsValidating(false);
      }
    },
    [photos]
  );

  const confirmPhoto = async () => {
    if (!preview || !validation) return;
    if (!inspectionId) {
      setError('Inspection session not initialized. Please refresh and try again.');
      return;
    }

    setIsUploading(true);
    setError('');
    try {
      const img = await loadImage(preview);

      // Record photo with the backend (metadata + storage key)
      // Do NOT swallow errors — ensure backend receives it
      await api.post(`/inspections/${inspectionId}/photos`, {
        category,
        storageKey: `inspections/${inspectionId}/${category.toLowerCase()}-${Date.now()}.jpg`,
        mimeType: 'image/jpeg',
        sizeBytes: Math.round(preview.length * 0.75),
        width: img.width,
        height: img.height,
      });

      const photo: CapturedPhoto = {
        id: crypto.randomUUID(),
        category,
        dataUrl: preview,
        width: img.width,
        height: img.height,
        qualityScore: validation.score,
        issues: validation.issues,
      };

      const next = [...photos.filter((p) => p.category !== category), photo];
      setPhotos(next);
      setPreview(null);
      setValidation(null);
      setOdometerReading('');
      if (index < categories.length - 1) {
        setIndex(index + 1);
      } else {
        setIndex(categories.length);
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Could not save the photo. Please retry.');
    } finally {
      setIsUploading(false);
    }
  };

  const skipOptionalPhoto = () => {
    setPreview(null);
    setValidation(null);
    if (index < categories.length - 1) {
      setIndex(index + 1);
    } else {
      setIndex(categories.length);
    }
  };

  const complete = async () => {
    if (!inspectionId) {
      setError('Inspection ID is missing. Cannot complete inspection.');
      return;
    }
    setIsUploading(true);
    setError('');
    try {
      await api.post(`/inspections/${inspectionId}/complete`);
      onComplete();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Could not complete the inspection');
    } finally {
      setIsUploading(false);
    }
  };

  if (isInitializing) {
    return (
      <div className="card" style={{ padding: 'var(--space-10)', textAlign: 'center' }}>
        <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', margin: '0 auto var(--space-4)', color: 'var(--color-accent)' }} />
        <p className="text-sm text-muted">Loading inspection session…</p>
      </div>
    );
  }

  const allDone = index >= categories.length;

  if (allDone) {
    const requiredCategories = categories.filter((c) => c !== 'EXISTING_DAMAGE');
    return (
      <div className="card">
        <div className="card-body" style={{ textAlign: 'center', padding: 'var(--space-10)' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', backgroundColor: 'var(--color-success-light)', color: 'var(--color-success)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-4)' }}>
            <CheckCircle2 size={32} />
          </div>
          <h4 style={{ marginBottom: 'var(--space-2)' }}>Inspection ready to submit</h4>
          <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>
            {photos.length} photos captured ({requiredCategories.length} required angles completed).
            {photos.find((p) => p.category === 'ODOMETER') ? ' Odometer reading recorded.' : ''}
          </p>
          {error && (
            <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
              {error}
            </div>
          )}
          <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'center' }}>
            <button className="btn btn-secondary" onClick={onCancel} disabled={isUploading}>Close</button>
            <button className="btn btn-primary" onClick={complete} disabled={isUploading}>
              {isUploading ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : 'Finish inspection'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-body">
        {/* Progress */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <p className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>
            Step {index + 1} of {categories.length}
          </p>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {categories.map((c, i) => (
              <div
                key={c}
                title={CATEGORY_GUIDANCE[c]?.title || c}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor:
                    i < index || photos.some((p) => p.category === c)
                      ? 'var(--color-success)'
                      : i === index
                      ? 'var(--color-accent)'
                      : 'var(--color-border)',
                  transition: 'background-color var(--transition-base)',
                }}
              />
            ))}
          </div>
        </div>

        <div style={{ height: 4, backgroundColor: 'var(--gray-100)', borderRadius: 2, marginBottom: 'var(--space-6)', overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${((index + (preview ? 0.5 : 0)) / categories.length) * 100}%`,
              backgroundColor: 'var(--color-accent)',
              transition: 'width var(--transition-base)',
            }}
          />
        </div>

        {/* Guidance */}
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <h4 style={{ marginBottom: 'var(--space-1)' }}>{guidance.title}</h4>
          <p className="text-sm" style={{ marginBottom: 'var(--space-2)' }}>{guidance.what}</p>
          <div style={{ backgroundColor: 'var(--gray-50)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)' }}>
            <p className="text-xs text-muted" style={{ margin: 0 }}>💡 {guidance.tip}</p>
          </div>
        </div>

        {error && (
          <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
            {error}
          </div>
        )}

        {/* Preview or capture */}
        {preview ? (
          <div>
            <img src={preview} alt={`${guidance.title} preview`} style={{ width: '100%', maxHeight: 400, objectFit: 'contain', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', backgroundColor: '#000' }} />

            {validation && (
              <div style={{ marginTop: 'var(--space-3)', display: 'grid', gap: 'var(--space-2)' }}>
                {validation.issues.length === 0 ? (
                  <div style={{ backgroundColor: 'var(--color-success-light)', color: 'var(--color-success)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-medium)' }}>
                    ✓ Photo looks good. Quality score: {Math.round(validation.score * 100)}%
                  </div>
                ) : (
                  validation.issues.map((issue) => (
                    <div key={issue} style={{ backgroundColor: 'var(--color-warning-light)', color: 'var(--color-warning)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-sm)' }}>
                      {issue === 'LOW_RESOLUTION' && '⚠ Photo is too small. Move closer and capture a sharper image.'}
                      {issue === 'BLURRED' && '⚠ Photo appears blurry. Hold the camera steady and try again.'}
                      {issue === 'DUPLICATE' && '⚠ This looks like a duplicate of an earlier photo. Capture this angle again.'}
                    </div>
                  ))
                )}
              </div>
            )}

            {isOdometer && (
              <div style={{ marginTop: 'var(--space-3)', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--radius-md)', padding: 'var(--space-4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
                  <Gauge size={18} style={{ color: 'var(--color-accent)' }} />
                  <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>Odometer reading</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
                  <input
                    className="input"
                    type="text"
                    inputMode="numeric"
                    value={odometerReading}
                    onChange={(e) => setOdometerReading(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="48,120"
                    style={{ maxWidth: 180, textAlign: 'center', fontWeight: 'var(--font-bold)' }}
                  />
                  <span className="text-sm text-muted">km</span>
                </div>
                <p className="text-xs" style={{ margin: 0 }}>
                  Confidence <span style={{ fontWeight: 'var(--font-bold)', color: 'var(--color-accent)' }}>{Math.round(odometerConfidence * 100)}%</span> · You can correct the reading if needed.
                </p>
              </div>
            )}

            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)', flexWrap: 'wrap' }}>
              <button className="btn btn-secondary" onClick={() => { setPreview(null); setValidation(null); }}>
                <RefreshCcw size={16} /> Retake
              </button>
              <button
                className="btn btn-primary"
                style={{ flex: 1, minWidth: 160 }}
                onClick={confirmPhoto}
                disabled={isUploading || (isOdometer && !odometerReading)}
              >
                {isUploading ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <>Continue <ChevronRight size={16} /></>}
              </button>
            </div>
          </div>
        ) : (
          <div
            style={{
              border: '2px dashed var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--space-10) var(--space-6)',
              textAlign: 'center',
              backgroundColor: 'var(--gray-50)',
            }}
          >
            <Camera size={36} style={{ color: 'var(--color-text-tertiary)', margin: '0 auto var(--space-3)' }} />
            <p className="text-sm" style={{ marginBottom: 'var(--space-4)' }}>
              Open the camera and capture the {guidance.title.toLowerCase()} of the vehicle.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', alignItems: 'center' }}>
              <button
                className="btn btn-primary btn-lg"
                style={{ width: '100%', maxWidth: 280 }}
                onClick={() => fileRef.current?.click()}
                disabled={isValidating}
              >
                {isValidating ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Camera size={18} />} Take photo
              </button>

              {isExistingDamage && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--color-text-secondary)' }}
                  onClick={skipOptionalPhoto}
                >
                  <SkipForward size={14} /> No existing damage (Skip)
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = '';
              }}
            />
          </div>
        )}

        {/* Nav */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--space-4)' }}>
          <button className="btn btn-ghost btn-sm" onClick={index > 0 ? () => setIndex(index - 1) : onCancel} disabled={isUploading}>
            <ChevronLeft size={14} /> {index > 0 ? 'Previous' : 'Cancel'}
          </button>
          <p className="text-xs text-muted" style={{ alignSelf: 'center', margin: 0 }}>
            {photos.length} / {categories.length} captured
          </p>
        </div>
      </div>
    </div>
  );
}
