import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Lock, Plus, RefreshCw, Search } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { RENEWAL_DECISION_OPTIONS, REVIEW_CYCLE_STATUS_OPTIONS } from '@/config/constants';
import { getPermissions } from '@/config/roles';
import { renewalFormSchema } from '@/lib/validation';
import { formatCurrency, formatDate, todayISO } from '@/lib/utils';
import type { RenewalDecisionType, ReviewCycleStatus } from '@/types/domain';

export function RenewalsPage() {
  const renewals = useAppStore((s) => s.renewals);
  const contracts = useAppStore((s) => s.contracts);
  const reviews = useAppStore((s) => s.reviews);
  const settings = useAppStore((s) => s.settings);
  const activeRole = useAppStore((s) => s.activeRole);
  const activeStaffId = useAppStore((s) => s.activeStaffId);
  const addRenewal = useAppStore((s) => s.addRenewal);
  const updateRenewalStatus = useAppStore((s) => s.updateRenewalStatus);
  const toggleArchiveRenewal = useAppStore((s) => s.toggleArchiveRenewal);

  const perms = getPermissions(activeRole);
  const contractMap = useMemo(() => new Map(contracts.map((c) => [c.id, c])), [contracts]);
  const reviewMap = useMemo(() => new Map(reviews.map((r) => [r.id, r])), [reviews]);
  const activeContracts = useMemo(() => contracts.filter((c) => !c.isArchived), [contracts]);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'Renewal' | 'Amendment'>('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const [contractId, setContractId] = useState(activeContracts[0]?.id ?? contracts[0]?.id ?? '');
  const [recordType, setRecordType] = useState<'Renewal' | 'Amendment'>('Renewal');
  const [decision, setDecision] = useState<RenewalDecisionType>('Renew with Amendment');
  const [amendmentVersion, setAmendmentVersion] = useState('v2.1');
  const [reviewId, setReviewId] = useState('');
  const [newValue, setNewValue] = useState(String(activeContracts[0]?.value ?? 1500000));
  const [newEndDate, setNewEndDate] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [updatedTermsNote, setUpdatedTermsNote] = useState('');
  const [reason, setReason] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return renewals.filter((r) => {
      if (typeFilter !== 'ALL' && r.recordType !== typeFilter) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (!q) return true;
      const cTitle = contractMap.get(r.contractId)?.title.toLowerCase() ?? '';
      return (
        r.refId.toLowerCase().includes(q) ||
        r.decision.toLowerCase().includes(q) ||
        r.updatedTermsNote.toLowerCase().includes(q) ||
        cTitle.includes(q)
      );
    });
  }, [renewals, query, typeFilter, statusFilter, contractMap]);

  function handleContractChange(nextId: string) {
    setContractId(nextId);
    const c = contractMap.get(nextId);
    if (c) setNewValue(String(c.value));
    setReviewId('');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const result = renewalFormSchema.safeParse({
      contractId,
      recordType,
      decision,
      decisionDate: todayISO(),
      noticeReminderDate: todayISO(),
      amendmentVersion,
      effectiveDate: todayISO(),
      newEndDate,
      newValue,
      updatedTermsNote,
      reason,
      reviewId: reviewId || undefined,
      reviewerId: activeStaffId,
    });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Invalid renewal entry.');
      return;
    }
    const created = addRenewal(result.data);
    if (created) {
      setUpdatedTermsNote('');
      setReason('');
      setReviewId('');
      setShowForm(false);
    }
  }

  const contractReviews = reviews.filter((r) => r.contractId === contractId && !r.isArchived);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl lg:text-3xl font-bold text-navy-900 dark:text-white">
            Renewals & Amendments
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Record renewal decisions or amendments without overwriting prior contract terms. Archived contracts remain read-only.
          </p>
        </div>
        {perms.canCreate && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 text-xs font-medium self-start"
          >
            <Plus className="h-4 w-4" />
            Log Renewal / Amendment
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-4">
          {error && <div className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <select value={contractId} onChange={(e) => handleContractChange(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              {activeContracts.map((c) => <option key={c.id} value={c.id}>{c.refId} — {c.title}</option>)}
            </select>
            <select value={recordType} onChange={(e) => setRecordType(e.target.value as 'Renewal' | 'Amendment')} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              <option value="Renewal">Renewal</option>
              <option value="Amendment">Amendment</option>
            </select>
            <select value={decision} onChange={(e) => setDecision(e.target.value as RenewalDecisionType)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              {RENEWAL_DECISION_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input placeholder="Amendment version (e.g. v2.1)" value={amendmentVersion} onChange={(e) => setAmendmentVersion(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
            <input type="number" placeholder="Proposed value" value={newValue} onChange={(e) => setNewValue(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
            <input type="date" value={newEndDate} onChange={(e) => setNewEndDate(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" />
            <select value={reviewId} onChange={(e) => setReviewId(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              <option value="">Linked review (optional)</option>
              {contractReviews.map((r) => (
                <option key={r.id} value={r.id}>{r.refId} — {r.approvalStage} ({r.decision})</option>
              ))}
            </select>
            <input placeholder="Updated terms summary" value={updatedTermsNote} onChange={(e) => setUpdatedTermsNote(e.target.value)} className="md:col-span-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
            <input placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} className="md:col-span-3 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg text-xs border border-slate-300 dark:border-navy-700">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg text-xs bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 font-medium">Save Cycle</button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ref, contract, terms..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-sm"
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'Renewal' | 'Amendment')} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm">
          <option value="ALL">All Types</option>
          <option value="Renewal">Renewals</option>
          <option value="Amendment">Amendments</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm">
          <option value="ALL">All Statuses</option>
          {REVIEW_CYCLE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((ren) => {
          const contract = contractMap.get(ren.contractId);
          const linkedReview = ren.reviewId ? reviewMap.get(ren.reviewId) : undefined;
          const isLocked = Boolean(contract?.isArchived || ren.isArchived);
          return (
            <div
              key={ren.id}
              className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-slate-500">
                    {ren.refId} • {ren.recordType}
                    {isLocked && (
                      <span className="ml-1.5 inline-flex items-center gap-0.5 text-slate-400">
                        <Lock className="h-3 w-3" /> Read-only
                      </span>
                    )}
                  </span>
                  <h3 className="font-semibold text-navy-900 dark:text-white mt-0.5">
                    {contract ? (
                      <Link to={`/contracts/${contract.id}`} className="hover:text-gold-600 dark:hover:text-gold-400 hover:underline">
                        {contract.title}
                      </Link>
                    ) : (
                      ren.contractId
                    )}
                  </h3>
                </div>
                {perms.canEdit && !isLocked ? (
                  <select
                    value={ren.status}
                    onChange={(e) => updateRenewalStatus(ren.id, e.target.value as ReviewCycleStatus)}
                    className="text-xs px-2 py-1 rounded-full bg-gold-50 dark:bg-gold-700/20 text-gold-700 dark:text-gold-300 border border-gold-200 dark:border-gold-700/40 font-medium"
                  >
                    {REVIEW_CYCLE_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s} className="bg-white text-slate-900">{s}</option>
                    ))}
                  </select>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-gold-50 dark:bg-gold-700/20 text-gold-700 dark:text-gold-300 border border-gold-200 dark:border-gold-700/40 font-medium">
                    <RefreshCw className="h-3 w-3" />
                    {ren.status}
                  </span>
                )}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-300">
                Decision: <span className="font-medium text-navy-900 dark:text-white">{ren.decision}</span> ({ren.amendmentVersion})
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{ren.updatedTermsNote}</p>
              {linkedReview && (
                <div className="text-[11px] text-slate-500">
                  Linked Review: <Link to="/reviews" className="font-mono text-gold-700 dark:text-gold-400 hover:underline">{linkedReview.refId}</Link> ({linkedReview.decision})
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-navy-800 text-xs">
                <div>
                  <div className="text-slate-400">Previous Value</div>
                  <div className="font-medium tabular-nums">
                    {formatCurrency(ren.previousValue, contract?.currency ?? 'INR')}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Proposed Value</div>
                  <div className="font-medium tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatCurrency(ren.newValue ?? ren.previousValue, contract?.currency ?? 'INR')}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Notice Reminder</div>
                  <div className="font-medium">{formatDate(ren.noticeReminderDate, settings.dateFormat)}</div>
                </div>
                <div>
                  <div className="text-slate-400">Effective Date</div>
                  <div className="font-medium">{formatDate(ren.effectiveDate, settings.dateFormat)}</div>
                </div>
              </div>
              {perms.canArchive && !contract?.isArchived && (
                <div className="pt-2 border-t border-slate-100 dark:border-navy-800 flex justify-end">
                  <button
                    type="button"
                    onClick={() => toggleArchiveRenewal(ren.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-navy-700 text-xs text-slate-500 hover:text-navy-900 dark:hover:text-white"
                  >
                    <Archive className="h-3.5 w-3.5" /> {ren.isArchived ? 'Restore' : 'Archive'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
