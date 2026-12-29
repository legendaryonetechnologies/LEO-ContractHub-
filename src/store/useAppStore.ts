import { create } from 'zustand';
import { SCHEMA_VERSION } from '@/types/domain';
import type {
  AuditEvent,
  BusinessSettings,
  Contract,
  Counterparty,
  DocumentVersion,
  Obligation,
  PersistedState,
  RenewalAmendment,
  ReviewDecision,
  ReviewItem,
  UserRole,
} from '@/types/domain';
import { createSeedState } from '@/data/seed';
import { clearPersistedState, loadPersistedState, savePersistedState } from '@/lib/storage';
import { generateId, nextRefId, nowISO } from '@/lib/utils';
import type {
  ContractFormValues,
  CounterpartyFormValues,
  DocumentFormValues,
  ObligationFormValues,
  RenewalFormValues,
  ReviewFormValues,
} from '@/lib/validation';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export interface BackupPreview {
  ok: boolean;
  error?: string;
  data?: PersistedState;
  summary?: {
    contracts: number;
    counterparties: number;
    documents: number;
    reviews: number;
    obligations: number;
    renewals: number;
    lastUpdated: string;
  };
  warnings?: string[];
}

export function validateBackupJSON(raw: string): BackupPreview {
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION) {
      return { ok: false, error: `Invalid backup schemaVersion (expected ${SCHEMA_VERSION}).` };
    }
    if (
      !Array.isArray(parsed.contracts) ||
      !Array.isArray(parsed.counterparties) ||
      !Array.isArray(parsed.documents) ||
      !Array.isArray(parsed.reviews) ||
      !Array.isArray(parsed.obligations) ||
      !Array.isArray(parsed.renewals) ||
      !Array.isArray(parsed.staff) ||
      !parsed.settings
    ) {
      return {
        ok: false,
        error:
          'Backup is missing required collections (contracts, counterparties, documents, reviews, obligations, renewals, staff, settings).',
      };
    }
    const cpIds = new Set(parsed.counterparties.map((c) => c.id));
    const cntIds = new Set(parsed.contracts.map((c) => c.id));
    const warnings: string[] = [];
    const orphanContracts = parsed.contracts.filter((c) => !cpIds.has(c.counterpartyId));
    if (orphanContracts.length > 0) {
      return {
        ok: false,
        error: `Integrity error: ${orphanContracts.length} contract(s) reference missing counterparties.`,
      };
    }
    const orphanDocs = parsed.documents.filter((d) => !cntIds.has(d.contractId));
    if (orphanDocs.length > 0) {
      warnings.push(`${orphanDocs.length} document version(s) reference a missing contract.`);
    }
    const orphanObls = parsed.obligations.filter((o) => !cntIds.has(o.contractId));
    if (orphanObls.length > 0) {
      warnings.push(`${orphanObls.length} obligation(s) reference a missing contract.`);
    }
    const data = parsed as PersistedState;
    return {
      ok: true,
      data,
      warnings,
      summary: {
        contracts: data.contracts.length,
        counterparties: data.counterparties.length,
        documents: data.documents.length,
        reviews: data.reviews.length,
        obligations: data.obligations.length,
        renewals: data.renewals.length,
        lastUpdated: data.lastUpdated || 'Unknown',
      },
    };
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }
}

function advanceDueDate(dateStr: string, frequency: Obligation['frequency']): string | null {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  if (frequency === 'Monthly') d.setMonth(d.getMonth() + 1);
  else if (frequency === 'Quarterly') d.setMonth(d.getMonth() + 3);
  else if (frequency === 'Half-yearly') d.setMonth(d.getMonth() + 6);
  else if (frequency === 'Annual') d.setFullYear(d.getFullYear() + 1);
  else return null;
  return d.toISOString().slice(0, 10);
}

interface AppStore extends PersistedState {
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  setActiveRole: (role: UserRole) => void;
  toggleTheme: () => void;
  addContract: (values: ContractFormValues) => Contract;
  updateContract: (id: string, values: ContractFormValues) => boolean;
  duplicateContract: (id: string) => Contract | null;
  updateContractStatus: (id: string, status: Contract['status']) => void;
  toggleArchiveContract: (id: string) => void;
  deleteDraftContract: (id: string) => boolean;
  addCounterparty: (values: CounterpartyFormValues) => Counterparty;
  updateCounterparty: (id: string, values: CounterpartyFormValues) => boolean;
  toggleArchiveCounterparty: (id: string) => void;
  addDocumentVersion: (values: DocumentFormValues) => DocumentVersion;
  toggleArchiveDocument: (id: string) => void;
  addReview: (values: ReviewFormValues) => ReviewItem;
  decideReview: (id: string, decision: ReviewDecision, comment?: string) => boolean;
  toggleArchiveReview: (id: string) => void;
  addObligation: (values: ObligationFormValues) => Obligation;
  updateObligation: (id: string, values: ObligationFormValues) => boolean;
  updateObligationStatus: (id: string, status: Obligation['status']) => void;
  toggleArchiveObligation: (id: string) => void;
  addRenewal: (values: RenewalFormValues) => RenewalAmendment | null;
  updateRenewalStatus: (id: string, status: RenewalAmendment['status']) => void;
  toggleArchiveRenewal: (id: string) => void;
  updateSettings: (partial: Partial<BusinessSettings>) => void;
  markAllNotificationsRead: () => void;
  importBackupJSON: (raw: string) => { ok: boolean; error?: string };
  resetDemoData: () => void;
}

function getInitialState(): PersistedState {
  return loadPersistedState() ?? createSeedState();
}

function persistSnapshot(state: AppStore): void {
  const snapshot: PersistedState = {
    schemaVersion: state.schemaVersion,
    lastUpdated: nowISO(),
    activeRole: state.activeRole,
    activeStaffId: state.activeStaffId,
    settings: state.settings,
    staff: state.staff,
    counterparties: state.counterparties,
    contracts: state.contracts,
    documents: state.documents,
    reviews: state.reviews,
    obligations: state.obligations,
    renewals: state.renewals,
    adminReports: state.adminReports,
    auditLogs: state.auditLogs,
    notifications: state.notifications,
  };
  savePersistedState(snapshot);
}

function applyThemeClass(theme: 'light' | 'dark'): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

function makeAudit(
  state: AppStore,
  entityType: AuditEvent['entityType'],
  entityId: string,
  entityRef: string,
  action: string,
  details: string
): AuditEvent {
  const actor = state.staff.find((s) => s.id === state.activeStaffId) ?? state.staff[0];
  return {
    id: generateId('aud'),
    timestamp: nowISO(),
    actorId: actor.id,
    actorRole: state.activeRole,
    actorName: actor.name,
    entityType,
    entityId,
    entityRef,
    action,
    details,
  };
}

const initial = getInitialState();
applyThemeClass(initial.settings.theme);

export const useAppStore = create<AppStore>((set, get) => ({
  ...initial,
  toasts: [],

  pushToast: (text, tone = 'success') => {
    const id = generateId('tst');
    set((s) => ({ toasts: [...s.toasts, { id, text, tone }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3500);
  },

  dismissToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  setActiveRole: (role) => {
    const match = get().staff.find((s) => s.role === role);
    set((state) => ({
      activeRole: role,
      activeStaffId: match?.id ?? state.activeStaffId,
      lastUpdated: nowISO(),
    }));
    persistSnapshot(get());
    get().pushToast(`Switched demo role to ${role.replace(/_/g, ' ')}`, 'info');
  },

  toggleTheme: () => {
    set((state) => {
      const nextTheme = state.settings.theme === 'dark' ? 'light' : 'dark';
      applyThemeClass(nextTheme);
      return {
        settings: { ...state.settings, theme: nextTheme },
        lastUpdated: nowISO(),
      };
    });
    persistSnapshot(get());
  },

  addContract: (values) => {
    const state = get();
    const refId = nextRefId(
      state.settings.numberingPrefixes.contract,
      state.contracts.map((c) => c.refId)
    );
    const ts = nowISO();
    const endMs = new Date(values.endDate).getTime();
    const noticeDate = Number.isFinite(endMs)
      ? new Date(endMs - values.noticePeriodDays * 86400000).toISOString().slice(0, 10)
      : values.endDate;

    const newContract: Contract = {
      id: generateId('cnt'),
      refId,
      title: values.title,
      counterpartyId: values.counterpartyId,
      category: values.category,
      department: values.department,
      branch: values.branch,
      ownerId: values.ownerId,
      value: values.value,
      currency: values.currency,
      effectiveDate: values.effectiveDate,
      endDate: values.endDate,
      noticeDate,
      noticePeriodDays: values.noticePeriodDays,
      autoRenew: values.autoRenew,
      status: 'Draft',
      riskLabel: values.riskLabel,
      tags: [],
      summary: values.summary,
      isArchived: false,
      createdAt: ts,
      updatedAt: ts,
    };

    const audit = makeAudit(
      state,
      'Contract',
      newContract.id,
      newContract.refId,
      'Contract Created',
      `Created draft contract "${newContract.title}".`
    );

    set((s) => ({
      contracts: [newContract, ...s.contracts],
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`Draft ${newContract.refId} created.`);
    return newContract;
  },

  updateContract: (id, values) => {
    const state = get();
    const target = state.contracts.find((c) => c.id === id);
    if (!target) return false;
    if (target.isArchived) {
      get().pushToast(`${target.refId} is archived (read-only). Restore it to edit.`, 'warning');
      return false;
    }
    const ts = nowISO();
    const endMs = new Date(values.endDate).getTime();
    const noticeDate = Number.isFinite(endMs)
      ? new Date(endMs - values.noticePeriodDays * 86400000).toISOString().slice(0, 10)
      : values.endDate;
    const audit = makeAudit(
      state,
      'Contract',
      id,
      target.refId,
      'Contract Updated',
      `Updated details for "${values.title}".`
    );
    set((s) => ({
      contracts: s.contracts.map((c) =>
        c.id === id
          ? {
              ...c,
              ...values,
              noticeDate,
              updatedAt: ts,
            }
          : c
      ),
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`Updated ${target.refId}.`);
    return true;
  },

  duplicateContract: (id) => {
    const state = get();
    const source = state.contracts.find((c) => c.id === id);
    if (!source) return null;
    const refId = nextRefId(
      state.settings.numberingPrefixes.contract,
      state.contracts.map((c) => c.refId)
    );
    const ts = nowISO();
    const copy: Contract = {
      ...source,
      id: generateId('cnt'),
      refId,
      title: `${source.title} (Copy)`,
      status: 'Draft',
      isArchived: false,
      approvedSnapshot: undefined,
      currentVersionId: undefined,
      createdAt: ts,
      updatedAt: ts,
    };
    const audit = makeAudit(
      state,
      'Contract',
      copy.id,
      copy.refId,
      'Contract Duplicated',
      `Duplicated from ${source.refId} as a new draft.`
    );
    set((s) => ({
      contracts: [copy, ...s.contracts],
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`Duplicated as draft ${copy.refId}.`, 'info');
    return copy;
  },

  updateContractStatus: (id, status) => {
    const ts = nowISO();
    const state = get();
    const target = state.contracts.find((c) => c.id === id);
    if (!target) return;
    if (target.isArchived && status !== 'Archived') {
      get().pushToast(`${target.refId} is archived. Restore it before changing status.`, 'warning');
      return;
    }
    const audit = makeAudit(
      state,
      'Contract',
      id,
      target.refId,
      'Status Updated',
      `Changed status from ${target.status} to ${status}.`
    );
    set((s) => ({
      contracts: s.contracts.map((c) =>
        c.id === id ? { ...c, status, isArchived: status === 'Archived' ? true : c.isArchived, updatedAt: ts } : c
      ),
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`${target.refId} marked as ${status}.`);
  },

  toggleArchiveContract: (id) => {
    const ts = nowISO();
    const state = get();
    const target = state.contracts.find((c) => c.id === id);
    if (!target) return;
    const nextArchived = !target.isArchived;
    const audit = makeAudit(
      state,
      'Contract',
      id,
      target.refId,
      nextArchived ? 'Contract Archived' : 'Contract Restored',
      nextArchived ? 'Moved contract to archive (read-only).' : 'Restored contract from archive.'
    );
    set((s) => ({
      contracts: s.contracts.map((c) =>
        c.id === id
          ? { ...c, isArchived: nextArchived, status: nextArchived ? 'Archived' : 'Active', updatedAt: ts }
          : c
      ),
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`${target.refId} ${nextArchived ? 'archived' : 'restored'}.`, 'info');
  },

  deleteDraftContract: (id) => {
    const state = get();
    const target = state.contracts.find((c) => c.id === id);
    if (!target || target.status !== 'Draft') return false;
    const audit = makeAudit(
      state,
      'Contract',
      id,
      target.refId,
      'Draft Deleted',
      `Removed draft contract "${target.title}".`
    );
    set((s) => ({
      contracts: s.contracts.filter((c) => c.id !== id),
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: nowISO(),
    }));
    persistSnapshot(get());
    get().pushToast(`Deleted draft ${target.refId}.`, 'info');
    return true;
  },

  addCounterparty: (values) => {
    const state = get();
    const ts = nowISO();
    const refId = nextRefId(
      state.settings.numberingPrefixes.counterparty,
      state.counterparties.map((c) => c.refId)
    );
    const newCp: Counterparty = {
      id: generateId('cp'),
      refId,
      alias: values.alias,
      legalDisplayName: values.legalDisplayName,
      category: values.category,
      city: values.city,
      state: values.state,
      contactName: values.contactName,
      contactEmail: values.contactEmail,
      contactPhone: values.contactPhone,
      taxRefNote: values.taxRefNote || 'DEMO-REF-000',
      riskLabel: values.riskLabel,
      status: 'Active',
      notes: values.notes || '',
      createdAt: ts,
      updatedAt: ts,
    };
    const audit = makeAudit(
      state,
      'Counterparty',
      newCp.id,
      newCp.refId,
      'Counterparty Added',
      `Added ${newCp.legalDisplayName}.`
    );
    set((s) => ({
      counterparties: [newCp, ...s.counterparties],
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`Added counterparty ${newCp.alias}.`);
    return newCp;
  },

  updateCounterparty: (id, values) => {
    const state = get();
    const target = state.counterparties.find((c) => c.id === id);
    if (!target) return false;
    const ts = nowISO();
    const audit = makeAudit(
      state,
      'Counterparty',
      id,
      target.refId,
      'Counterparty Updated',
      `Updated profile for ${values.legalDisplayName}.`
    );
    set((s) => ({
      counterparties: s.counterparties.map((c) =>
        c.id === id ? { ...c, ...values, taxRefNote: values.taxRefNote || c.taxRefNote, notes: values.notes ?? c.notes, updatedAt: ts } : c
      ),
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`Updated counterparty ${values.alias}.`);
    return true;
  },

  toggleArchiveCounterparty: (id) => {
    const ts = nowISO();
    const state = get();
    const target = state.counterparties.find((c) => c.id === id);
    if (!target) return;
    const nextStatus = target.status === 'Archived' ? 'Active' : 'Archived';
    const audit = makeAudit(
      state,
      'Counterparty',
      id,
      target.refId,
      `Counterparty ${nextStatus}`,
      `Status updated to ${nextStatus}.`
    );
    set((s) => ({
      counterparties: s.counterparties.map((c) => (c.id === id ? { ...c, status: nextStatus, updatedAt: ts } : c)),
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`${target.alias} set to ${nextStatus}.`, 'info');
  },

  addDocumentVersion: (values) => {
    const state = get();
    const ts = nowISO();
    const contract = state.contracts.find((c) => c.id === values.contractId);
    const refId = nextRefId(
      state.settings.numberingPrefixes.document,
      state.documents.map((d) => d.refId)
    );
    const newDoc: DocumentVersion = {
      id: generateId('doc'),
      refId,
      contractId: values.contractId,
      versionNumber: values.versionNumber,
      filename: values.filename,
      previewNote: values.previewNote || 'Local metadata record (no external upload).',
      documentType: values.documentType,
      authorId: values.authorId,
      uploadedDate: ts.slice(0, 10),
      changeSummary: values.changeSummary,
      isCurrent: values.markCurrent,
      sizeKB: values.sizeKB,
      status: 'Draft',
      metadataSnapshot: {
        value: contract?.value ?? 0,
        currency: contract?.currency ?? 'INR',
        effectiveDate: contract?.effectiveDate ?? ts.slice(0, 10),
        endDate: contract?.endDate ?? ts.slice(0, 10),
        noticeDate: contract?.noticeDate ?? ts.slice(0, 10),
      },
      createdAt: ts,
      updatedAt: ts,
    };
    const audit = makeAudit(
      state,
      'Document',
      newDoc.id,
      newDoc.refId,
      'Document Version Added',
      `Logged ${newDoc.versionNumber} (${newDoc.filename}) for ${contract?.refId ?? values.contractId}.`
    );
    set((s) => ({
      documents: [
        newDoc,
        ...s.documents.map((d) =>
          values.markCurrent && d.contractId === values.contractId && d.isCurrent
            ? { ...d, isCurrent: false, status: d.status === 'Approved' ? 'Superseded' : d.status, updatedAt: ts }
            : d
        ),
      ],
      contracts: values.markCurrent
        ? s.contracts.map((c) => (c.id === values.contractId ? { ...c, currentVersionId: newDoc.id, updatedAt: ts } : c))
        : s.contracts,
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`Version ${newDoc.versionNumber} added.`);
    return newDoc;
  },

  toggleArchiveDocument: (id) => {
    const state = get();
    const target = state.documents.find((d) => d.id === id);
    if (!target) return;
    const ts = nowISO();
    const nextStatus = target.status === 'Archived' ? 'Draft' : 'Archived';
    const audit = makeAudit(
      state,
      'Document',
      id,
      target.refId,
      nextStatus === 'Archived' ? 'Document Archived' : 'Document Restored',
      `Set ${target.versionNumber} status to ${nextStatus}.`
    );
    set((s) => ({
      documents: s.documents.map((d) =>
        d.id === id ? { ...d, status: nextStatus, isCurrent: nextStatus === 'Archived' ? false : d.isCurrent, updatedAt: ts } : d
      ),
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`${target.refId} marked ${nextStatus}.`, 'info');
  },

  addReview: (values) => {
    const state = get();
    const ts = nowISO();
    const refId = nextRefId(
      state.settings.numberingPrefixes.review,
      state.reviews.map((r) => r.refId)
    );
    const newRev: ReviewItem = {
      id: generateId('rev'),
      refId,
      contractId: values.contractId,
      contractVersionId: values.contractVersionId,
      reviewerId: values.reviewerId,
      role: values.role,
      requestedDate: values.requestedDate,
      dueDate: values.dueDate,
      comment: values.comment || 'Assigned for review.',
      decision: 'Pending',
      approvalStage: values.approvalStage,
      sequenceOrder: values.sequenceOrder,
      isParallel: values.isParallel,
      isArchived: false,
      createdAt: ts,
      updatedAt: ts,
    };
    const audit = makeAudit(
      state,
      'Review',
      newRev.id,
      newRev.refId,
      'Review Assigned',
      `Assigned ${newRev.approvalStage} (${newRev.isParallel ? 'Parallel' : 'Sequential'}).`
    );
    set((s) => ({
      reviews: [newRev, ...s.reviews],
      contracts: s.contracts.map((c) =>
        c.id === values.contractId && c.status === 'Draft' ? { ...c, status: 'In Review', updatedAt: ts } : c
      ),
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`Review ${newRev.refId} assigned.`);
    return newRev;
  },

  decideReview: (id, decision, comment) => {
    const ts = nowISO();
    const state = get();
    const target = state.reviews.find((r) => r.id === id);
    if (!target) return false;
    // Enforce sequential ordering: block higher sequence if an earlier non-parallel step for the same contract is not Approved
    if (!target.isParallel && target.sequenceOrder > 1 && decision === 'Approved') {
      const priorBlocking = state.reviews.find(
        (r) =>
          !r.isArchived &&
          r.contractId === target.contractId &&
          r.sequenceOrder < target.sequenceOrder &&
          r.decision !== 'Approved'
      );
      if (priorBlocking) {
        get().pushToast(
          `Blocked: complete sequence #${priorBlocking.sequenceOrder} (${priorBlocking.refId}) before approving.`,
          'warning'
        );
        return false;
      }
    }
    const actor = state.staff.find((s) => s.id === state.activeStaffId) ?? state.staff[0];
    const doc = state.documents.find((d) => d.id === target.contractVersionId);
    const audit = makeAudit(
      state,
      'Review',
      id,
      target.refId,
      `Review ${decision}`,
      comment?.trim() || `Marked review as ${decision}.`
    );

    set((s) => ({
      reviews: s.reviews.map((r) =>
        r.id === id
          ? {
              ...r,
              decision,
              comment: comment?.trim() || r.comment,
              decisionDate: ts.slice(0, 10),
              updatedAt: ts,
            }
          : r
      ),
      contracts:
        decision === 'Approved'
          ? s.contracts.map((c) =>
              c.id === target.contractId
                ? {
                    ...c,
                    status: c.status === 'In Review' || c.status === 'Draft' ? 'Approved' : c.status,
                    approvedSnapshot: {
                      versionNumber: doc?.versionNumber ?? 'v1.0',
                      approvedAt: ts.slice(0, 10),
                      approvedBy: actor.name,
                      value: c.value,
                      endDate: c.endDate,
                    },
                    updatedAt: ts,
                  }
                : c
            )
          : decision === 'Rejected'
            ? s.contracts.map((c) => (c.id === target.contractId ? { ...c, status: 'Rejected', updatedAt: ts } : c))
            : s.contracts,
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`${target.refId} marked ${decision}.`, decision === 'Rejected' ? 'warning' : 'success');
    return true;
  },

  toggleArchiveReview: (id) => {
    const state = get();
    const target = state.reviews.find((r) => r.id === id);
    if (!target) return;
    const ts = nowISO();
    const nextArchived = !target.isArchived;
    set((s) => ({
      reviews: s.reviews.map((r) => (r.id === id ? { ...r, isArchived: nextArchived, updatedAt: ts } : r)),
      auditLogs: [
        makeAudit(state, 'Review', id, target.refId, nextArchived ? 'Review Archived' : 'Review Restored', 'Updated archive state.'),
        ...s.auditLogs,
      ],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`${target.refId} ${nextArchived ? 'archived' : 'restored'}.`, 'info');
  },

  addObligation: (values) => {
    const state = get();
    const ts = nowISO();
    const refId = nextRefId(
      state.settings.numberingPrefixes.obligation,
      state.obligations.map((o) => o.refId)
    );
    const newObl: Obligation = {
      id: generateId('obl'),
      refId,
      contractId: values.contractId,
      label: values.label,
      category: values.category,
      responsibleId: values.responsibleId,
      dueDate: values.dueDate,
      frequency: values.frequency,
      requirementNote: values.requirementNote,
      evidenceRef: values.evidenceRef || 'PENDING',
      status: 'Upcoming',
      escalationDays: values.escalationDays,
      isArchived: false,
      createdAt: ts,
      updatedAt: ts,
    };
    const audit = makeAudit(
      state,
      'Obligation',
      newObl.id,
      newObl.refId,
      'Obligation Logged',
      `Added obligation "${newObl.label}".`
    );
    set((s) => ({
      obligations: [newObl, ...s.obligations],
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`Obligation ${newObl.refId} added.`);
    return newObl;
  },

  updateObligation: (id, values) => {
    const state = get();
    const target = state.obligations.find((o) => o.id === id);
    if (!target) return false;
    const ts = nowISO();
    const audit = makeAudit(state, 'Obligation', id, target.refId, 'Obligation Updated', `Edited "${values.label}".`);
    set((s) => ({
      obligations: s.obligations.map((o) =>
        o.id === id ? { ...o, ...values, evidenceRef: values.evidenceRef || o.evidenceRef, updatedAt: ts } : o
      ),
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`Updated ${target.refId}.`);
    return true;
  },

  updateObligationStatus: (id, status) => {
    const ts = nowISO();
    const state = get();
    const target = state.obligations.find((o) => o.id === id);
    if (!target) return;
    const audit = makeAudit(
      state,
      'Obligation',
      id,
      target.refId,
      'Obligation Updated',
      `Status changed to ${status}.`
    );

    const newObls: Obligation[] = [];
    if (status === 'Completed' && target.status !== 'Completed' && target.frequency !== 'One-time') {
      const nextDue = advanceDueDate(target.dueDate, target.frequency);
      if (nextDue) {
        const nextRef = nextRefId(
          state.settings.numberingPrefixes.obligation,
          state.obligations.map((o) => o.refId)
        );
        newObls.push({
          ...target,
          id: generateId('obl'),
          refId: nextRef,
          dueDate: nextDue,
          status: 'Upcoming',
          evidenceRef: 'PENDING',
          completedDate: undefined,
          createdAt: ts,
          updatedAt: ts,
        });
      }
    }

    set((s) => ({
      obligations: [
        ...newObls,
        ...s.obligations.map((o) =>
          o.id === id
            ? {
                ...o,
                status,
                completedDate: status === 'Completed' ? ts.slice(0, 10) : o.completedDate,
                updatedAt: ts,
              }
            : o
        ),
      ],
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    if (newObls.length > 0) {
      get().pushToast(`${target.refId} completed. Next recurring ${newObls[0].refId} scheduled for ${newObls[0].dueDate}.`);
    } else {
      get().pushToast(`${target.refId} set to ${status}.`);
    }
  },

  toggleArchiveObligation: (id) => {
    const ts = nowISO();
    const state = get();
    const target = state.obligations.find((o) => o.id === id);
    if (!target) return;
    const nextArchived = !target.isArchived;
    set((s) => ({
      obligations: s.obligations.map((o) => (o.id === id ? { ...o, isArchived: nextArchived, updatedAt: ts } : o)),
      auditLogs: [
        makeAudit(state, 'Obligation', id, target.refId, nextArchived ? 'Archived' : 'Restored', 'Updated archive state.'),
        ...s.auditLogs,
      ],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
  },

  addRenewal: (values) => {
    const state = get();
    const ts = nowISO();
    const contract = state.contracts.find((c) => c.id === values.contractId);
    if (contract?.isArchived) {
      get().pushToast(`${contract.refId} is archived (read-only). Restore it to log a renewal/amendment.`, 'warning');
      return null;
    }
    const refId = nextRefId(
      state.settings.numberingPrefixes.renewal,
      state.renewals.map((r) => r.refId)
    );
    const newRen: RenewalAmendment = {
      id: generateId('ren'),
      refId,
      contractId: values.contractId,
      recordType: values.recordType,
      decision: values.decision,
      decisionDate: values.decisionDate,
      noticeReminderDate: values.noticeReminderDate,
      amendmentVersion: values.amendmentVersion,
      effectiveDate: values.effectiveDate,
      newEndDate: values.newEndDate || contract?.endDate,
      newValue: values.newValue,
      previousEndDate: contract?.endDate ?? values.effectiveDate,
      previousValue: contract?.value ?? 0,
      updatedTermsNote: values.updatedTermsNote,
      reason: values.reason,
      reviewId: values.reviewId || undefined,
      reviewerId: values.reviewerId,
      status: 'Open',
      isArchived: false,
      createdAt: ts,
      updatedAt: ts,
    };
    const audit = makeAudit(
      state,
      'Renewal',
      newRen.id,
      newRen.refId,
      `${newRen.recordType} Logged`,
      `Logged ${newRen.recordType.toLowerCase()} ${newRen.amendmentVersion} for ${contract?.refId ?? values.contractId}.`
    );
    set((s) => ({
      renewals: [newRen, ...s.renewals],
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`${newRen.recordType} ${newRen.refId} recorded.`);
    return newRen;
  },

  updateRenewalStatus: (id, status) => {
    const ts = nowISO();
    const state = get();
    const target = state.renewals.find((r) => r.id === id);
    if (!target) return;
    const contract = state.contracts.find((c) => c.id === target.contractId);
    if (contract?.isArchived) {
      get().pushToast(`${contract.refId} is archived (read-only).`, 'warning');
      return;
    }
    const audit = makeAudit(state, 'Renewal', id, target.refId, 'Cycle Updated', `Status changed to ${status}.`);
    set((s) => ({
      renewals: s.renewals.map((r) => (r.id === id ? { ...r, status, updatedAt: ts } : r)),
      contracts:
        status === 'Completed' && target.newEndDate
          ? s.contracts.map((c) =>
              c.id === target.contractId
                ? {
                    ...c,
                    endDate: target.newEndDate ?? c.endDate,
                    value: target.newValue ?? c.value,
                    status: target.recordType === 'Amendment' ? 'Amended' : 'Active',
                    updatedAt: ts,
                  }
                : c
            )
          : s.contracts,
      auditLogs: [audit, ...s.auditLogs],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`${target.refId} marked ${status}.`);
  },

  toggleArchiveRenewal: (id) => {
    const state = get();
    const target = state.renewals.find((r) => r.id === id);
    if (!target) return;
    const ts = nowISO();
    const nextArchived = !target.isArchived;
    set((s) => ({
      renewals: s.renewals.map((r) => (r.id === id ? { ...r, isArchived: nextArchived, status: nextArchived ? 'Archived' : 'Open', updatedAt: ts } : r)),
      auditLogs: [
        makeAudit(state, 'Renewal', id, target.refId, nextArchived ? 'Renewal Archived' : 'Renewal Restored', 'Updated archive state.'),
        ...s.auditLogs,
      ],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast(`${target.refId} ${nextArchived ? 'archived' : 'restored'}.`, 'info');
  },

  updateSettings: (partial) => {
    const ts = nowISO();
    const state = get();
    set((s) => ({
      settings: { ...s.settings, ...partial },
      auditLogs: [
        makeAudit(state, 'Settings', 'settings', 'CFG-001', 'Settings Updated', 'Saved updated workspace configuration.'),
        ...s.auditLogs,
      ],
      lastUpdated: ts,
    }));
    persistSnapshot(get());
    get().pushToast('Workspace settings saved.');
  },

  markAllNotificationsRead: () => {
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
    persistSnapshot(get());
  },

  importBackupJSON: (raw) => {
    const check = validateBackupJSON(raw);
    if (!check.ok || !check.data) {
      return { ok: false, error: check.error ?? 'Invalid backup file.' };
    }
    const next = check.data;
    applyThemeClass(next.settings.theme);
    set({ ...next, lastUpdated: nowISO() });
    savePersistedState(next);
    get().pushToast('Backup validated and restored.');
    return { ok: true };
  },

  resetDemoData: () => {
    clearPersistedState();
    const fresh = createSeedState();
    applyThemeClass(fresh.settings.theme);
    set({ ...fresh });
    savePersistedState(fresh);
    get().pushToast('Demo workspace reset to initial seed data.', 'info');
  },
}));
