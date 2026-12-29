import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Building2, Eye, Mail, Pencil, Plus, Phone, Search, X } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { RISK_BADGE, RISK_OPTIONS, CONTRACT_STATUS_BADGE } from '@/config/constants';
import { getPermissions } from '@/config/roles';
import { counterpartyFormSchema } from '@/lib/validation';
import { cn, formatCurrency } from '@/lib/utils';
import type { Counterparty, RiskLevel } from '@/types/domain';

export function CounterpartiesPage() {
  const counterparties = useAppStore((s) => s.counterparties);
  const contracts = useAppStore((s) => s.contracts);
  const settings = useAppStore((s) => s.settings);
  const activeRole = useAppStore((s) => s.activeRole);
  const addCounterparty = useAppStore((s) => s.addCounterparty);
  const updateCounterparty = useAppStore((s) => s.updateCounterparty);
  const toggleArchiveCounterparty = useAppStore((s) => s.toggleArchiveCounterparty);
  const perms = getPermissions(activeRole);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Active' | 'Prospective' | 'Archived'>('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const [alias, setAlias] = useState('');
  const [legalDisplayName, setLegalDisplayName] = useState('');
  const [category, setCategory] = useState(settings.contractCategories[0] ?? 'IT & SaaS');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Tamil Nadu');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [taxRefNote, setTaxRefNote] = useState('');
  const [notes, setNotes] = useState('');
  const [riskLabel, setRiskLabel] = useState<RiskLevel>('Low');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return counterparties.filter((cp) => {
      if (statusFilter !== 'ALL' && cp.status !== statusFilter) return false;
      if (!q) return true;
      return (
        cp.alias.toLowerCase().includes(q) ||
        cp.legalDisplayName.toLowerCase().includes(q) ||
        cp.refId.toLowerCase().includes(q) ||
        cp.city.toLowerCase().includes(q)
      );
    });
  }, [counterparties, query, statusFilter]);

  const detailCp = counterparties.find((c) => c.id === detailId);
  const detailContracts = detailCp ? contracts.filter((c) => c.counterpartyId === detailCp.id) : [];

  function openNew() {
    setEditingId(null);
    setAlias('');
    setLegalDisplayName('');
    setCategory(settings.contractCategories[0] ?? 'IT & SaaS');
    setCity('');
    setState('Tamil Nadu');
    setContactName('');
    setContactEmail('');
    setContactPhone('');
    setTaxRefNote('');
    setNotes('');
    setRiskLabel('Low');
    setError('');
    setShowForm(true);
  }

  function openEdit(cp: Counterparty) {
    setEditingId(cp.id);
    setAlias(cp.alias);
    setLegalDisplayName(cp.legalDisplayName);
    setCategory(cp.category);
    setCity(cp.city);
    setState(cp.state);
    setContactName(cp.contactName);
    setContactEmail(cp.contactEmail);
    setContactPhone(cp.contactPhone);
    setTaxRefNote(cp.taxRefNote);
    setNotes(cp.notes);
    setRiskLabel(cp.riskLabel);
    setError('');
    setShowForm(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const result = counterpartyFormSchema.safeParse({
      alias,
      legalDisplayName,
      category,
      city,
      state,
      contactName,
      contactEmail,
      contactPhone,
      taxRefNote,
      notes,
      riskLabel,
    });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Invalid counterparty details.');
      return;
    }
    if (editingId) {
      updateCounterparty(editingId, result.data);
    } else {
      addCounterparty(result.data);
    }
    setShowForm(false);
    setEditingId(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl lg:text-3xl font-bold text-navy-900 dark:text-white">
            Counterparties
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Vendors, partners, and landlords linked to agreements.
          </p>
        </div>
        {perms.canCreate && (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 text-xs font-medium self-start"
          >
            <Plus className="h-4 w-4" />
            Add Counterparty
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by ref, alias, legal name, or city..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'Active' | 'Prospective' | 'Archived')}
          className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm"
        >
          <option value="ALL">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Prospective">Prospective</option>
          <option value="Archived">Archived</option>
        </select>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-4"
        >
          <h2 className="font-semibold text-navy-900 dark:text-white">
            {editingId ? 'Edit Counterparty' : 'Add Counterparty'}
          </h2>
          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <input placeholder="Short name (alias)" value={alias} onChange={(e) => setAlias(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
            <input placeholder="Legal display name" value={legalDisplayName} onChange={(e) => setLegalDisplayName(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 md:col-span-2" required />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              {settings.contractCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
            <input placeholder="State" value={state} onChange={(e) => setState(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
            <input placeholder="Contact person" value={contactName} onChange={(e) => setContactName(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
            <input type="email" placeholder="Contact email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
            <input placeholder="Contact phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" required />
            <select value={riskLabel} onChange={(e) => setRiskLabel(e.target.value as RiskLevel)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2">
              {RISK_OPTIONS.map((r) => <option key={r} value={r}>{r} Risk</option>)}
            </select>
            <input placeholder="Tax Ref (fictional demo ID)" value={taxRefNote} onChange={(e) => setTaxRefNote(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" />
            <input placeholder="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="px-4 py-2 rounded-lg text-xs border border-slate-300 dark:border-navy-700">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg text-xs bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 font-medium">
              {editingId ? 'Save Changes' : 'Save'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((cp) => {
          const linkedCount = contracts.filter((c) => c.counterpartyId === cp.id).length;
          return (
            <div
              key={cp.id}
              className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-navy-50 dark:bg-navy-800 flex items-center justify-center text-navy-700 dark:text-gold-300">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-navy-900 dark:text-white">{cp.alias}</h3>
                    <p className="text-xs text-slate-500">{cp.legalDisplayName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={cn('text-xs px-2.5 py-0.5 rounded-full border font-medium', RISK_BADGE[cp.riskLabel])}>
                    {cp.riskLabel}
                  </span>
                </div>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-4 gap-y-1">
                <span className="font-mono text-slate-400">{cp.refId}</span>
                <span>{cp.category}</span>
                <span>{cp.city}, {cp.state}</span>
                <span className={cn('font-medium', cp.status === 'Archived' ? 'text-slate-400' : 'text-emerald-600 dark:text-emerald-400')}>
                  {cp.status}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-navy-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                <div className="font-medium text-navy-800 dark:text-slate-200">{cp.contactName}</div>
                <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" /> {cp.contactEmail}</div>
                <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" /> {cp.contactPhone}</div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-navy-800 flex items-center justify-between text-xs">
                <span className="text-slate-500">{linkedCount} linked contract(s)</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDetailId(cp.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800"
                  >
                    <Eye className="h-3.5 w-3.5" /> Details
                  </button>
                  {perms.canEdit && (
                    <button
                      type="button"
                      onClick={() => openEdit(cp)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                  )}
                  {perms.canArchive && (
                    <button
                      type="button"
                      onClick={() => toggleArchiveCounterparty(cp.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800"
                    >
                      <Archive className="h-3.5 w-3.5" /> {cp.status === 'Archived' ? 'Restore' : 'Archive'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Counterparty Detail Modal */}
      {detailCp && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setDetailId(null)}>
          <div
            className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-700 max-w-lg w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono text-xs text-slate-500">{detailCp.refId}</div>
                <h2 className="font-serif text-xl font-bold text-navy-900 dark:text-white">{detailCp.alias}</h2>
                <p className="text-xs text-slate-500">{detailCp.legalDisplayName}</p>
              </div>
              <button type="button" onClick={() => setDetailId(null)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-navy-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-navy-950 p-3 rounded-lg border border-slate-100 dark:border-navy-800">
              <div><span className="text-slate-400">Category:</span> {detailCp.category}</div>
              <div><span className="text-slate-400">Status:</span> {detailCp.status}</div>
              <div><span className="text-slate-400">Location:</span> {detailCp.city}, {detailCp.state}</div>
              <div><span className="text-slate-400">Demo Tax Ref:</span> {detailCp.taxRefNote}</div>
              <div className="col-span-2"><span className="text-slate-400">Notes:</span> {detailCp.notes || '—'}</div>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Linked Contracts ({detailContracts.length})
              </h3>
              {detailContracts.length === 0 ? (
                <p className="text-xs text-slate-500">No contracts linked yet.</p>
              ) : (
                detailContracts.map((c) => (
                  <Link
                    key={c.id}
                    to={`/contracts/${c.id}`}
                    onClick={() => setDetailId(null)}
                    className="flex items-center justify-between gap-2 p-3 rounded-lg border border-slate-200 dark:border-navy-700 hover:border-gold-400 text-xs"
                  >
                    <div>
                      <div className="font-medium text-navy-900 dark:text-white">{c.title}</div>
                      <div className="font-mono text-slate-400">{c.refId} • {formatCurrency(c.value, c.currency)}</div>
                    </div>
                    <span className={cn('px-2 py-0.5 rounded-full border shrink-0', CONTRACT_STATUS_BADGE[c.status])}>
                      {c.status}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
