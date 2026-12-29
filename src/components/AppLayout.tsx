import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Users,
  FileStack,
  CheckSquare,
  CalendarClock,
  RefreshCw,
  BarChart3,
  Settings,
  Sun,
  Moon,
  Bell,
  Menu,
  X,
  RotateCcw,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { ROLE_LIST } from '@/config/roles';
import { POWERED_BY_TEXT } from '@/config/constants';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/domain';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/contracts', label: 'Contracts', icon: FileText },
  { to: '/counterparties', label: 'Counterparties', icon: Users },
  { to: '/documents', label: 'Documents', icon: FileStack },
  { to: '/reviews', label: 'Approvals', icon: CheckSquare },
  { to: '/obligations', label: 'Obligations', icon: CalendarClock },
  { to: '/renewals', label: 'Renewals', icon: RefreshCw },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const mainRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const activeRole = useAppStore((s) => s.activeRole);
  const setActiveRole = useAppStore((s) => s.setActiveRole);
  const theme = useAppStore((s) => s.settings.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const notifications = useAppStore((s) => s.notifications);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);

  const contracts = useAppStore((s) => s.contracts);
  const counterparties = useAppStore((s) => s.counterparties);
  const documents = useAppStore((s) => s.documents);
  const obligations = useAppStore((s) => s.obligations);

  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { label: string; meta: string; to: string; type: string }[] = [];
    for (const c of contracts) {
      if (c.title.toLowerCase().includes(q) || c.refId.toLowerCase().includes(q)) {
        results.push({ label: c.title, meta: c.refId, to: `/contracts/${c.id}`, type: 'Contract' });
      }
    }
    for (const cp of counterparties) {
      if (cp.alias.toLowerCase().includes(q) || cp.legalDisplayName.toLowerCase().includes(q) || cp.refId.toLowerCase().includes(q)) {
        results.push({ label: cp.alias, meta: cp.refId, to: '/counterparties', type: 'Counterparty' });
      }
    }
    for (const d of documents) {
      if (d.filename.toLowerCase().includes(q) || d.refId.toLowerCase().includes(q)) {
        results.push({ label: `${d.filename} (${d.versionNumber})`, meta: d.refId, to: '/documents', type: 'Document' });
      }
    }
    for (const o of obligations) {
      if (o.label.toLowerCase().includes(q) || o.refId.toLowerCase().includes(q)) {
        results.push({ label: o.label, meta: o.refId, to: '/obligations', type: 'Obligation' });
      }
    }
    return results.slice(0, 8);
  }, [searchQuery, contracts, counterparties, documents, obligations]);

  function handleReset() {
    if (window.confirm('Reset all demo data back to the initial seeded portfolio? Local edits will be cleared.')) {
      resetDemoData();
    }
  }

  return (
    <div className="h-screen overflow-hidden flex bg-[#F6F7F9] dark:bg-[#060D1A] text-navy-900 dark:text-slate-100">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Fixed Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 h-full bg-navy-900 text-white flex flex-col shrink-0 transition-all duration-200 lg:translate-x-0 lg:static lg:z-auto border-r border-navy-800 no-print',
          collapsed ? 'w-[72px]' : 'w-64',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-navy-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.png"
              alt="LEO ContractHub"
              className="h-8 w-8 rounded-md object-contain bg-white/10 p-0.5 shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-serif text-base font-semibold tracking-tight text-white truncate">
                  LEO ContractHub
                </div>
                <div className="text-[10px] uppercase tracking-widest text-gold-300">
                  Enterprise CLM
                </div>
              </div>
            )}
          </div>
          <button
            className="lg:hidden text-slate-300 hover:text-white"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              title={collapsed ? label : undefined}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  collapsed && 'justify-center px-2',
                  isActive
                    ? 'bg-gold-500/20 text-gold-300 border border-gold-500/30'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white border border-transparent'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-navy-800 space-y-2.5 shrink-0">
          {!collapsed && (
            <>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Active Role (Demo)
              </div>
              <select
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as UserRole)}
                className="w-full rounded-lg bg-navy-800 border border-navy-700 text-slate-100 text-xs px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-gold-400"
              >
                {ROLE_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleReset}
                className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-navy-800 border border-navy-700 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo Data
              </button>
              <div className="text-[10px] text-slate-500 text-center pt-0.5">
                {POWERED_BY_TEXT}
              </div>
            </>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="hidden lg:flex w-full items-center justify-center gap-2 px-2 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Right Pane */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className="h-16 shrink-0 bg-white dark:bg-navy-900 border-b border-slate-200 dark:border-navy-800 px-4 lg:px-8 flex items-center justify-between gap-4 z-20 no-print">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative flex-1">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Search contracts, counterparties, docs, obligations..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
              {searchFocused && searchQuery.trim() && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 shadow-xl p-1.5 z-50 max-h-72 overflow-y-auto">
                  {searchResults.length === 0 ? (
                    <div className="text-xs text-slate-500 p-3 text-center">No matching records.</div>
                  ) : (
                    searchResults.map((res, idx) => (
                      <button
                        key={`${res.meta}-${idx}`}
                        type="button"
                        onMouseDown={() => {
                          navigate(res.to);
                          setSearchQuery('');
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-navy-900 dark:text-white truncate">{res.label}</div>
                          <div className="text-[11px] font-mono text-slate-400">{res.meta}</div>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-navy-50 dark:bg-navy-800 text-navy-700 dark:text-gold-300 shrink-0">
                          {res.type}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-navy-800">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                      Alerts ({unreadCount})
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs text-gold-600 hover:text-gold-700 dark:text-gold-400 font-medium"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500 py-3 text-center">No notifications.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(n.linkTo);
                          }}
                          className={cn(
                            'w-full text-left p-2.5 rounded-lg text-xs border transition-colors',
                            n.read
                              ? 'bg-slate-50 dark:bg-navy-950 border-slate-100 dark:border-navy-800 opacity-75'
                              : 'bg-gold-50/70 dark:bg-navy-800 border-gold-200 dark:border-navy-700'
                          )}
                        >
                          <div className="font-semibold text-navy-900 dark:text-white">{n.title}</div>
                          <div className="text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>
          </div>
        </header>

        <div ref={mainRef} className="flex-1 overflow-y-auto">
          <main className="p-4 lg:p-8 max-w-7xl w-full mx-auto">
            <Outlet />
            <footer className="mt-10 pt-4 border-t border-slate-200 dark:border-navy-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>LEO ContractHub — Frontend Demonstration (No Legal Advice or Real Integrations)</span>
              <span>{POWERED_BY_TEXT}</span>
            </footer>
          </main>
        </div>
      </div>

      {/* Toast stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm no-print">
          {toasts.map((t) => (
            <div
              key={t.id}
              onClick={() => dismissToast(t.id)}
              className={cn(
                'cursor-pointer px-4 py-2.5 rounded-lg shadow-lg text-xs font-medium border',
                t.tone === 'error'
                  ? 'bg-rose-600 text-white border-rose-700'
                  : t.tone === 'warning'
                    ? 'bg-amber-500 text-white border-amber-600'
                    : t.tone === 'info'
                      ? 'bg-navy-800 text-white border-navy-700'
                      : 'bg-emerald-600 text-white border-emerald-700'
              )}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
