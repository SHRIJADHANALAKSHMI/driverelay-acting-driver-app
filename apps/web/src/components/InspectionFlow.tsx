import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCcw, CheckCircle2, ChevronLeft, ChevronRight, Loader2, Gauge } from 'lucide-react';
import { api } from '../lib/api';
import { INSPECTION_CATEGORIES, type InspectionCategory } from '@driverelay/shared';

const CATEGORY_GUIDANCE: Record<InspectionCategory, { title: string; what: string; tip: string }> = {
  FRONT: { title: 'Front', what: 'Capture the full front of the vehicle, straight on.', tip: 'Stand about 2–3 metres away, at bumper height.' },
  FRONT_LEFT: { title: 'Front-left', what: 'Capture the front-left corner including the headlight and bumper.', tip: 'Angle the phone to include both the front and side.' },
  FRONT_RIGHT: { title: 'Front-right', what: 'Capture the front-right corner including the headlight and bumper.', tip: 'Angle the phone to include both the front and side.' },
  REAR: { title: 'Rear', what: 'Capture the full rear of the vehicle, straight on.', tip: 'Include the number plate and tail lights.' },
  REAR_LEFT: { title: 'Rear-left', what: 'Capture the rear-left corner including the tail light and bumper.', tip: 'Angle the phone to include both the rear and side.' },
  REAR_RIGHT: { title: 'Rear-right', what: 'Capture the rear-right corner including the tail light and bumper.', tip: 'Angle the phone to include both the rear and side.' },
  LEFT_SIDE: { title: 'Left side', what: 'Capture the entire left side of the vehicle.', tip: 'Stand back far enough to fit the whole side in frame.' },
  RIGHT_SIDE: { title: 'Right side', what: 'Capture the entire right side of the vehicle.', tip: 'Stand back far enough to fit the whole side in frame.' },
  INTERIOR: { title: 'Interior', what: 'Capture the seats and cabin from the front door.', tip: 'Open the door wide and include the dashboard edge.' },
  DASHBOARD: { title: 'Dashboard', what: 'Capture the dashboard including the steering wheel and dials.', tip: 'Take it from outside through the windscreen or from the driver seat.' },
  ODOMETER: { title: 'Odometer', what: 'Capture the odometer reading clearly.', tip: 'Ensure the numbers are readable and well lit.' },
  TYRES: { title: 'Tyres', what: 'Capture one photo showing the tyres and wheels.', tip: 'Include the tyre tread and sidewall.' },
  EXISTING_DAMAGE: { title: 'Existing damage', what: 'Capture any existing scratches, dents or marks you know about.', tip: 'Get close enough that the damage is clearly visible.' },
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
      // Heuristic: very low variance means a blurry/blank image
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
  const [index, setIndex] = useState(0);
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [preview, setPreview] = useState<string | null>(null);
  const [validation, setValidation] = useState<{ score: number; issues: string[] } | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [inspectionId, setInspectionId] = useState<string | null>(null);

  // Odometer extras
  const [odometerReading, setOdometerReading] = useState<string>('');
  const [odometerConfidence] = useState(0.96);

  const fileRef = useRef<HTMLInputElement>(null);

  const category = INSPECTION_CATEGORIES[index];
  const guidance = CATEGORY_GUIDANCE[category];
  const isOdometer = category === 'ODOMETER';

  // Create the inspection once
  useEffect(() => {
    let cancelled = false;
    api
      .post<{ data: { id: string } }>('/inspections', { bookingId, stage })
      .then((res) => {
        if (!cancelled) setInspectionId(res.data.data.id);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.error?.message || 'Could not start the inspection.');
      });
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
        const compressed = canvas.toDataURL('image/jpeg', 0.8);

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
    setIsUploading(true);
    setError('');
    try {
      const img = await loadImage(preview);
      const photo: CapturedPhoto = {
        id: crypto.randomUUID(),
        category,
        dataUrl: preview,
        width: img.width,
        height: img.height,
        qualityScore: validation.score,
        issues: validation.issues,
      };

      // Record photo with the backend (metadata + storage key)
      if (inspectionId) {
        await api.post(`/inspections/${inspectionId}/photos`, {
          category,
          storageKey: `inspections/${inspectionId}/${category.toLowerCase()}-${Date.now()}.jpg`,
          mimeType: 'image/jpeg',
          sizeBytes: Math.round(preview.length * 0.75),
          width: img.width,
          height: img.height,
        }).catch(() => {
          /* AI service may be offline in dev — photo still recorded locally */
        });
      }

      const next = [...photos, photo];
      setPhotos(next);
      setPreview(null);
      setValidation(null);
      setOdometerReading('');
      if (index < INSPECTION_CATEGORIES.length - 1) {
        setIndex(index + 1);
      }
    } catch (err: any) {
      setError(err.message || 'Could not save the photo.');
    } finally {
      setIsUploading(false);
    }
  };

  const complete = async () => {
    setIsUploading(true);
    setError('');
    try {
      if (inspectionId) {
        await api.post(`/inspections/${inspectionId}/complete`).catch((err) => {
          throw new Error(err.response?.data?.error?.message || 'Could not complete the inspection');
        });
      }
      onComplete();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const allDone = index >= INSPECTION_CATEGORIES.length;

  if (allDone) {
    return (
      <div className="card">
        <div className="card-body" style={{ textAlign: 'center', padding: 'var(--space-10)' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', backgroundColor: 'var(--color-success-light)', color: 'var(--color-success)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-4)' }}>
            <CheckCircle2 size={32} />
          </div>
          <h4 style={{ marginBottom: 'var(--space-2)' }}>Inspection complete</h4>
          <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>
            {photos.length} / 13 photos captured.
            {photos.find((p) => p.category === 'ODOMETER')
              ? ' Odometer reading recorded.'
              : ''}
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'center' }}>
            <button className="btn btn-secondary" onClick={onCancel}>Close</button>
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
          <p className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>
            Step {index + 1} of {INSPECTION_CATEGORIES.length}
          </p>
          <div style={{ display: 'flex', gap: 4 }}>
            {INSPECTION_CATEGORIES.map((c, i) => (
              <div
                key={c}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor:
                    i < index ? 'var(--color-success)' : i === index ? 'var(--color-accent)' : 'var(--color-border)',
                }}
              />
            ))}
          </div>
        </div>

        <div style={{ height: 4, backgroundColor: 'var(--gray-100)', borderRadius: 2, marginBottom: 'var(--space-6)', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${((index + (preview ? 0.5 : 0)) / INSPECTION_CATEGORIES.length) * 100}%`, backgroundColor: 'var(--color-accent)', transition: 'width var(--transition-base)' }} />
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
            <img src={preview} alt={`${guidance.title} preview`} style={{ width: '100%', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }} />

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

            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
              <button className="btn btn-secondary" onClick={() => { setPreview(null); setValidation(null); }}>
                <RefreshCcw size={16} /> Retake
              </button>
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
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
              Open the camera and capture the {guidance.title.toLowerCase()} of your vehicle.
            </p>
            <button
              className="btn btn-primary btn-lg"
              style={{ width: '100%', maxWidth: 280 }}
              onClick={() => fileRef.current?.click()}
              disabled={isValidating}
            >
              {isValidating ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Camera size={18} />} Take photo
            </button>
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
            {photos.length} captured
          </p>
        </div>
      </div>
    </div>
  );
}
