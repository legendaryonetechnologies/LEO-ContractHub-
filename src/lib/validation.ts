import { z } from 'zod';

export const contractFormSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters'),
    counterpartyId: z.string().min(1, 'Select a counterparty'),
    category: z.string().min(1, 'Select a category'),
    department: z.string().min(1, 'Select a department'),
    branch: z.string().min(1, 'Select a branch'),
    ownerId: z.string().min(1, 'Select an owner'),
    value: z.coerce.number().min(0, 'Value must be 0 or greater'),
    currency: z.enum(['INR', 'USD', 'EUR', 'GBP']),
    effectiveDate: z.string().min(10, 'Enter effective date'),
    endDate: z.string().min(10, 'Enter end date'),
    noticePeriodDays: z.coerce.number().int().min(0).max(365),
    autoRenew: z.boolean(),
    riskLabel: z.enum(['Low', 'Medium', 'High', 'Critical']),
    summary: z.string().trim().min(5, 'Add a short summary'),
  })
  .refine((d) => d.endDate >= d.effectiveDate, {
    message: 'End date must be on or after effective date',
    path: ['endDate'],
  });

export type ContractFormValues = z.infer<typeof contractFormSchema>;

export const counterpartyFormSchema = z.object({
  alias: z.string().trim().min(2, 'Short name is required'),
  legalDisplayName: z.string().trim().min(2, 'Legal display name is required'),
  category: z.string().min(1, 'Category is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  contactName: z.string().trim().min(2, 'Contact name is required'),
  contactEmail: z.string().trim().email('Valid email is required'),
  contactPhone: z.string().trim().min(5, 'Phone is required'),
  taxRefNote: z.string().trim().optional().default('DEMO-REF-000'),
  riskLabel: z.enum(['Low', 'Medium', 'High', 'Critical']),
  notes: z.string().trim().optional().default(''),
});

export type CounterpartyFormValues = z.infer<typeof counterpartyFormSchema>;

export const documentFormSchema = z.object({
  contractId: z.string().min(1, 'Select a contract'),
  versionNumber: z.string().trim().min(2, 'Version is required (e.g. v1.1)'),
  filename: z.string().trim().min(3, 'Filename or reference is required'),
  documentType: z.enum([
    'Master Agreement',
    'Statement of Work',
    'NDA',
    'Addendum',
    'Renewal Rider',
    'Pricing Schedule',
    'SLA Annex',
    'Policy Memo',
  ]),
  authorId: z.string().min(1, 'Select author'),
  changeSummary: z.string().trim().min(4, 'Describe the change'),
  previewNote: z.string().trim().optional().default(''),
  sizeKB: z.coerce.number().min(1).max(500000).default(450),
  markCurrent: z.boolean().default(true),
});

export type DocumentFormValues = z.infer<typeof documentFormSchema>;

export const reviewFormSchema = z
  .object({
    contractId: z.string().min(1, 'Select a contract'),
    contractVersionId: z.string().min(1, 'Select a version'),
    reviewerId: z.string().min(1, 'Select reviewer'),
    role: z.enum([
      'business_owner',
      'contract_manager',
      'department_reviewer',
      'procurement_user',
      'finance_user',
    ]),
    requestedDate: z.string().min(10, 'Requested date is required'),
    dueDate: z.string().min(10, 'Due date is required'),
    approvalStage: z.enum([
      'Initial Check',
      'Department Review',
      'Finance Sign-off',
      'Owner Approval',
      'Parallel Review',
    ]),
    sequenceOrder: z.coerce.number().int().min(1).max(10).default(1),
    isParallel: z.boolean().default(false),
    comment: z.string().trim().optional().default('Assigned for review.'),
  })
  .refine((d) => d.dueDate >= d.requestedDate, {
    message: 'Due date must be on or after requested date',
    path: ['dueDate'],
  });

export type ReviewFormValues = z.infer<typeof reviewFormSchema>;

export const obligationFormSchema = z.object({
  contractId: z.string().min(1, 'Select a contract'),
  label: z.string().trim().min(3, 'Label is required'),
  category: z.string().min(1, 'Select a category'),
  responsibleId: z.string().min(1, 'Select owner'),
  dueDate: z.string().min(10, 'Select due date'),
  frequency: z.enum(['One-time', 'Monthly', 'Quarterly', 'Half-yearly', 'Annual']),
  requirementNote: z.string().trim().min(3, 'Requirement note is required'),
  evidenceRef: z.string().trim().optional().default('PENDING'),
  escalationDays: z.coerce.number().int().min(0).max(90),
});

export type ObligationFormValues = z.infer<typeof obligationFormSchema>;

export const renewalFormSchema = z.object({
  contractId: z.string().min(1, 'Select a contract'),
  recordType: z.enum(['Renewal', 'Amendment']),
  decision: z.enum([
    'Pending Review',
    'Renew As-Is',
    'Renew with Amendment',
    'Renegotiate',
    'Do Not Renew',
    'Auto-Renew Triggered',
  ]),
  decisionDate: z.string().min(10),
  noticeReminderDate: z.string().min(10),
  amendmentVersion: z.string().trim().min(2),
  effectiveDate: z.string().min(10),
  newEndDate: z.string().optional(),
  newValue: z.coerce.number().min(0),
  updatedTermsNote: z.string().trim().min(4),
  reason: z.string().trim().min(4),
  reviewId: z.string().optional(),
  reviewerId: z.string().min(1),
});

export type RenewalFormValues = z.infer<typeof renewalFormSchema>;

export const settingsProfileSchema = z.object({
  companyName: z.string().trim().min(2),
  tagline: z.string().trim().min(2),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  phone: z.string().trim().min(5),
  email: z.string().trim().email(),
  defaultCurrency: z.enum(['INR', 'USD', 'EUR', 'GBP']),
  defaultNoticeDays: z.coerce.number().int().min(0).max(365),
  escalationThresholdDays: z.coerce.number().int().min(0).max(90),
});

export type SettingsProfileValues = z.infer<typeof settingsProfileSchema>;
