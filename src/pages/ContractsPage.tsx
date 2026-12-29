import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Download,
  Search,
  FileSpreadsheet,
  Pencil,
  Copy,
  Archive,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import {
  CONTRACT_STATUS_BADGE,
  RISK_BADGE,
  STATUS_OPTIONS,
  RISK_OPTIONS,
  CURRENCY_OPTIONS,
} from '@/config/constants';
import { getPermissions } from '@/config/roles';
import { contractFormSchema } from '@/lib/validation';
import { exportContractsToCSV, exportContractsToExcel, exportContractsToPDF } from '@/lib/exports';
import { cn, formatCurrency, formatDate, todayISO } from '@/lib/utils';
import type { Contract, ContractStatus, CurrencyCode, RiskLevel } from '@/types/domain';

type SortKey = 'refId' | 'title' | 'value' | 'endDate' | 'status';
const PAGE_SIZE = 8;

export function ContractsPage() {
  const contracts = useAppStore((s) => s.contracts);
  const counterparties = useAppStore((s) => s.counterparties);
  const staff = useAppStore((s) => s.staff);
  const settings = useAppStore((s) => s.settings);
  const activeRole = useAppStore((s) => s.activeRole);
  const addContract = useAppStore((s) => s.addContract);
  const updateContract = useAppStore((s) => s.updateContract);
  const duplicateContract = useAppStore((s) => s.duplicateContract);
  const updateContractStatus = useAppStore((s) => s.updateContractStatus);
  const toggleArchiveContract = useAppStore((s) => s.toggleArchiveContract);

  const perms = getPermissions(activeRole);
  const cpMap = useMemo(() => new Map(counterparties.map((c) => [c.id, c.alias])), [counterparties]);
  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s.name])), [staff]);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [ownerFilter, setOwnerFilter] = useState<string>('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('refId');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [counterpartyId, setCounterpartyId] = useState(counterparties[0]?.id ?? '');
  const [category, setCategory] = useState(settings.contractCategories[0] ?? 'IT & SaaS');
  const [department, setDepartment] = useState(settings.departments[0] ?? 'Legal & Compliance');
  const [branch, setBranch] = useState(settings.branches[0] ?? 'Chennai HQ');
  const [ownerId, setOwnerId] = useState(staff[0]?.id ?? '');
  const [value, setValue] = useState('500000');
  const [currency, setCurrency] = useState<CurrencyCode>(settings.defaultCurrency);
  const [effectiveDate, setEffectiveDate] = useState(todayISO());
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [noticePeriodDays, setNoticePeriodDays] = useState(String(settings.defaultNoticeDays));
  const [autoRenew, setAutoRenew] = useState(false);
  const [riskLabel, setRiskLabel] = useState<RiskLevel>('Medium');
  const [summary, setSummary] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = contracts.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (ownerFilter !== 'ALL' && c.ownerId !== ownerFilter) return false;
      if (!q) return true;
      const cp = (cpMap.get(c.counterpartyId) ?? '').toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.refId.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q) ||
        cp.includes(q)
      );
    });
    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'value') cmp = a.value - b.value;
      else cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [contracts, query, statusFilter, categoryFilter, ownerFilter, sortKey, sortDir, cpMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  function openNewForm() {
    setEditingId(null);
    setTitle('');
    setCounterpartyId(counterparties[0]?.id ?? '');
    setCategory(settings.contractCategories[0] ?? 'IT & SaaS');
    setDepartment(settings.departments[0] ?? 'Legal & Compliance');
    setBranch(settings.branches[0] ?? 'Chennai HQ');
    setOwnerId(staff[0]?.id ?? '');
    setValue('500000');
    setCurrency(settings.defaultCurrency);
    setEffectiveDate(todayISO());
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    setEndDate(d.toISOString().slice(0, 10));
    setNoticePeriodDays(String(settings.defaultNoticeDays));
    setAutoRenew(false);
    setRiskLabel('Medium');
    setSummary('');
    setError('');
    setShowForm(true);
  }

  function openEditForm(c: Contract) {
    setEditingId(c.id);
    setTitle(c.title);
    setCounterpartyId(c.counterpartyId);
    setCategory(c.category);
    setDepartment(c.department);
    setBranch(c.branch);
    setOwnerId(c.ownerId);
    setValue(String(c.value));
    setCurrency(c.currency);
    setEffectiveDate(c.effectiveDate);
    setEndDate(c.endDate);
    setNoticePeriodDays(String(c.noticePeriodDays));
    setAutoRenew(c.autoRenew);
    setRiskLabel(c.riskLabel);
    setSummary(c.summary);
    setError('');
    setShowForm(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const result = contractFormSchema.safeParse({
      title,
      counterpartyId,
      category,
      department,
      branch,
      ownerId,
      value,
      currency,
      effectiveDate,
      endDate,
      noticePeriodDays,
      autoRenew,
      riskLabel,
      summary,
    });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Invalid contract fields.');
      return;
    }
    if (editingId) {
      if (updateContract(editingId, result.data)) {
        setShowForm(false);
        setEditingId(null);
      }
    } else {
      addContract(result.data);
      setShowForm(false);
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleBulkArchive() {
    if (!window.confirm(`Toggle archive status for ${selectedIds.length} selected contract(s)?`)) return;
    selectedIds.forEach((id) => toggleArchiveContract(id));
    setSelectedIds([]);
  }

  function handleExportSelected() {
    const subset = selectedIds.length > 0 ? filtered.filter((c) => selectedIds.includes(c.id)) : filtered;
    exportContractsToCSV(subset, counterparties);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl lg:text-3xl font-bold text-navy-900 dark:text-white">
            Contract Register
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Track lifecycle stages, commercial values, ownership, and notice periods.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportSelected}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-navy-800"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            CSV{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
          </button>
          <button
            type="button"
            onClick={() => void exportContractsToExcel(filtered, counterparties)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-navy-800"
          >
            <FileSpreadsheet className="h-4 w-4 text-teal-600" />
            Excel
          </button>
          <button
            type="button"
            onClick={() => void exportContractsToPDF(filtered, counterparties, settings)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-navy-800"
          >
            <Download className="h-4 w-4 text-rose-600" />
            PDF
          </button>
          {perms.canCreate && (
            <button
              type="button"
              onClick={openNewForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 text-xs font-medium hover:bg-navy-800 dark:hover:bg-gold-400"
            >
              <Plus className="h-4 w-4" />
              New Contract
            </button>
          )}
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-lg bg-navy-50 dark:bg-navy-800 border border-navy-200 dark:border-navy-700 text-xs">
          <span className="font-medium text-navy-900 dark:text-white">
            {selectedIds.length} contract(s) selected
          </span>
          <div className="flex gap-2">
            {perms.canArchive && (
              <button
                type="button"
                onClick={handleBulkArchive}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-md border border-slate-300 dark:border-navy-600 bg-white dark:bg-navy-900 font-medium"
              >
                <Archive className="h-3.5 w-3.5" /> Archive / Restore
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-3 py-1 rounded-md text-slate-600 dark:text-slate-300 hover:underline"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-4"
        >
          <h2 className="font-semibold text-navy-900 dark:text-white">
            {editingId ? 'Edit Contract' : 'Create Draft Contract'}
          </h2>
          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-800 px-3 py-2 rounded-lg">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Annual Security Audit Retainer"
                className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Counterparty</label>
              <select
                value={counterpartyId}
                onChange={(e) => setCounterpartyId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
              >
                {counterparties.map((c) => (
                  <option key={c.id} value={c.id}>{c.alias}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
              >
                {settings.departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
              >
                {settings.contractCategories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Branch</label>
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
              >
                {settings.branches.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Owner</label>
              <select
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Value</label>
              <input
                type="number"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Currency / Risk</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-2 py-2"
                >
                  {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select
                  value={riskLabel}
                  onChange={(e) => setRiskLabel(e.target.value as RiskLevel)}
                  className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-2 py-2"
                >
                  {RISK_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Effective Date</label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Notice Period (Days)</label>
              <input
                type="number"
                value={noticePeriodDays}
                onChange={(e) => setNoticePeriodDays(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Summary</label>
              <textarea
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Brief scope and key commercial terms..."
                className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
                required
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={autoRenew}
                onChange={(e) => setAutoRenew(e.target.checked)}
              />
              Auto-renew enabled
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="px-4 py-2 rounded-lg text-xs border border-slate-300 dark:border-navy-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 font-medium"
            >
              {editingId ? 'Save Changes' : 'Save Draft'}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search ref, title, counterparty..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm"
        >
          <option value="ALL">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm"
        >
          <option value="ALL">All Categories</option>
          {settings.contractCategories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={ownerFilter}
          onChange={(e) => {
            setOwnerFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm"
        >
          <option value="ALL">All Owners</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-navy-950 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-3 w-9">
                <input
                  type="checkbox"
                  checked={pageItems.length > 0 && pageItems.every((c) => selectedIds.includes(c.id))}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedIds(Array.from(new Set([...selectedIds, ...pageItems.map((c) => c.id)])));
                    } else {
                      const ids = new Set(pageItems.map((c) => c.id));
                      setSelectedIds((prev) => prev.filter((id) => !ids.has(id)));
                    }
                  }}
                />
              </th>
              <th className="text-left px-3 py-3 font-medium">
                <button type="button" onClick={() => toggleSort('refId')} className="inline-flex items-center gap-1 hover:text-navy-900 dark:hover:text-white">
                  Ref <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="text-left px-3 py-3 font-medium">
                <button type="button" onClick={() => toggleSort('title')} className="inline-flex items-center gap-1 hover:text-navy-900 dark:hover:text-white">
                  Title / Owner <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="text-left px-3 py-3 font-medium">Counterparty</th>
              <th className="text-left px-3 py-3 font-medium">Risk</th>
              <th className="text-left px-3 py-3 font-medium">
                <button type="button" onClick={() => toggleSort('status')} className="inline-flex items-center gap-1 hover:text-navy-900 dark:hover:text-white">
                  Status <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="text-right px-3 py-3 font-medium">
                <button type="button" onClick={() => toggleSort('value')} className="inline-flex items-center gap-1 hover:text-navy-900 dark:hover:text-white">
                  Value <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="text-right px-3 py-3 font-medium">
                <button type="button" onClick={() => toggleSort('endDate')} className="inline-flex items-center gap-1 hover:text-navy-900 dark:hover:text-white">
                  End Date <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="text-right px-3 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-xs text-slate-500">
                  No contracts match the current filters.
                </td>
              </tr>
            ) : (
              pageItems.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-navy-800/40">
                  <td className="px-3 py-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(c.id)}
                      onChange={() => toggleSelect(c.id)}
                    />
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">{c.refId}</td>
                  <td className="px-3 py-3">
                    <Link to={`/contracts/${c.id}`} className="font-medium text-navy-900 dark:text-white hover:text-gold-600 dark:hover:text-gold-400 hover:underline">
                      {c.title}
                    </Link>
                    <div className="text-xs text-slate-500">
                      {c.department} • {staffMap.get(c.ownerId) ?? '—'}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                    {cpMap.get(c.counterpartyId) ?? '—'}
                  </td>
                  <td className="px-3 py-3">
                    <span className={cn('text-xs px-2 py-0.5 rounded-full border font-medium', RISK_BADGE[c.riskLabel])}>
                      {c.riskLabel}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    {perms.canEdit && !c.isArchived ? (
                      <select
                        value={c.status}
                        onChange={(e) => updateContractStatus(c.id, e.target.value as ContractStatus)}
                        className={cn('text-xs px-2 py-1 rounded-full border font-medium cursor-pointer', CONTRACT_STATUS_BADGE[c.status])}
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s} className="bg-white text-slate-900">{s}</option>
                        ))}
                      </select>
                    ) : (
                      <span className={cn('text-xs px-2.5 py-0.5 rounded-full border font-medium', CONTRACT_STATUS_BADGE[c.status])}>
                        {c.status}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums font-medium whitespace-nowrap">
                    {formatCurrency(c.value, c.currency)}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-500 whitespace-nowrap">
                    {formatDate(c.endDate, settings.dateFormat)}
                  </td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      {perms.canEdit && !c.isArchived && (
                        <button
                          type="button"
                          onClick={() => openEditForm(c)}
                          title="Edit contract"
                          className="p-1.5 rounded-md text-slate-500 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {perms.canCreate && (
                        <button
                          type="button"
                          onClick={() => duplicateContract(c.id)}
                          title="Duplicate as draft"
                          className="p-1.5 rounded-md text-slate-500 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing {filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
          {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-navy-700 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <span>
            Page {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-navy-700 disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
