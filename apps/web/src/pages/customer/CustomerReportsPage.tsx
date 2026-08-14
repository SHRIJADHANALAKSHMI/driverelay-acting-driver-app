import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  FileText,
  MapPin,
  Navigation,
  ChevronRight,
  Ruler,
  Gauge,
  ShieldCheck,
  AlertTriangle,
  Camera,
  Sparkles,
  Route,
  Info,
  Loader2,
} from 'lucide-react';
import { api } from '../../lib/api';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { TripMap } from '../../components/TripMap';
import { formatINR, formatDateTime } from '../../lib/format';

interface ReportListItem {
  id: string;
  bookingId: string;
  status: string;
  tripType: string;
  pickupAddress: string;
  destinationAddress: string;
  createdAt: string;
}

interface ReportDetail extends ReportListItem {
  full?: {
    tripSummary?: {
      bookingId: string;
      tripType: string;
      vehicleMake: string | null;
      vehicleModel: string | null;
      vehicleRegistration: string | null;
      driverName: string | null;
      pickupAddress: string;
      destinationAddress: string;
      scheduledAt: string | null;
      startedAt: string | null;
      completedAt: string | null;
      plannedDistanceKm: number | null;
      actualDistanceKm: number | null;
      gpsDistanceKm: number | null;
      odometerDistanceKm: number | null;
      estimatedPrice: number | null;
      finalPrice: number | null;
    } | null;
    findings: Array<{
      id: string;
      category: string;
      resultType: string;
      description: string;
      confidence: number;
      requiresReview: boolean;
      model: string;
      modelVersion: string;
    }>;
    inspections: Array<{
      id: string;
      stage: string;
      isComplete: boolean;
      completedCategories: string[];
      totalCategories: number;
    }>;
    reportStatus: string;
  };
}

const FINDING_LABELS: Record<string, { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' }> = {
  NO_SIGNIFICANT_CHANGE: { label: 'No significant change', tone: 'success' },
  EXISTING_DAMAGE: { label: 'Existing damage', tone: 'neutral' },
  POSSIBLE_NEW_DAMAGE: { label: 'Possible new damage', tone: 'warning' },
  INCONCLUSIVE: { label: 'Inconclusive', tone: 'neutral' },
  RETAKE_REQUIRED: { label: 'Retake required', tone: 'warning' },
};

export function CustomerReportsPage() {
  const { reportId } = useParams();
  const navigate = useNavigate();

  if (reportId) {
    return <ReportDetailView reportId={reportId} onBack={() => navigate('/dashboard/reports')} />;
  }

  return <ReportListView />;
}

function ReportListView() {
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: ReportListItem[] }>('/reports');
      setReports(res.data.data);
    } catch {
      setError('Failed to load your reports.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (isLoading) return <LoadingState label="Loading your reports…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <h3 style={{ marginBottom: 'var(--space-1)' }}>Trip Reports</h3>
      <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>
        AI-assisted vehicle condition reports for every completed trip.
      </p>

      {reports.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              icon={<FileText size={26} />}
              title="No reports yet"
              text="Complete your first trip to receive an AI-assisted vehicle report."
              action={<Link to="/dashboard/book" className="btn btn-primary btn-sm">Book a driver</Link>}
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          {reports.map((r) => (
            <Link key={r.id} to={`/dashboard/reports/${r.id}`} className="card" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', padding: 'var(--space-5)', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', backgroundColor: r.status === 'READY' ? 'var(--color-success-light)' : 'var(--gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: r.status === 'READY' ? 'var(--color-success)' : 'var(--color-text-tertiary)', flexShrink: 0 }}>
                <FileText size={22} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                  {r.pickupAddress} <span style={{ color: 'var(--color-text-tertiary)' }}>→</span> {r.destinationAddress}
                </p>
                <p className="text-xs text-muted" style={{ margin: 'var(--space-1) 0 0' }}>
                  {r.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver'} · {formatDateTime(r.createdAt)}
                </p>
              </div>
              <StatusBadge status={r.status} />
              <ChevronRight size={18} style={{ color: 'var(--color-text-tertiary)' }} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function ReportDetailView({ reportId, onBack }: { reportId: string; onBack: () => void }) {
  const [detail, setDetail] = useState<ReportDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: ReportDetail }>(`/reports/${reportId}`);
      setDetail(res.data.data);
    } catch {
      setError('Could not load this report.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [reportId]);

  if (isLoading) return <LoadingState label="Loading report…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!detail) return null;

  const summary = detail.full?.tripSummary;
  const findings = detail.full?.findings ?? [];
  const inspections = detail.full?.inspections ?? [];
  const isReady = detail.status === 'READY' || detail.full?.reportStatus === 'READY';

  return (
    <div style={{ maxWidth: 780, margin: '0 auto' }}>
      <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginBottom: 'var(--space-4)' }}>
        ← All reports
      </button>

      {/* Report header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-5)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
            <h3 style={{ margin: 0 }}>Vehicle & Trip Report</h3>
            <StatusBadge status={detail.status} />
          </div>
          <p className="text-xs text-muted">
            Booking {summary?.bookingId?.slice(0, 8).toUpperCase() ?? detail.bookingId.slice(0, 8).toUpperCase()} · {formatDateTime(detail.createdAt)}
          </p>
        </div>
        <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: 'var(--color-accent-light)', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Sparkles size={22} />
        </div>
      </div>

      {!isReady ? (
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: 'var(--space-10)' }}>
            <Loader2 size={28} style={{ animation: 'spin 1s linear infinite', color: 'var(--color-accent)', margin: '0 auto var(--space-4)' }} />
            <h4 style={{ marginBottom: 'var(--space-2)' }}>Report is being prepared</h4>
            <p className="text-sm">Our AI is analysing the vehicle photos and trip data. Reports usually take a few minutes.</p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-5)' }}>
          {/* Trip summary */}
          <div className="card">
            <div className="card-header">
              <h5 style={{ margin: 0 }}>Trip Summary</h5>
            </div>
            <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
              {summary && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
                    <span className="text-sm text-muted">Vehicle</span>
                    <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>
                      {[summary.vehicleMake, summary.vehicleModel].filter(Boolean).join(' ') || '—'}
                      {summary.vehicleRegistration ? ` · ${summary.vehicleRegistration}` : ''}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
                    <span className="text-sm text-muted">Driver</span>
                    <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{summary.driverName ?? '—'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
                    <span className="text-sm text-muted">Pickup</span>
                    <span className="text-sm" style={{ fontWeight: 'var(--font-medium)', textAlign: 'right' }}>{summary.pickupAddress}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
                    <span className="text-sm text-muted">Destination</span>
                    <span className="text-sm" style={{ fontWeight: 'var(--font-medium)', textAlign: 'right' }}>{summary.destinationAddress}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
                    <span className="text-sm text-muted">Started</span>
                    <span className="text-sm" style={{ fontWeight: 'var(--font-medium)' }}>{formatDateTime(summary.startedAt)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
                    <span className="text-sm text-muted">Completed</span>
                    <span className="text-sm" style={{ fontWeight: 'var(--font-medium)' }}>{formatDateTime(summary.completedAt)}</span>
                  </div>
                  {summary.finalPrice ? (
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)', paddingTop: 'var(--space-2)', borderTop: '1px solid var(--color-border-light)' }}>
                      <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>Final price</span>
                      <span style={{ fontWeight: 'var(--font-bold)' }}>{formatINR(summary.finalPrice)}</span>
                    </div>
                  ) : (
                    summary.estimatedPrice ? (
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
                        <span className="text-sm text-muted">Est. price</span>
                        <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{formatINR(summary.estimatedPrice)}</span>
                      </div>
                    ) : null
                  )}
                </>
              )}
            </div>
          </div>

          {/* Distance reconciliation */}
          <div className="card">
            <div className="card-header">
              <h5 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <Ruler size={16} style={{ color: 'var(--color-accent)' }} /> Distance
              </h5>
            </div>
            <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="text-sm text-muted">Planned route</span>
                <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{summary?.plannedDistanceKm ?? '—'} km</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="text-sm text-muted">GPS distance</span>
                <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{summary?.gpsDistanceKm ?? '—'} km</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="text-sm text-muted">Odometer difference</span>
                <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{summary?.odometerDistanceKm ?? '—'} km</span>
              </div>
            </div>
          </div>

          {/* Vehicle condition */}
          <div className="card">
            <div className="card-header">
              <h5 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <ShieldCheck size={16} style={{ color: 'var(--color-success)' }} /> Vehicle Condition Findings
              </h5>
            </div>
            <div className="card-body">
              {findings.length === 0 ? (
                <p className="text-sm text-muted">No visual changes were flagged for this trip.</p>
              ) : (
                <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
                  {findings.map((f) => {
                    const meta = FINDING_LABELS[f.resultType] ?? { label: f.resultType, tone: 'neutral' as const };
                    return (
                      <div key={f.id} style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-start', padding: 'var(--space-3)', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--radius-md)' }}>
                        <div style={{ flexShrink: 0 }}>
                          {f.requiresReview ? (
                            <AlertTriangle size={18} style={{ color: 'var(--color-warning)' }} />
                          ) : meta.tone === 'success' ? (
                            <ShieldCheck size={18} style={{ color: 'var(--color-success)' }} />
                          ) : (
                            <Info size={18} style={{ color: 'var(--color-text-tertiary)' }} />
                          )}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                            <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                              {f.category.replace(/_/g, ' ').toLowerCase()}
                            </span>
                            <span className={`badge badge-${meta.tone}`}>{meta.label}</span>
                            {f.requiresReview && <span className="badge badge-warning">Review needed</span>}
                          </div>
                          <p className="text-sm" style={{ margin: 'var(--space-1) 0 0' }}>{f.description}</p>
                          <p className="text-xs text-muted" style={{ margin: 'var(--space-1) 0 0' }}>
                            Confidence {Math.round(f.confidence * 100)}% · {f.model} v{f.modelVersion}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Odometer */}
          <div className="card">
            <div className="card-header">
              <h5 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <Gauge size={16} style={{ color: 'var(--color-accent)' }} /> Odometer
              </h5>
            </div>
            <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
              <p className="text-sm text-muted" style={{ margin: 0 }}>
                Start and end readings are captured from photos and verified with OCR confidence.
              </p>
            </div>
          </div>

          {/* Route */}
          <div className="card">
            <div className="card-header">
              <h5 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <Route size={16} style={{ color: 'var(--color-accent)' }} /> Route
              </h5>
            </div>
            <div className="card-body" style={{ padding: 'var(--space-3)' }}>
              <TripMap
                pickup={summary ? { lat: 0, lng: 0 } : undefined}
                height={240}
              />
              <p className="text-xs text-muted" style={{ margin: 'var(--space-3) var(--space-3) 0' }}>
                <MapPin size={12} style={{ display: 'inline-block', verticalAlign: 'middle' }} /> {summary?.pickupAddress ?? detail.pickupAddress}
                <br />
                <Navigation size={12} style={{ display: 'inline-block', verticalAlign: 'middle' }} /> {summary?.destinationAddress ?? detail.destinationAddress}
              </p>
            </div>
          </div>

          {/* Inspections */}
          {inspections.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h5 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <Camera size={16} style={{ color: 'var(--color-accent)' }} /> Inspections
                </h5>
              </div>
              <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
                {inspections.map((i) => (
                  <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-medium)', color: 'var(--color-text-primary)' }}>
                        {i.stage === 'CUSTOMER_BEFORE_HANDOVER' && 'Customer before-handover'}
                        {i.stage === 'DRIVER_HANDOVER' && 'Driver handover'}
                        {i.stage === 'TRIP_COMPLETION' && 'Trip completion'}
                      </p>
                      <p className="text-xs text-muted" style={{ margin: 0 }}>
                        {i.completedCategories.length} / {i.totalCategories} photos
                      </p>
                    </div>
                    {i.isComplete ? (
                      <span className="badge badge-success">Complete ✓</span>
                    ) : (
                      <span className="badge badge-warning">Pending</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Timeline placeholder from trip events — summary already covers key points */}

          {/* AI confidence + disclaimer */}
          <div className="card" style={{ borderColor: 'var(--color-border)' }}>
            <div className="card-body">
              <h6 style={{ marginBottom: 'var(--space-3)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <Sparkles size={16} style={{ color: 'var(--color-accent)' }} /> AI Analysis
              </h6>
              <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="text-sm text-muted">Inspection coverage</span>
                  <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>
                    {inspections.length > 0 ? `${inspections.filter((i) => i.isComplete).length}/${inspections.length} complete` : '—'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="text-sm text-muted">Visual comparison confidence</span>
                  <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>
                    {findings.length > 0 ? `${Math.round(findings.reduce((s, f) => s + f.confidence, 0) / findings.length * 100)}%` : '—'}
                  </span>
                </div>
              </div>
              <div style={{ marginTop: 'var(--space-4)', padding: 'var(--space-3) var(--space-4)', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--radius-md)', borderLeft: '3px solid var(--color-border-dark)' }}>
                <p className="text-xs text-muted" style={{ margin: 0 }}>
                  <strong>Disclaimer:</strong> AI-assisted visual analysis is informational and is not a legal, insurance, mechanical, or forensic determination.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
