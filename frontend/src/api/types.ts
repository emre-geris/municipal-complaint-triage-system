/** Mirrors backend Pydantic response schemas (backend/app/schemas/*). */
import type {
  CategorySlug,
  DepartmentSlug,
  PrioritySlug,
  StatusSlug,
} from '../domain/taxonomy'

export interface User {
  id: number
  email: string
  /** Masked display form, e.g. "12•••••••45" — the raw TCKN never leaves the API */
  tc_kimlik_no: string | null
  full_name: string
  phone: string | null
  role: 'citizen' | 'staff' | 'admin'
  created_at: string
}

export type AnalysisStatus = 'pending' | 'processing' | 'completed' | 'failed'

export interface Complaint {
  id: number
  reference: string
  text: string
  status: StatusSlug
  category_slug: CategorySlug | null
  priority_slug: PrioritySlug | null
  department_slug: DepartmentSlug | null
  ai_confidence: number | null
  analysis_status: AnalysisStatus
  lat: number | null
  lon: number | null
  address: string | null
  created_at: string
  resolved_at: string | null
  closed_at: string | null
  rejection_reason: string | null
  objection_used: boolean
  rating: number | null
  /** "Bu sorunu N vatandaş bildirdi" — confirmed duplicate-group size */
  report_count: number
  /** End of the citizen objection window; null while unresolved */
  objection_deadline: string | null
}

export interface ComplaintList {
  items: Complaint[]
}

export interface ComplaintEvent {
  id: number
  event_type:
    | 'created'
    | 'status_change'
    | 'category_override'
    | 'kvkk_reveal'
    | 'reanalysis'
    | 'objection'
    | 'moderation_decision'
    | 'duplicate_grouped'
    | 'rated'
  payload: Record<string, unknown> | null
  created_at: string
}

export interface ComplaintEventList {
  items: ComplaintEvent[]
}

export interface MediaFile {
  id: number
  original_name: string
  content_type: string
  size_bytes: number
  created_at: string
}

export interface MediaFileList {
  items: MediaFile[]
}

export interface Notification {
  id: number
  complaint_id: number | null
  type: string
  body: string
  is_read: boolean
  created_at: string
}

export interface NotificationList {
  items: Notification[]
  unread_count: number
}

export interface TrackingStep {
  status: StatusSlug
  at: string
}

export interface Tracking {
  reference: string
  status: StatusSlug
  created_at: string
  masked_text: string | null
  category_slug: CategorySlug | null
  department_slug: DepartmentSlug | null
  steps: TrackingStep[]
}

export interface AIPreview {
  category_slug: CategorySlug
  priority_slug: PrioritySlug
  department_slug: DepartmentSlug | null
  confidence: number
  reasoning: string
  signals: string[]
}

export interface StaffQueueItem {
  id: number
  reference: string
  text: string
  status: StatusSlug
  analysis_status: AnalysisStatus
  category_slug: CategorySlug | null
  priority_slug: PrioritySlug | null
  department_slug: DepartmentSlug | null
  /** Related departments the complaint also touches — informational only */
  secondary_categories: CategorySlug[]
  ai_confidence: number | null
  is_category_overridden: boolean
  moderation_flagged: boolean
  /** Second-pass judge marked the latest analysis as suspect ("incele" tag) */
  ai_needs_review: boolean
  address: string | null
  lat: number | null
  lon: number | null
  created_at: string
  /** Confirmed duplicate-group size (queue shows one row per group) */
  report_count: number
  duplicate_group_id: number | null
  /** Unconfirmed AI grouping — triage shows it as a suggestion */
  duplicate_suggested: boolean
}

export interface StaffQueue {
  items: StaffQueueItem[]
  total: number
}

/** Masked by default; the audited reveal endpoint returns real values. */
export interface StaffContact {
  name: string
  phone: string | null
  email: string
}

export interface PhotoFinding {
  description?: string
  observations?: string[]
  matches_text?: boolean
  /** Image-level moderation: obscene/violent/hateful imagery (human decides) */
  inappropriate?: boolean
  flag_reason?: string | null
}

export interface StaffAI {
  category_slug: CategorySlug | null
  priority_slug: PrioritySlug | null
  confidence: number | null
  reasoning: string | null
  signals: string[]
  /** Language the complaint text is in ("tr"/"en"); gates the translate button */
  detected_language: string | null
  moderation_flagged: boolean
  moderation_reason: string | null
  photo_findings: PhotoFinding[]
  /** Second-pass judge output (null when the judge didn't run) */
  verification_verdict: 'onaylandi' | 'supheli' | null
  verification_reason: string | null
  model_name: string
  analyzed_at: string
}

export interface StaffDuplicateMember {
  id: number
  reference: string
  status: StatusSlug
  created_at: string
}

export interface StaffDuplicate {
  group_id: number
  is_confirmed: boolean
  members: StaffDuplicateMember[]
}

export interface StaffComplaintDetail extends StaffQueueItem {
  masked_text: string | null
  resolved_at: string | null
  closed_at: string | null
  rejection_reason: string | null
  objection_used: boolean
  objection_note: string | null
  objection_at: string | null
  rating: number | null
  contact: StaffContact
  ai: StaffAI | null
  duplicate: StaffDuplicate | null
}

export interface DurationBucket {
  label: string
  count: number
}

export interface DepartmentRate {
  department_slug: DepartmentSlug
  total: number
  resolved: number
  rate_pct: number
}

export interface CategoryCount {
  category_slug: CategorySlug
  count: number
}

export interface PrioritySplit {
  priority_slug: PrioritySlug
  count: number
  pct: number
}

export interface StatusCount {
  status_slug: StatusSlug
  count: number
}

export interface RatingCount {
  rating: number
  count: number
}

export interface StaffStats {
  period: '30d' | '90d' | 'all'
  open_count: number
  open_delta_pct: number | null
  critical_pending: number
  resolved_count: number
  resolved_delta_pct: number | null
  avg_resolution_days: number | null
  avg_resolution_delta_days: number | null
  duration_histogram: DurationBucket[]
  department_rates: DepartmentRate[]
  category_counts: CategoryCount[]
  priority_split: PrioritySplit[]
  status_counts: StatusCount[]
  rating_distribution: RatingCount[]
  weekly_incoming: number[]
}

export interface RecentlyResolved {
  masked_text: string
  address: string | null
  department_slug: DepartmentSlug | null
  duration_days: number
  resolved_at: string
}

export interface PublicStats {
  period: '30d' | '90d' | 'all'
  resolved_count: number
  resolved_delta_pct: number | null
  avg_resolution_days: number | null
  avg_resolution_delta_days: number | null
  satisfaction_avg: number | null
  satisfaction_delta: number | null
  satisfaction_count: number
  rated_share_pct: number | null
  recently_resolved: RecentlyResolved[]
  weekly_resolved: number[]
  weekly_avg_days: (number | null)[]
}
