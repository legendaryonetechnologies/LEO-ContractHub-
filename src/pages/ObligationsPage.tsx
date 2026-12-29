import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Archive, CalendarClock, FileSpreadsheet, List, Pencil, Plus, Search } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import {
  OBLIGATION_FREQUENCY_OPTIONS,
  OBLIGATION_STATUS_BADGE,
  OBLIGATION_STATUS_OPTIONS,
} from '@/config/constants';
import { getPermissions } from '@/config/roles';
import { exportObligationsToCSV } from '@/lib/exports';
import { obligationFormSchema } from '@/lib/validation';
import { cn, daysUntil, formatDate, todayISO } from '@/lib/utils';
import type { Obligation, ObligationFrequency, ObligationStatus } from '@/types/domain';

export function ObligationsPage() {
  const obligations = useAppStore((s) => s.obligations);
  const contracts = useAppStore((s) => s.contracts);
  const staff = useAppStore((s) => s.staff);
  const settings = useAppStore((s) => s.settings);
  const activeRole = useAppStore((s) => s.activeRole);
  const addObligation = useAppStore((s) => s.addObligation);
  const updateObligation = useAppStore((s) => s.updateObligation);
  const updateObligationStatus = useAppStore((s) => s.updateObligationStatus);
  const toggleArchiveObligation = useAppStore((s) => s.toggleArchiveObligation);

  const perms = getPermissions(activeRole);
  const contractMap = useMemo(() => new Map(contracts.map((c) => [c.id, c])), [contracts]);
  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s.name])), [staff]);

  const [view, setView] = useState<'table' | 'timeline'>('table');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [showArchived, setShowArchived] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const [contractId, setContractId] = useState(contracts[0]?.id ?? '');
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState(settings.obligationCategories[0] ?? 'SLA Reporting');
  const [responsibleId, setResponsibleId] = useState(staff[0]?.id ?? '');
  const [dueDate, setDueDate] = useState(todayISO());
  const [frequency, setFrequency] = useState<ObligationFrequency>('Quarterly');
  const [requirementNote, setRequirementNote] = useState('');
  const [evidenceRef, setEvidenceRef] = useState('');
  const [escalationDays, setEscalationDays] = useState(String(settings.escalationThresholdDays));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return obligations
      .filter((o) => {
        if (!showArchived && o.isArchived) return false;
        if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
        if (categoryFilter !== 'ALL' && o.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          o.label.toLowerCase().includes(q) ||
          o.refId.toLowerCase().includes(q) ||
          o.requirementNote.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [obligations, query, statusFilter, categoryFilter, showArchived]);

  function openNew() {
    setEditingId(null);
    setContractId(contracts[0]?.id ?? '');
    setLabel('');
    setCategory(settings.obligationCategories[0] ?? 'SLA Reporting');
    setResponsibleId(staff[0]?.id ?? '');
    setDueDate(todayISO());
    setFrequency('Quarterly');
    setRequirementNote('');
    setEvidenceRef('');
    setEscalationDays(String(settings.escalationThresholdDays));
    setError('');
    setShowForm(true);
  }

  function openEdit(o: Obligation) {
    setEditingId(o.id);
    setContractId(o.contractId);
    setLabel(o.label);
    setCategory(o.category);
    setResponsibleId(o.responsibleId);
    setDueDate(o.dueDate);
    setFrequency(o.frequency);
    setRequirementNote(o.requirementNote);
    setEvidenceRef(o.evidenceRef);
    setEscalationDays(String(o.escalationDays));
    setError('');
    setShowForm(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const result = obligationFormSchema.safeParse({
      contractId,
      label,
      category,
      responsibleId,
      dueDate,
      frequency,
      requirementNote,
      evidenceRef,
      escalationDays,
    });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Invalid obligation.');
      return;
    }
    if (editingId) {
      updateObligation(editingId, result.data);
    } else {
      addObligation(result.data);
    }
    setShowForm(false);
    setEditingId(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl lg:text-3xl font-bold text-navy-900 dark:text-white">
            Obligation Calendar
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Compliance milestones, recurring check-ins, and renewal notices. Completing a recurring item schedules the next cycle automatically.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 dark:border-navy-700 overflow-hidden bg-white dark:bg-navy-900">
            <button
              type="button"
              onClick={() => setView('table')}
              className={cn('px-3 py-2 text-xs flex items-center gap-1', view === 'table' && 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950')}
            >
              <List className="h-3.5 w-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setView('timeline')}
              className={cn('px-3 py-2 text-xs flex items-center gap-1', view === 'timeline' && 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950')}
            >
              <CalendarClock className="h-3.5 w-3.5" /> Timeline
            </button>
          </div>
          <button
            type="button"
            onClick={() => exportObligationsToCSV(filtered, contracts)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-medium"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            CSV
          </button>
          {perms.canCreate && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 text-xs font-medium"
            >
              <Plus className="h-4 w-4" />
              New Obligation
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-4">
          <h2 className="font-semibold text-navy-900 dark:text-white">
            {editingId ? 'Edit Obligation' : 'New Obligation'}
          </h2>
          {error && <div className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <select value={contractId} onChange={(e) => setContractId(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              {contracts.map((c) => <option key={c.id} value={c.id}>{c.refId} — {c.title}</option>)}
            </select>
            <input placeholder="Obligation label" value={label} onChange={(e) => setLabel(e.target.value)} className="md:col-span-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              {settings.obligationCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={responsibleId} onChange={(e) => setResponsibleId(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
            <select value={frequency} onChange={(e) => setFrequency(e.target.value as ObligationFrequency)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              {OBLIGATION_FREQUENCY_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
            <input placeholder="Evidence ref (optional)" value={evidenceRef} onChange={(e) => setEvidenceRef(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" />
            <input type="number" min={0} max={90} placeholder="Escalation days" value={escalationDays} onChange={(e) => setEscalationDays(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" />
            <input placeholder="Requirement note" value={requirementNote} onChange={(e) => setRequirementNote(e.target.value)} className="md:col-span-3 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="px-4 py-2 rounded-lg text-xs border border-slate-300 dark:border-navy-700">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg text-xs bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 font-medium">
              {editingId ? 'Save Changes' : 'Save Obligation'}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search obligations..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-sm"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm">
          <option value="ALL">All Statuses</option>
          {OBLIGATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm">
          <option value="ALL">All Categories</option>
          {settings.obligationCategories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 px-2">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          Show archived
        </label>
      </div>

      {view === 'table' ? (
        <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-navy-950 text-xs uppercase text-slate-500">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Ref</th>
                <th className="text-left px-4 py-3 font-medium">Obligation</th>
                <th className="text-left px-4 py-3 font-medium">Contract</th>
                <th className="text-left px-4 py-3 font-medium">Owner</th>
                <th className="text-left px-4 py-3 font-medium">Due Date</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
              {filtered.map((o) => {
                const c = contractMap.get(o.contractId);
                const d = daysUntil(o.dueDate);
                const escalate = o.status !== 'Completed' && o.status !== 'Waived' && d <= o.escalationDays;
                return (
                  <tr key={o.id} className="hover:bg-slate-50/70 dark:hover:bg-navy-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">{o.refId}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-navy-900 dark:text-white flex items-center gap-1.5">
                        {o.label}
                        {escalate && (
                          <span title={`Escalation window (${o.escalationDays}d)`}>
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">{o.category} • {o.frequency} • Evidence: {o.evidenceRef}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {c ? (
                        <Link to={`/contracts/${c.id}`} className="text-gold-700 dark:text-gold-400 hover:underline">
                          {c.refId}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{staffMap.get(o.responsibleId) ?? '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {formatDate(o.dueDate, settings.dateFormat)}
                    </td>
                    <td className="px-4 py-3">
                      {perms.canEdit && !o.isArchived ? (
                        <select
                          value={o.status}
                          onChange={(e) => updateObligationStatus(o.id, e.target.value as ObligationStatus)}
                          className={cn('text-xs px-2 py-1 rounded-full border font-medium cursor-pointer', OBLIGATION_STATUS_BADGE[o.status])}
                        >
                          {OBLIGATION_STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s} className="bg-white text-slate-900">{s}</option>
                          ))}
                        </select>
                      ) : (
                        <span className={cn('text-xs px-2.5 py-0.5 rounded-full border font-medium', OBLIGATION_STATUS_BADGE[o.status])}>
                          {o.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {perms.canEdit && !o.isArchived && (
                          <button
                            type="button"
                            onClick={() => openEdit(o)}
                            title="Edit obligation"
                            className="p-1.5 rounded-md text-slate-500 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {perms.canArchive && (
                          <button
                            type="button"
                            onClick={() => toggleArchiveObligation(o.id)}
                            title={o.isArchived ? 'Restore obligation' : 'Archive obligation'}
                            className="p-1.5 rounded-md text-slate-500 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative pl-6 border-l-2 border-gold-300 dark:border-gold-700/60 space-y-4">
          {filtered.map((o) => {
            const c = contractMap.get(o.contractId);
            return (
              <div key={o.id} className="relative bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-4">
                <span className="absolute -left-[31px] top-5 h-3.5 w-3.5 rounded-full bg-gold-500 border-2 border-white dark:border-navy-950" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-mono text-gold-700 dark:text-gold-300 font-semibold">
                    {formatDate(o.dueDate, settings.dateFormat)} • {o.refId}
                  </div>
                  <span className={cn('text-xs px-2.5 py-0.5 rounded-full border font-medium', OBLIGATION_STATUS_BADGE[o.status])}>
                    {o.status}
                  </span>
                </div>
                <div className="font-semibold text-navy-900 dark:text-white mt-1">{o.label}</div>
                <p className="text-xs text-slate-500 mt-0.5">{o.requirementNote}</p>
                <div className="text-xs text-slate-400 mt-2">
                  {c?.refId ?? '—'} • Owner: {staffMap.get(o.responsibleId) ?? '—'} • Evidence: {o.evidenceRef}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
