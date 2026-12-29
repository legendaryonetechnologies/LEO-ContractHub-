import type {
  ApprovalStage,
  BusinessSettings,
  ContractStatus,
  CurrencyCode,
  DocumentType,
  ObligationFrequency,
  ObligationStatus,
  RenewalDecisionType,
  ReviewCycleStatus,
  ReviewDecision,
  RiskLevel,
} from '@/types/domain';

export const APP_NAME = 'LEO ContractHub';
export const COMPANY_NAME = 'Legendary One';
export const COMPANY_TAGLINE = 'Where Innovation Meets Excellence';
export const COMPANY_WEBSITE = 'https://www.legendaryone.in';
export const OFFICIAL_LOGO_URL = 'https://www.legendaryone.in/logo.png';
export const POWERED_BY_TEXT = 'Powered by Legendary One';
export const STORAGE_KEY = 'leo-contracthub-state-v1';

export const STATUS_OPTIONS: ContractStatus[] = [
  'Draft',
  'In Review',
  'Approved',
  'Active',
  'Renewal Due',
  'Amended',
  'Expired',
  'Archived',
  'Rejected',
];

export const RISK_OPTIONS: RiskLevel[] = ['Low', 'Medium', 'High', 'Critical'];
export const CURRENCY_OPTIONS: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP'];

export const DOCUMENT_TYPE_OPTIONS: DocumentType[] = [
  'Master Agreement',
  'Statement of Work',
  'NDA',
  'Addendum',
  'Renewal Rider',
  'Pricing Schedule',
  'SLA Annex',
  'Policy Memo',
];

export const APPROVAL_STAGE_OPTIONS: ApprovalStage[] = [
  'Initial Check',
  'Department Review',
  'Finance Sign-off',
  'Owner Approval',
  'Parallel Review',
];

export const REVIEW_DECISION_OPTIONS: ReviewDecision[] = [
  'Pending',
  'Approved',
  'Rejected',
  'Changes Requested',
  'Deferred',
];

export const OBLIGATION_FREQUENCY_OPTIONS: ObligationFrequency[] = [
  'One-time',
  'Monthly',
  'Quarterly',
  'Half-yearly',
  'Annual',
];

export const OBLIGATION_STATUS_OPTIONS: ObligationStatus[] = [
  'Upcoming',
  'In Progress',
  'Due Soon',
  'Overdue',
  'Completed',
  'Waived',
];

export const RENEWAL_DECISION_OPTIONS: RenewalDecisionType[] = [
  'Pending Review',
  'Renew As-Is',
  'Renew with Amendment',
  'Renegotiate',
  'Do Not Renew',
  'Auto-Renew Triggered',
];

export const REVIEW_CYCLE_STATUS_OPTIONS: ReviewCycleStatus[] = [
  'Scheduled',
  'Open',
  'Approved',
  'Completed',
  'Archived',
];

export const CONTRACT_STATUS_BADGE: Record<ContractStatus, string> = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  'In Review': 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  Approved: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  Active: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  'Renewal Due': 'bg-gold-50 text-gold-700 border-gold-200 dark:bg-gold-700/20 dark:text-gold-300 dark:border-gold-700/40',
  Amended: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  Expired: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  Archived: 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800',
  Rejected: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
};

export const RISK_BADGE: Record<RiskLevel, string> = {
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  High: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800',
  Critical: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
};

export const OBLIGATION_STATUS_BADGE: Record<ObligationStatus, string> = {
  Upcoming: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  'In Progress': 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
  'Due Soon': 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  Waived: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
};

export const REVIEW_DECISION_BADGE: Record<ReviewDecision, string> = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
  'Changes Requested': 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800',
  Deferred: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
};

export const DEFAULT_SETTINGS: BusinessSettings = {
  companyName: 'Legendary One',
  tagline: COMPANY_TAGLINE,
  website: COMPANY_WEBSITE,
  address: '42 Anna Salai, Teynampet Commercial Park',
  city: 'Chennai',
  state: 'Tamil Nadu',
  phone: '+91 44 4200 0141',
  email: 'contracts@legendaryone.example',
  defaultCurrency: 'INR',
  dateFormat: 'DD MMM YYYY',
  defaultNoticeDays: 60,
  escalationThresholdDays: 7,
  branches: ['Chennai HQ', 'Coimbatore Center', 'Madurai Office', 'Trichy Hub'],
  departments: ['Legal & Compliance', 'Procurement', 'Finance', 'IT & Cloud', 'Operations', 'Sales'],
  contractCategories: [
    'IT & SaaS',
    'Logistics & Supply',
    'Professional Services',
    'Real Estate & Lease',
    'Marketing & Media',
    'NDA & Confidentiality',
  ],
  obligationCategories: [
    'Payment Milestone',
    'Security Compliance',
    'SLA Reporting',
    'Insurance Certificate',
    'Renewal Notice',
    'Quarterly Review',
  ],
  numberingPrefixes: {
    contract: 'CNT',
    counterparty: 'CPY',
    document: 'DOC',
    review: 'REV',
    obligation: 'OBL',
    renewal: 'REN',
    report: 'RPT',
  },
  approvalRules: {
    requireFinanceAboveAmount: 1000000,
    requireOwnerApprovalForAll: true,
    allowParallelReview: true,
  },
  notifications: {
    renewalNoticeAlertDays: 60,
    obligationDueSoonDays: 14,
    emailDigestSimulated: true,
  },
  printSettings: {
    showLogo: true,
    showPoweredBy: true,
    footerNote: 'Powered by Legendary One — Demonstration Workspace (No Legal Advice)',
    includeDisclaimer: true,
  },
  theme: 'light',
};
