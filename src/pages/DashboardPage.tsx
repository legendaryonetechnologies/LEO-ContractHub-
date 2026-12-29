import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  Clock,
  Activity,
  GitBranch,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useAppStore } from '@/store/useAppStore';
import { CONTRACT_STATUS_BADGE, OBLIGATION_STATUS_BADGE } from '@/config/constants';
import { cn, daysUntil, formatCompactCurrency, formatDate } from '@/lib/utils';

export function DashboardPage() {
  const navigate = useNavigate();
  const contracts = useAppStore((s) => s.contracts);
  const obligations = useAppStore((s) => s.obligations);
  const reviews = useAppStore((s) => s.reviews);
  const counterparties = useAppStore((s) => s.counterparties);
  const renewals = useAppStore((s) => s.renewals);
  const auditLogs = useAppStore((s) => s.auditLogs);
  const settings = useAppStore((s) => s.settings);

  const [branchFilter, setBranchFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const scopedContracts = useMemo(() => {
    return contracts.filter((c) => {
      if (branchFilter !== 'ALL' && c.branch !== branchFilter) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      return true;
    });
  }, [contracts, branchFilter, categoryFilter]);

  const stats = useMemo(() => {
    const active = scopedContracts.filter((c) => !c.isArchived);
    const totalValue = active.reduce((sum, c) => sum + c.value, 0);
    const renewalsDue = active.filter(
      (c) => c.status === 'Renewal Due' || (daysUntil(c.endDate) >= 0 && daysUntil(c.endDate) <= 60)
    ).length;
    const overdueObligations = obligations.filter((o) => !o.isArchived && o.status === 'Overdue').length;
    const pendingReviews = reviews.filter((r) => !r.isArchived && r.decision === 'Pending').length;
    const amendmentsCount = renewals.filter((r) => r.recordType === 'Amendment' && !r.isArchived).length;
    return { total: active.length, totalValue, renewalsDue, overdueObligations, pendingReviews, amendmentsCount };
  }, [scopedContracts, obligations, reviews, renewals]);

  const deptChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of scopedContracts) {
      map.set(c.department, (map.get(c.department) ?? 0) + c.value);
    }
    return Array.from(map.entries()).map(([department, value]) => ({
      department,
      valueLakhs: Number((value / 100000).toFixed(1)),
    }));
  }, [scopedContracts]);

  const cpMap = new Map(counterparties.map((c) => [c.id, c.alias]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl lg:text-3xl font-bold text-navy-900 dark:text-white">
            Executive Overview
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Portfolio health, upcoming renewals, amendments, and obligation tracking across departments.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/contracts"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-navy-800"
          >
            <Plus className="h-3.5 w-3.5 text-gold-500" /> Contracts
          </Link>
          <Link
            to="/obligations"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-navy-800"
          >
            <Plus className="h-3.5 w-3.5 text-gold-500" /> Obligations
          </Link>
          <Link
            to="/renewals"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 text-xs font-medium hover:bg-navy-800 dark:hover:bg-gold-400 transition-colors"
          >
            Renewals & Amendments
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Scope Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-1.5 text-xs"
        >
          <option value="ALL">All Branches</option>
          {settings.branches.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-1.5 text-xs"
        >
          <option value="ALL">All Categories</option>
          {settings.contractCategories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Link to="/contracts" className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-4 hover:border-gold-400 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-medium uppercase tracking-wide">Portfolio Value</span>
            <TrendingUp className="h-4 w-4 text-gold-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-navy-900 dark:text-white">
            {formatCompactCurrency(stats.totalValue, settings.defaultCurrency)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">{stats.total} active agreements</div>
        </Link>

        <Link to="/renewals" className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-4 hover:border-gold-400 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-medium uppercase tracking-wide">Renewals Due</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-navy-900 dark:text-white">
            {stats.renewalsDue}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Within next 60 days</div>
        </Link>

        <Link to="/reviews" className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-4 hover:border-gold-400 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-medium uppercase tracking-wide">Pending Approvals</span>
            <CheckCircle2 className="h-4 w-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-navy-900 dark:text-white">
            {stats.pendingReviews}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Awaiting sign-off</div>
        </Link>

        <Link to="/obligations" className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-4 hover:border-rose-400 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-medium uppercase tracking-wide">Overdue Tasks</span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {stats.overdueObligations}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Needs attention</div>
        </Link>

        <Link to="/renewals" className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-4 hover:border-gold-400 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] font-medium uppercase tracking-wide">Amendments</span>
            <GitBranch className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-navy-900 dark:text-white">
            {stats.amendmentsCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Active riders logged</div>
        </Link>
      </div>

      {/* Chart + Upcoming Obligations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-navy-900 dark:text-white">
              Contract Value by Department (₹ Lakhs)
            </h2>
            <span className="text-[11px] text-slate-400">Click bar to open Reports</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="department" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(val: number) => [`₹${val} L`, 'Value']}
                  cursor={{ fill: 'rgba(184, 147, 72, 0.1)' }}
                />
                <Bar
                  dataKey="valueLakhs"
                  fill="#B89348"
                  radius={[6, 6, 0, 0]}
                  className="cursor-pointer"
                  onClick={() => navigate('/reports')}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-navy-900 dark:text-white">Priority Obligations</h2>
            <Link to="/obligations" className="text-xs text-gold-600 dark:text-gold-400 hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {obligations.slice(0, 4).map((o) => (
              <div
                key={o.id}
                className="p-3 rounded-lg bg-slate-50 dark:bg-navy-950 border border-slate-100 dark:border-navy-800"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-medium text-navy-900 dark:text-white leading-snug">
                    {o.label}
                  </div>
                  <span
                    className={cn(
                      'text-[10px] px-2 py-0.5 rounded-full border whitespace-nowrap font-medium',
                      OBLIGATION_STATUS_BADGE[o.status]
                    )}
                  >
                    {o.status}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-1.5 flex items-center justify-between">
                  <span className="font-mono">{o.refId}</span>
                  <span>Due {formatDate(o.dueDate, settings.dateFormat)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Contracts */}
      <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-navy-800 flex items-center justify-between">
          <h2 className="font-semibold text-navy-900 dark:text-white flex items-center gap-2">
            <FileText className="h-4 w-4 text-gold-500" />
            Recent Contracts
          </h2>
          <Link to="/contracts" className="text-xs text-gold-600 dark:text-gold-400 hover:underline">
            Manage all
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-navy-950 text-xs uppercase text-slate-500">
              <tr>
                <th className="text-left px-5 py-3 font-medium">Ref</th>
                <th className="text-left px-5 py-3 font-medium">Title</th>
                <th className="text-left px-5 py-3 font-medium">Counterparty</th>
                <th className="text-left px-5 py-3 font-medium">Status</th>
                <th className="text-right px-5 py-3 font-medium">Value</th>
                <th className="text-right px-5 py-3 font-medium">End Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
              {scopedContracts.slice(0, 5).map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-navy-800/40">
                  <td className="px-5 py-3 font-mono text-xs text-slate-500">{c.refId}</td>
                  <td className="px-5 py-3 font-medium text-navy-900 dark:text-white">
                    <Link to={`/contracts/${c.id}`} className="hover:text-gold-600 dark:hover:text-gold-400 hover:underline">
                      {c.title}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                    {cpMap.get(c.counterpartyId) ?? '—'}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={cn(
                        'text-xs px-2.5 py-0.5 rounded-full border font-medium',
                        CONTRACT_STATUS_BADGE[c.status]
                      )}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums font-medium">
                    {formatCompactCurrency(c.value, c.currency)}
                  </td>
                  <td className="px-5 py-3 text-right text-slate-500 whitespace-nowrap">
                    {formatDate(c.endDate, settings.dateFormat)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-navy-900 dark:text-white flex items-center gap-2">
            <Activity className="h-4 w-4 text-gold-500" />
            Recent Activity
          </h2>
          <Link to="/settings" className="text-xs text-gold-600 dark:text-gold-400 hover:underline">
            Full audit log
          </Link>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-navy-800">
          {auditLogs.slice(0, 5).map((log) => (
            <div key={log.id} className="py-2 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span>
                <span className="font-semibold text-navy-900 dark:text-white">{log.action}</span>{' '}
                <span className="font-mono text-slate-400">({log.entityRef})</span> — {log.details}
              </span>
              <span className="text-slate-400 shrink-0">{log.actorName}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
