const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  REQUESTED: 'Requested',
  SEARCHING_DRIVER: 'Finding driver',
  DRIVER_ASSIGNED: 'Driver assigned',
  DRIVER_EN_ROUTE: 'Driver en route',
  DRIVER_ARRIVED: 'Driver arrived',
  INSPECTION_PENDING: 'Inspection pending',
  INSPECTION_COMPLETED: 'Inspection complete',
  HANDOVER_PENDING: 'Handover pending',
  VEHICLE_HANDED_OVER: 'Handover complete',
  TRIP_STARTED: 'Trip started',
  TRIP_IN_PROGRESS: 'Trip in progress',
  TRIP_PAUSED: 'Trip paused',
  DESTINATION_REACHED: 'Destination reached',
  FINAL_INSPECTION_PENDING: 'Final inspection pending',
  FINAL_INSPECTION_COMPLETED: 'Final inspection complete',
  TRIP_COMPLETED: 'Completed',
  REPORT_PROCESSING: 'Preparing report',
  REPORT_READY: 'Report ready',
  CANCELLED: 'Cancelled',
  DISPUTED: 'Disputed',
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  TIMEOUT: 'Timed out',
  PENDING_VERIFICATION: 'Pending verification',
  VERIFIED: 'Verified',
  SUSPENDED: 'Suspended',
  REJECTED_DRIVER: 'Rejected',
  INACTIVE: 'Inactive',
  QUEUED: 'Queued',
  PROCESSING: 'Processing',
  READY: 'Ready',
  FAILED: 'Failed',
  REVIEW_REQUIRED: 'Review required',
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'accent' | 'neutral';

const TONE_BY_STATUS: Record<string, Tone> = {
  // Positive / done states
  DRIVER_ASSIGNED: 'accent',
  INSPECTION_COMPLETED: 'accent',
  VEHICLE_HANDED_OVER: 'accent',
  FINAL_INSPECTION_COMPLETED: 'accent',
  TRIP_COMPLETED: 'success',
  REPORT_READY: 'success',
  ACCEPTED: 'success',
  VERIFIED: 'success',
  READY: 'success',
  RESOLVED: 'success',
  CLOSED: 'success',
  APPROVED: 'success',
  // Active / in-flight states
  SEARCHING_DRIVER: 'info',
  DRIVER_EN_ROUTE: 'info',
  DRIVER_ARRIVED: 'info',
  TRIP_STARTED: 'info',
  TRIP_IN_PROGRESS: 'info',
  TRIP_PAUSED: 'warning',
  IN_PROGRESS: 'info',
  PROCESSING: 'info',
  QUEUED: 'neutral',
  REQUESTED: 'neutral',
  DRAFT: 'neutral',
  PENDING: 'warning',
  PENDING_VERIFICATION: 'warning',
  REVIEW_REQUIRED: 'warning',
  INSPECTION_PENDING: 'warning',
  HANDOVER_PENDING: 'warning',
  FINAL_INSPECTION_PENDING: 'warning',
  DESTINATION_REACHED: 'accent',
  REPORT_PROCESSING: 'info',
  // Problem states
  CANCELLED: 'danger',
  DISPUTED: 'danger',
  SUSPENDED: 'danger',
  REJECTED: 'danger',
  REJECTED_DRIVER: 'danger',
  TIMEOUT: 'danger',
  FAILED: 'danger',
  INACTIVE: 'neutral',
  OPEN: 'info',
};

export function StatusBadge({ status }: { status: string }) {
  const label = STATUS_LABELS[status] ?? status.replace(/_/g, ' ').toLowerCase();
  const tone = TONE_BY_STATUS[status] ?? 'neutral';
  return <span className={`badge badge-${tone}`}>{label}</span>;
}

export function formatStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.replace(/_/g, ' ');
}
