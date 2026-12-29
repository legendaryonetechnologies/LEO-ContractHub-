import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, CheckCircle2, Clock, MessageSquareWarning, Plus, Search, XCircle } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { APPROVAL_STAGE_OPTIONS, REVIEW_DECISION_BADGE, REVIEW_DECISION_OPTIONS } from '@/config/constants';
import { getPermissions } from '@/config/roles';
import { reviewFormSchema } from '@/lib/validation';
import { cn, formatDate, todayISO } from '@/lib/utils';
import type { ApprovalStage } from '@/types/domain';

export function ReviewsPage() {
  const reviews = useAppStore((s) => s.reviews);
  const contracts = useAppStore((s) => s.contracts);
  const documents = useAppStore((s) => s.documents);
  const staff = useAppStore((s) => s.staff);
  const settings = useAppStore((s) => s.settings);
  const activeRole = useAppStore((s) => s.activeRole);
  const addReview = useAppStore((s) => s.addReview);
  const decideReview = useAppStore((s) => s.decideReview);
  const toggleArchiveReview = useAppStore((s) => s.toggleArchiveReview);

  const perms = getPermissions(activeRole);
  const contractMap = useMemo(() => new Map(contracts.map((c) => [c.id, c])), [contracts]);
  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s])), [staff]);

  const [query, setQuery] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('ALL');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [contractId, setContractId] = useState(contracts[0]?.id ?? '');
  const [reviewerId, setReviewerId] = useState(staff[4]?.id ?? staff[0]?.id ?? '');
  const [approvalStage, setApprovalStage] = useState<ApprovalStage>('Finance Sign-off');
  const [dueDate, setDueDate] = useState(todayISO());
  const [sequenceOrder, setSequenceOrder] = useState('1');
  const [isParallel, setIsParallel] = useState(true);
  const [comment, setComment] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reviews.filter((r) => {
      if (decisionFilter !== 'ALL' && r.decision !== decisionFilter) return false;
      if (!q) return true;
      const cTitle = contractMap.get(r.contractId)?.title.toLowerCase() ?? '';
      return (
        r.refId.toLowerCase().includes(q) ||
        r.approvalStage.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q) ||
        cTitle.includes(q)
      );
    });
  }, [reviews, query, decisionFilter, contractMap]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const reviewer = staffMap.get(reviewerId);
    const ver = documents.find((d) => d.contractId === contractId && d.isCurrent) ?? documents[0];
    const result = reviewFormSchema.safeParse({
      contractId,
      contractVersionId: ver?.id ?? 'doc-1',
      reviewerId,
      role: reviewer?.role ?? 'finance_user',
      requestedDate: todayISO(),
      dueDate,
      approvalStage,
      sequenceOrder: Number(sequenceOrder) || 1,
      isParallel,
      comment,
    });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Invalid review assignment.');
      return;
    }
    addReview(result.data);
    setComment('');
    setShowForm(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl lg:text-3xl font-bold text-navy-900 dark:text-white">
            Approvals & Review Matrix
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Configure sequential or parallel reviewers and preserve approved revision snapshots.
          </p>
        </div>
        {perms.canCreate && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 text-xs font-medium self-start"
          >
            <Plus className="h-4 w-4" />
            Assign Review
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-4">
          {error && <div className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <select value={contractId} onChange={(e) => setContractId(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              {contracts.map((c) => <option key={c.id} value={c.id}>{c.refId} — {c.title}</option>)}
            </select>
            <select value={reviewerId} onChange={(e) => setReviewerId(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.title})</option>)}
            </select>
            <select value={approvalStage} onChange={(e) => setApprovalStage(e.target.value as ApprovalStage)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              {APPROVAL_STAGE_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
            <input type="number" min={1} max={10} value={sequenceOrder} onChange={(e) => setSequenceOrder(e.target.value)} placeholder="Sequence #" className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" />
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={isParallel} onChange={(e) => setIsParallel(e.target.checked)} />
              Parallel review stage
            </label>
            <input placeholder="Instructions / comment" value={comment} onChange={(e) => setComment(e.target.value)} className="md:col-span-3 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg text-xs border border-slate-300 dark:border-navy-700">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg text-xs bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 font-medium">Assign</button>
          </div>
        </form>
      )}

      {/* Compact Stage Summary Matrix */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {REVIEW_DECISION_OPTIONS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setDecisionFilter((prev) => (prev === status ? 'ALL' : status))}
            className={cn(
              'text-left bg-white dark:bg-navy-900 rounded-xl border p-4 transition-colors',
              decisionFilter === status
                ? 'border-gold-500 ring-1 ring-gold-500/40'
                : 'border-slate-200 dark:border-navy-800 hover:border-gold-300'
            )}
          >
            <div className="text-xs text-slate-500">{status}</div>
            <div className="text-xl font-bold tabular-nums mt-1">
              {reviews.filter((r) => r.decision === status).length}
            </div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reviews by ref, contract, stage, or comment..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-sm"
          />
        </div>
        <select
          value={decisionFilter}
          onChange={(e) => setDecisionFilter(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm"
        >
          <option value="ALL">All Decisions</option>
          {REVIEW_DECISION_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      <div className="space-y-4">
        {filtered.map((rev) => {
          const contract = contractMap.get(rev.contractId);
          const reviewer = staffMap.get(rev.reviewerId);
          const draftComment = commentDrafts[rev.id] ?? '';
          const canDecide =
            !rev.isArchived &&
            (rev.decision === 'Pending' || rev.decision === 'Changes Requested' || rev.decision === 'Deferred');
          return (
            <div
              key={rev.id}
              className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-3"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">{rev.refId}</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-navy-50 dark:bg-navy-800 text-navy-700 dark:text-slate-200">
                      {rev.approvalStage} • {rev.isParallel ? 'Parallel' : `Seq #${rev.sequenceOrder}`}
                    </span>
                    <span className={cn('text-xs px-2.5 py-0.5 rounded-full border font-medium', REVIEW_DECISION_BADGE[rev.decision])}>
                      {rev.decision}
                    </span>
                    {rev.isArchived && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        Archived
                      </span>
                    )}
                  </div>
                  <div className="font-semibold text-navy-900 dark:text-white">
                    {contract ? (
                      <Link to={`/contracts/${contract.id}`} className="hover:text-gold-600 dark:hover:text-gold-400 hover:underline">
                        {contract.title}
                      </Link>
                    ) : (
                      rev.contractId
                    )}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
                  <div className="text-xs text-slate-500">
                    Reviewer: {reviewer?.name ?? rev.reviewerId} • Due {formatDate(rev.dueDate, settings.dateFormat)}
                    {rev.decisionDate && ` • Decided ${formatDate(rev.decisionDate, settings.dateFormat)}`}
                  </div>
                </div>
                {perms.canArchive && (
                  <button
                    type="button"
                    onClick={() => toggleArchiveReview(rev.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 text-xs text-slate-500 hover:text-navy-900 dark:hover:text-white self-start"
                  >
                    <Archive className="h-3.5 w-3.5" /> {rev.isArchived ? 'Restore' : 'Archive'}
                  </button>
                )}
              </div>

              {canDecide && perms.canApprove && (
                <div className="pt-3 border-t border-slate-100 dark:border-navy-800 flex flex-col lg:flex-row gap-2">
                  <input
                    value={draftComment}
                    onChange={(e) => setCommentDrafts((p) => ({ ...p, [rev.id]: e.target.value }))}
                    placeholder="Optional decision comment..."
                    className="flex-1 rounded-lg border border-slate-300 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 px-3 py-1.5 text-xs"
                  />
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (decideReview(rev.id, 'Approved', draftComment || 'Approved via LEO ContractHub review console.')) {
                          setCommentDrafts((p) => ({ ...p, [rev.id]: '' }));
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        decideReview(rev.id, 'Changes Requested', draftComment || 'Changes requested prior to approval.');
                        setCommentDrafts((p) => ({ ...p, [rev.id]: '' }));
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium"
                    >
                      <MessageSquareWarning className="h-3.5 w-3.5" /> Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        decideReview(rev.id, 'Deferred', draftComment || 'Deferred for subsequent review cycle.');
                        setCommentDrafts((p) => ({ ...p, [rev.id]: '' }));
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-600 hover:bg-slate-700 text-white text-xs font-medium"
                    >
                      <Clock className="h-3.5 w-3.5" /> Defer
                    </button>
                    {perms.canReject && (
                      <button
                        type="button"
                        onClick={() => {
                          decideReview(rev.id, 'Rejected', draftComment || 'Rejected — revisions requested.');
                          setCommentDrafts((p) => ({ ...p, [rev.id]: '' }));
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
