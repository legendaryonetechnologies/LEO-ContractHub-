import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Archive, Trash2, CheckCircle2, FileStack, CalendarClock, RefreshCw } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CONTRACT_STATUS_BADGE, OBLIGATION_STATUS_BADGE, REVIEW_DECISION_BADGE, RISK_BADGE } from '@/config/constants';
import { getPermissions } from '@/config/roles';
import { cn, formatCurrency, formatDate } from '@/lib/utils';

export function ContractDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const contracts = useAppStore((s) => s.contracts);
  const counterparties = useAppStore((s) => s.counterparties);
  const documents = useAppStore((s) => s.documents);
  const reviews = useAppStore((s) => s.reviews);
  const obligations = useAppStore((s) => s.obligations);
  const renewals = useAppStore((s) => s.renewals);
  const staff = useAppStore((s) => s.staff);
  const activeRole = useAppStore((s) => s.activeRole);
  const toggleArchiveContract = useAppStore((s) => s.toggleArchiveContract);
  const deleteDraftContract = useAppStore((s) => s.deleteDraftContract);

  const perms = getPermissions(activeRole);
  const contract = contracts.find((c) => c.id === id);

  if (!contract) {
    return (
      <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-10 text-center space-y-3">
        <h2 className="font-semibold text-lg">Contract not found</h2>
        <Link to="/contracts" className="text-sm text-gold-600 hover:underline">
          Back to Contract Register
        </Link>
      </div>
    );
  }

  const cp = counterparties.find((c) => c.id === contract.counterpartyId);
  const owner = staff.find((s) => s.id === contract.ownerId);
  const relDocs = documents.filter((d) => d.contractId === contract.id);
  const relReviews = reviews.filter((r) => r.contractId === contract.id);
  const relObls = obligations.filter((o) => o.contractId === contract.id);
  const relRenewals = renewals.filter((r) => r.contractId === contract.id);

  function handleDelete() {
    if (window.confirm(`Delete draft ${contract?.refId}?`)) {
      if (contract && deleteDraftContract(contract.id)) {
        navigate('/contracts');
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/contracts"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Register
        </Link>
        <div className="flex items-center gap-2">
          {perms.canArchive && (
            <button
              type="button"
              onClick={() => toggleArchiveContract(contract.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-navy-700 text-xs font-medium"
            >
              <Archive className="h-3.5 w-3.5" />
              {contract.isArchived ? 'Restore' : 'Archive'}
            </button>
          )}
          {perms.canDeleteDraft && contract.status === 'Draft' && (
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Draft
            </button>
          )}
        </div>
      </div>

      {/* Header card */}
      <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="font-mono text-xs text-slate-500">{contract.refId}</div>
            <h1 className="font-serif text-2xl font-bold text-navy-900 dark:text-white mt-0.5">
              {contract.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{contract.summary}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={cn('text-xs px-2.5 py-0.5 rounded-full border font-medium', RISK_BADGE[contract.riskLabel])}>
              {contract.riskLabel} Risk
            </span>
            <span className={cn('text-xs px-2.5 py-0.5 rounded-full border font-medium', CONTRACT_STATUS_BADGE[contract.status])}>
              {contract.status}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-navy-800 text-xs">
          <div><div className="text-slate-400">Counterparty</div><div className="font-medium mt-0.5">{cp?.legalDisplayName ?? '—'}</div></div>
          <div><div className="text-slate-400">Owner / Dept</div><div className="font-medium mt-0.5">{owner?.name ?? '—'} • {contract.department}</div></div>
          <div><div className="text-slate-400">Value</div><div className="font-semibold mt-0.5 tabular-nums">{formatCurrency(contract.value, contract.currency)}</div></div>
          <div><div className="text-slate-400">Term & Notice</div><div className="font-medium mt-0.5">{formatDate(contract.effectiveDate)} → {formatDate(contract.endDate)}</div></div>
        </div>

        {contract.approvedSnapshot && (
          <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Approved Snapshot ({contract.approvedSnapshot.versionNumber}) by {contract.approvedSnapshot.approvedBy} on {formatDate(contract.approvedSnapshot.approvedAt)} — {formatCurrency(contract.approvedSnapshot.value, contract.currency)}.
            </span>
          </div>
        )}
      </div>

      {/* Linked sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-3">
          <h2 className="font-semibold text-sm flex items-center gap-2"><FileStack className="h-4 w-4 text-gold-500" /> Document Versions ({relDocs.length})</h2>
          {relDocs.length === 0 ? (
            <p className="text-xs text-slate-500">No versions logged yet. <Link to="/documents" className="text-gold-600 underline">Add version</Link></p>
          ) : (
            relDocs.map((d) => (
              <div key={d.id} className="p-3 rounded-lg bg-slate-50 dark:bg-navy-950 text-xs border border-slate-100 dark:border-navy-800">
                <div className="font-medium">{d.versionNumber} — {d.filename}</div>
                <div className="text-slate-500 mt-0.5">{d.changeSummary}</div>
              </div>
            ))
          )}
        </div>

        <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-3">
          <h2 className="font-semibold text-sm flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-gold-500" /> Review History ({relReviews.length})</h2>
          {relReviews.length === 0 ? (
            <p className="text-xs text-slate-500">No reviews assigned. <Link to="/reviews" className="text-gold-600 underline">Assign review</Link></p>
          ) : (
            relReviews.map((r) => (
              <div key={r.id} className="p-3 rounded-lg bg-slate-50 dark:bg-navy-950 text-xs border border-slate-100 dark:border-navy-800 flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium">{r.approvalStage} ({r.refId})</div>
                  <div className="text-slate-500">{r.comment}</div>
                </div>
                <span className={cn('px-2 py-0.5 rounded-full border shrink-0', REVIEW_DECISION_BADGE[r.decision])}>{r.decision}</span>
              </div>
            ))
          )}
        </div>

        <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-3">
          <h2 className="font-semibold text-sm flex items-center gap-2"><CalendarClock className="h-4 w-4 text-gold-500" /> Obligations ({relObls.length})</h2>
          {relObls.length === 0 ? (
            <p className="text-xs text-slate-500">No obligations linked. <Link to="/obligations" className="text-gold-600 underline">Add obligation</Link></p>
          ) : (
            relObls.map((o) => (
              <div key={o.id} className="p-3 rounded-lg bg-slate-50 dark:bg-navy-950 text-xs border border-slate-100 dark:border-navy-800 flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium">{o.label}</div>
                  <div className="text-slate-500">Due {formatDate(o.dueDate)} • {o.frequency}</div>
                </div>
                <span className={cn('px-2 py-0.5 rounded-full border shrink-0', OBLIGATION_STATUS_BADGE[o.status])}>{o.status}</span>
              </div>
            ))
          )}
        </div>

        <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-3">
          <h2 className="font-semibold text-sm flex items-center gap-2"><RefreshCw className="h-4 w-4 text-gold-500" /> Renewals & Amendments ({relRenewals.length})</h2>
          {relRenewals.length === 0 ? (
            <p className="text-xs text-slate-500">No renewal cycles logged. <Link to="/renewals" className="text-gold-600 underline">Log renewal</Link></p>
          ) : (
            relRenewals.map((ren) => (
              <div key={ren.id} className="p-3 rounded-lg bg-slate-50 dark:bg-navy-950 text-xs border border-slate-100 dark:border-navy-800">
                <div className="font-medium">{ren.recordType} — {ren.decision} ({ren.amendmentVersion})</div>
                <div className="text-slate-500 mt-0.5">{ren.updatedTermsNote}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
