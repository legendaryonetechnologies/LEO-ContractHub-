export const SCHEMA_VERSION = 1;

export type UserRole =
  | 'business_owner'
  | 'contract_manager'
  | 'department_reviewer'
  | 'procurement_user'
  | 'finance_user';

export type ContractStatus =
  | 'Draft'
  | 'In Review'
  | 'Approved'
  | 'Active'
  | 'Renewal Due'
  | 'Amended'
  | 'Expired'
  | 'Archived'
  | 'Rejected';

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export type DocumentType =
  | 'Master Agreement'
  | 'Statement of Work'
  | 'NDA'
  | 'Addendum'
  | 'Renewal Rider'
  | 'Pricing Schedule'
  | 'SLA Annex'
  | 'Policy Memo';

export type ApprovalStage =
  | 'Initial Check'
  | 'Department Review'
  | 'Finance Sign-off'
  | 'Owner Approval'
  | 'Parallel Review';

export type ReviewDecision =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Changes Requested'
  | 'Deferred';

export type ObligationFrequency =
  | 'One-time'
  | 'Monthly'
  | 'Quarterly'
  | 'Half-yearly'
  | 'Annual';

export type ObligationStatus =
  | 'Upcoming'
  | 'In Progress'
  | 'Due Soon'
  | 'Overdue'
  | 'Completed'
  | 'Waived';

export type RenewalDecisionType =
  | 'Pending Review'
  | 'Renew As-Is'
  | 'Renew with Amendment'
  | 'Renegotiate'
  | 'Do Not Renew'
  | 'Auto-Renew Triggered';

export type ReviewCycleStatus =
  | 'Scheduled'
  | 'Open'
  | 'Approved'
  | 'Completed'
  | 'Archived';

export interface StaffMember {
  id: string;
  name: string;
  role: UserRole;
  title: string;
  department: string;
  email: string;
  phone: string;
  branch: string;
  active: boolean;
}

export interface Counterparty {
  id: string;
  refId: string;
  alias: string;
  legalDisplayName: string;
  category: string;
  city: string;
  state: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  taxRefNote: string; // fictional demo reference only
  riskLabel: RiskLevel;
  status: 'Active' | 'Prospective' | 'Archived';
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Contract {
  id: string;
  refId: string; // e.g., CNT-2026-001
  title: string;
  counterpartyId: string;
  category: string;
  department: string;
  branch: string;
  ownerId: string;
  value: number;
  currency: CurrencyCode;
  effectiveDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  noticeDate: string; // YYYY-MM-DD
  noticePeriodDays: number;
  autoRenew: boolean;
  status: ContractStatus;
  riskLabel: RiskLevel;
  currentVersionId?: string;
  approvedSnapshot?: {
    versionNumber: string;
    approvedAt: string;
    approvedBy: string;
    value: number;
    endDate: string;
  };
  tags: string[];
  summary: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentVersion {
  id: string;
  refId: string; // e.g., DOC-2026-001
  contractId: string;
  versionNumber: string; // e.g., v1.0, v1.1, v2.0
  filename: string;
  previewNote: string;
  documentType: DocumentType;
  authorId: string;
  uploadedDate: string;
  changeSummary: string;
  isCurrent: boolean;
  sizeKB: number;
  status: 'Draft' | 'In Review' | 'Approved' | 'Superseded' | 'Archived';
  metadataSnapshot: {
    value: number;
    currency: CurrencyCode;
    effectiveDate: string;
    endDate: string;
    noticeDate: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ReviewItem {
  id: string;
  refId: string; // e.g., REV-2026-001
  contractId: string;
  contractVersionId: string;
  reviewerId: string;
  role: UserRole;
  requestedDate: string;
  dueDate: string;
  decisionDate?: string;
  comment: string;
  decision: ReviewDecision;
  approvalStage: ApprovalStage;
  sequenceOrder: number;
  isParallel: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Obligation {
  id: string;
  refId: string; // e.g., OBL-2026-001
  contractId: string;
  label: string;
  category: string;
  responsibleId: string;
  dueDate: string;
  frequency: ObligationFrequency;
  requirementNote: string;
  evidenceRef: string;
  status: ObligationStatus;
  escalationDays: number;
  completedDate?: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RenewalAmendment {
  id: string;
  refId: string; // e.g., REN-2026-001
  contractId: string;
  recordType: 'Renewal' | 'Amendment';
  decision: RenewalDecisionType;
  decisionDate: string;
  noticeReminderDate: string;
  amendmentVersion: string;
  effectiveDate: string;
  newEndDate?: string;
  newValue?: number;
  previousEndDate: string;
  previousValue: number;
  updatedTermsNote: string;
  reason: string;
  reviewId?: string;
  reviewerId: string;
  status: ReviewCycleStatus;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminReportEntry {
  id: string;
  refId: string; // e.g., RPT-2026-001
  contractId: string;
  department: string;
  riskLabel: RiskLevel;
  periodStart: string;
  periodEnd: string;
  outstandingTasks: number;
  recordedValue: number;
  currency: CurrencyCode;
  exportNote: string;
  status: 'Open' | 'Reviewed' | 'Closed';
  lastEventDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actorId: string;
  actorRole: UserRole;
  actorName: string;
  entityType:
    | 'Contract'
    | 'Counterparty'
    | 'Document'
    | 'Review'
    | 'Obligation'
    | 'Renewal'
    | 'Report'
    | 'Settings'
    | 'System';
  entityId: string;
  entityRef: string;
  action: string;
  details: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  linkTo: string;
  createdAt: string;
  read: boolean;
}

export interface BusinessSettings {
  companyName: string;
  tagline: string;
  website: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  defaultCurrency: CurrencyCode;
  dateFormat: 'DD MMM YYYY' | 'YYYY-MM-DD' | 'DD/MM/YYYY';
  defaultNoticeDays: number;
  escalationThresholdDays: number;
  branches: string[];
  departments: string[];
  contractCategories: string[];
  obligationCategories: string[];
  numberingPrefixes: {
    contract: string;
    counterparty: string;
    document: string;
    review: string;
    obligation: string;
    renewal: string;
    report: string;
  };
  approvalRules: {
    requireFinanceAboveAmount: number;
    requireOwnerApprovalForAll: boolean;
    allowParallelReview: boolean;
  };
  notifications: {
    renewalNoticeAlertDays: number;
    obligationDueSoonDays: number;
    emailDigestSimulated: boolean;
  };
  printSettings: {
    showLogo: boolean;
    showPoweredBy: boolean;
    footerNote: string;
    includeDisclaimer: boolean;
  };
  theme: 'light' | 'dark';
}

export interface PersistedState {
  schemaVersion: number;
  lastUpdated: string;
  activeRole: UserRole;
  activeStaffId: string;
  settings: BusinessSettings;
  staff: StaffMember[];
  counterparties: Counterparty[];
  contracts: Contract[];
  documents: DocumentVersion[];
  reviews: ReviewItem[];
  obligations: Obligation[];
  renewals: RenewalAmendment[];
  adminReports: AdminReportEntry[];
  auditLogs: AuditEvent[];
  notifications: AppNotification[];
}
