import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, Download, FileSpreadsheet, Printer, Search } from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { useAppStore } from '@/store/useAppStore';
import { POWERED_BY_TEXT, RISK_OPTIONS, STATUS_OPTIONS } from '@/config/constants';
import { exportContractsToCSV, exportContractsToExcel, exportContractsToPDF } from '@/lib/exports';
import { formatCompactCurrency, formatCurrency, formatDate } from '@/lib/utils';

const PIE_COLORS = ['#0B1628', '#B89348', '#223A63', '#10b981', '#f59e0b', '#ef4444'];
type SortKey = 'refId' | 'title' | 'department' | 'value' | 'noticeDate';

export function ReportsPage() {
  const contracts = useAppStore((s) => s.contracts);
  const counterparties = useAppStore((s) => s.counterparties);
  const obligations = useAppStore((s) => s.obligations);
  const settings = useAppStore((s) => s.settings);

  const [query, setQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('value');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const cpMap = useMemo(() => new Map(counterparties.map((c) => [c.id, c.alias])), [counterparties]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = contracts.filter((c) => {
      if (deptFilter !== 'ALL' && c.department !== deptFilter) return false;
      if (riskFilter !== 'ALL' && c.riskLabel !== riskFilter) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (dateFrom && c.endDate < dateFrom) return false;
      if (dateTo && c.endDate > dateTo) return false;
      if (!q) return true;
      const cp = (cpMap.get(c.counterpartyId) ?? '').toLowerCase();
      return c.title.toLowerCase().includes(q) || c.refId.toLowerCase().includes(q) || cp.includes(q);
    });
    return [...list].sort((a, b) => {
      const cmp = sortKey === 'value' ? a.value - b.value : String(a[sortKey]).localeCompare(String(b[sortKey]));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [contracts, query, deptFilter, riskFilter, statusFilter, dateFrom, dateTo, sortKey, sortDir, cpMap]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  const totalValue = useMemo(() => filtered.reduce((s, c) => s + c.value, 0), [filtered]);
  const openTasks = useMemo(() => {
    const ids = new Set(filtered.map((c) => c.id));
    return obligations.filter((o) => !o.isArchived && ids.has(o.contractId) && o.status !== 'Completed' && o.status !== 'Waived').length;
  }, [filtered, obligations]);

  const statusBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of filtered) map.set(c.status, (map.get(c.status) ?? 0) + 1);
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  const deptValues = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of filtered) map.set(c.department, (map.get(c.department) ?? 0) + c.value);
    return Array.from(map.entries()).map(([department, value]) => ({
      department,
      valueLakhs: Number((value / 100000).toFixed(1)),
    }));
  }, [filtered]);

  return (
    <div className="space-y-6">
      {/* Print-only header honoring BusinessSettings */}
      <div className="print-only border-b border-slate-300 pb-3 mb-4">
        <div className="font-serif text-xl font-bold">{settings.companyName} — LEO ContractHub Report</div>
        <div className="text-xs text-slate-600">
          {settings.address}, {settings.city}, {settings.state} • {settings.phone} • {settings.email}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="font-serif text-2xl lg:text-3xl font-bold text-navy-900 dark:text-white">
            Reports & Administration
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Portfolio summaries, risk labels, upcoming dates, and local exports (no e-signature).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportContractsToCSV(filtered, counterparties)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-medium"
          >
            <FileSpreadsheet className="h-4 w-4 text-slate-600" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => void exportContractsToExcel(filtered, counterparties)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-medium"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Excel
          </button>
          <button
            type="button"
            onClick={() => void exportContractsToPDF(filtered, counterparties, settings)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-medium"
          >
            <Download className="h-4 w-4 text-rose-600" />
            PDF
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 text-xs font-medium"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 no-print">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search contract or counterparty..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-sm"
          />
        </div>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm">
          <option value="ALL">All Departments</option>
          {settings.departments.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm">
          <option value="ALL">All Risks</option>
          {RISK_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm">
          <option value="ALL">All Statuses</option>
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="grid grid-cols-2 gap-1.5">
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} title="End date from" className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-2 py-2 text-xs" />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} title="End date to" className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-2 py-2 text-xs" />
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 print-shadow-none">
          <div className="text-xs uppercase text-slate-500">Matched Contracts</div>
          <div className="text-2xl font-bold mt-1 tabular-nums">{filtered.length}</div>
        </div>
        <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 print-shadow-none">
          <div className="text-xs uppercase text-slate-500">Recorded Value ({settings.defaultCurrency})</div>
          <div className="text-2xl font-bold mt-1 tabular-nums">{formatCompactCurrency(totalValue, settings.defaultCurrency)}</div>
        </div>
        <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 print-shadow-none">
          <div className="text-xs uppercase text-slate-500">Outstanding Obligations</div>
          <div className="text-2xl font-bold mt-1 tabular-nums">{openTasks}</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 print-shadow-none">
          <h2 className="font-semibold mb-4">Status Breakdown</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                  {statusBreakdown.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 print-shadow-none">
          <h2 className="font-semibold mb-4">Value by Department (₹ Lakhs)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptValues}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="department" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: number) => [`₹${val} L`, 'Value']} cursor={{ fill: 'rgba(184, 147, 72, 0.1)' }} />
                <Bar dataKey="valueLakhs" fill="#B89348" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Underlying table */}
      <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 overflow-x-auto print-shadow-none">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-navy-950 text-xs uppercase text-slate-500">
            <tr>
              <th className="text-left px-4 py-3 font-medium">
                <button type="button" onClick={() => toggleSort('refId')} className="inline-flex items-center gap-1">Ref <ArrowUpDown className="h-3 w-3" /></button>
              </th>
              <th className="text-left px-4 py-3 font-medium">
                <button type="button" onClick={() => toggleSort('title')} className="inline-flex items-center gap-1">Contract <ArrowUpDown className="h-3 w-3" /></button>
              </th>
              <th className="text-left px-4 py-3 font-medium">
                <button type="button" onClick={() => toggleSort('department')} className="inline-flex items-center gap-1">Department <ArrowUpDown className="h-3 w-3" /></button>
              </th>
              <th className="text-left px-4 py-3 font-medium">Risk</th>
              <th className="text-left px-4 py-3 font-medium">Status</th>
              <th className="text-right px-4 py-3 font-medium">
                <button type="button" onClick={() => toggleSort('value')} className="inline-flex items-center gap-1">Value <ArrowUpDown className="h-3 w-3" /></button>
              </th>
              <th className="text-right px-4 py-3 font-medium">
                <button type="button" onClick={() => toggleSort('noticeDate')} className="inline-flex items-center gap-1">Notice Date <ArrowUpDown className="h-3 w-3" /></button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
            {filtered.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-navy-800/40">
                <td className="px-4 py-3 font-mono text-xs text-slate-500">{c.refId}</td>
                <td className="px-4 py-3">
                  <Link to={`/contracts/${c.id}`} className="font-medium text-navy-900 dark:text-white hover:text-gold-600 dark:hover:text-gold-400 hover:underline">
                    {c.title}
                  </Link>
                  <div className="text-xs text-slate-500">{cpMap.get(c.counterpartyId) ?? '—'}</div>
                </td>
                <td className="px-4 py-3 text-xs">{c.department}</td>
                <td className="px-4 py-3 text-xs">{c.riskLabel}</td>
                <td className="px-4 py-3 text-xs">{c.status}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(c.value, c.currency)}</td>
                <td className="px-4 py-3 text-right text-xs text-slate-500">{formatDate(c.noticeDate, settings.dateFormat)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Print-only footer */}
      <div className="print-only text-[11px] text-slate-500 pt-3 border-t border-slate-300 flex justify-between">
        <span>{settings.printSettings.footerNote}</span>
        {settings.printSettings.showPoweredBy && <span>{POWERED_BY_TEXT}</span>}
      </div>
    </div>
  );
}
