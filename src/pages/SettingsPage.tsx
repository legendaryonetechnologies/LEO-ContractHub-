import { useEffect, useState } from 'react';
import { Download, RotateCcw, Save, ShieldCheck, Upload } from 'lucide-react';
import { useAppStore, validateBackupJSON, type BackupPreview } from '@/store/useAppStore';
import { ROLE_DEFINITIONS, getPermissions } from '@/config/roles';
import { CURRENCY_OPTIONS } from '@/config/constants';
import { exportStateBackupJSON } from '@/lib/exports';
import { settingsProfileSchema } from '@/lib/validation';
import { cn, formatDateTime } from '@/lib/utils';
import type { CurrencyCode, PersistedState } from '@/types/domain';

type TabKey = 'profile' | 'dictionaries' | 'rules' | 'roles' | 'audit';

export function SettingsPage() {
  const state = useAppStore();
  const { settings, activeRole, auditLogs, staff, updateSettings, importBackupJSON, resetDemoData } = state;
  const roleDef = ROLE_DEFINITIONS[activeRole];
  const perms = getPermissions(activeRole);

  const [tab, setTab] = useState<TabKey>('profile');

  // Profile fields
  const [companyName, setCompanyName] = useState(settings.companyName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [city, setCity] = useState(settings.city);
  const [stateName, setStateName] = useState(settings.state);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(settings.defaultCurrency);
  const [dateFormat, setDateFormat] = useState(settings.dateFormat);
  const [defaultNoticeDays, setDefaultNoticeDays] = useState(String(settings.defaultNoticeDays));
  const [escalationThresholdDays, setEscalationThresholdDays] = useState(String(settings.escalationThresholdDays));

  // Dictionaries
  const [branchesText, setBranchesText] = useState(settings.branches.join('\n'));
  const [departmentsText, setDepartmentsText] = useState(settings.departments.join('\n'));
  const [contractCatsText, setContractCatsText] = useState(settings.contractCategories.join('\n'));
  const [obligationCatsText, setObligationCatsText] = useState(settings.obligationCategories.join('\n'));

  // Rules & print
  const [contractPrefix, setContractPrefix] = useState(settings.numberingPrefixes.contract);
  const [financeAbove, setFinanceAbove] = useState(String(settings.approvalRules.requireFinanceAboveAmount));
  const [allowParallel, setAllowParallel] = useState(settings.approvalRules.allowParallelReview);
  const [renewalAlertDays, setRenewalAlertDays] = useState(String(settings.notifications.renewalNoticeAlertDays));
  const [showPoweredBy, setShowPoweredBy] = useState(settings.printSettings.showPoweredBy);
  const [footerNote, setFooterNote] = useState(settings.printSettings.footerNote);

  // Backup preview state
  const [pendingRaw, setPendingRaw] = useState<string | null>(null);
  const [pendingPreview, setPendingPreview] = useState<BackupPreview | null>(null);

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Keep form fields synced after JSON Restore or Reset Demo Data
  useEffect(() => {
    setCompanyName(settings.companyName);
    setTagline(settings.tagline);
    setCity(settings.city);
    setStateName(settings.state);
    setPhone(settings.phone);
    setEmail(settings.email);
    setDefaultCurrency(settings.defaultCurrency);
    setDateFormat(settings.dateFormat);
    setDefaultNoticeDays(String(settings.defaultNoticeDays));
    setEscalationThresholdDays(String(settings.escalationThresholdDays));
    setBranchesText(settings.branches.join('\n'));
    setDepartmentsText(settings.departments.join('\n'));
    setContractCatsText(settings.contractCategories.join('\n'));
    setObligationCatsText(settings.obligationCategories.join('\n'));
    setContractPrefix(settings.numberingPrefixes.contract);
    setFinanceAbove(String(settings.approvalRules.requireFinanceAboveAmount));
    setAllowParallel(settings.approvalRules.allowParallelReview);
    setRenewalAlertDays(String(settings.notifications.renewalNoticeAlertDays));
    setShowPoweredBy(settings.printSettings.showPoweredBy);
    setFooterNote(settings.printSettings.footerNote);
  }, [settings]);

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');
    const result = settingsProfileSchema.safeParse({
      companyName,
      tagline,
      city,
      state: stateName,
      phone,
      email,
      defaultCurrency,
      defaultNoticeDays,
      escalationThresholdDays,
    });
    if (!result.success) {
      setErr(result.error.issues[0]?.message ?? 'Invalid settings values.');
      return;
    }
    updateSettings({ ...result.data, dateFormat });
    setMsg('Organization settings saved to local browser storage.');
  }

  function handleSaveDictionaries(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');
    const split = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);
    const branches = split(branchesText);
    const departments = split(departmentsText);
    const contractCategories = split(contractCatsText);
    const obligationCategories = split(obligationCatsText);
    if (!branches.length || !departments.length || !contractCategories.length || !obligationCategories.length) {
      setErr('Each dictionary list must contain at least one entry.');
      return;
    }
    updateSettings({ branches, departments, contractCategories, obligationCategories });
    setMsg('Dictionaries and branches saved.');
  }

  function handleSaveRules(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');
    updateSettings({
      numberingPrefixes: {
        ...settings.numberingPrefixes,
        contract: contractPrefix.trim().toUpperCase() || 'CNT',
      },
      approvalRules: {
        ...settings.approvalRules,
        requireFinanceAboveAmount: Math.max(0, Number(financeAbove) || 0),
        allowParallelReview: allowParallel,
      },
      notifications: {
        ...settings.notifications,
        renewalNoticeAlertDays: Math.max(1, Number(renewalAlertDays) || 60),
      },
      printSettings: {
        ...settings.printSettings,
        showPoweredBy,
        footerNote: footerNote.trim(),
      },
    });
    setMsg('Workflow rules, prefixes, and print settings saved.');
  }

  function handleExportBackup() {
    const snapshot: PersistedState = {
      schemaVersion: state.schemaVersion,
      lastUpdated: state.lastUpdated,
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
    exportStateBackupJSON(snapshot);
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    setMsg('');
    setErr('');
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result ?? '');
      const preview = validateBackupJSON(raw);
      if (!preview.ok) {
        setPendingRaw(null);
        setPendingPreview(null);
        setErr(preview.error ?? 'Invalid backup JSON.');
        return;
      }
      setPendingRaw(raw);
      setPendingPreview(preview);
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function confirmRestoreBackup() {
    if (!pendingRaw) return;
    const res = importBackupJSON(pendingRaw);
    setPendingRaw(null);
    setPendingPreview(null);
    if (res.ok) setMsg('Backup JSON validated and restored.');
    else setErr(res.error ?? 'Failed to restore backup.');
  }

  function handleReset() {
    if (window.confirm('Reset all demo data back to the initial seeded portfolio? Local edits will be cleared.')) {
      resetDemoData();
      setMsg('Workspace reset to initial seed data.');
    }
  }

  const tabs: { id: TabKey; label: string }[] = [
    { id: 'profile', label: 'Profile & Defaults' },
    { id: 'dictionaries', label: 'Branches & Dictionaries' },
    { id: 'rules', label: 'Rules & Print' },
    { id: 'roles', label: 'Roles & Staff' },
    { id: 'audit', label: `Audit Log (${auditLogs.length})` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl lg:text-3xl font-bold text-navy-900 dark:text-white">
            Settings & Audit Log
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Workspace configuration, validated JSON backup/restore preview, and activity trace.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-medium"
          >
            <Download className="h-4 w-4" />
            Backup JSON
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-xs font-medium cursor-pointer">
            <Upload className="h-4 w-4" />
            Restore JSON
            <input type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          </label>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Demo
          </button>
        </div>
      </div>

      {!perms.canManageSettings && (
        <div className="text-xs text-amber-800 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-3 py-2 rounded-lg flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          Active role ({roleDef.label}) has read-only access to workspace settings. Switch to Business Owner to edit.
        </div>
      )}

      {msg && <div className="text-xs text-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-3 py-2 rounded-lg">{msg}</div>}
      {err && <div className="text-xs text-rose-800 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800 px-3 py-2 rounded-lg">{err}</div>}

      {/* Restore Preview Modal */}
      {pendingPreview?.summary && (
        <div className="bg-amber-50 dark:bg-navy-900 rounded-xl border-2 border-gold-400 p-5 space-y-3">
          <div className="font-semibold text-sm text-navy-900 dark:text-white">
            Confirm Backup Restore (Validated)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
            <div className="bg-white dark:bg-navy-950 p-2 rounded border border-slate-200 dark:border-navy-800">Contracts: <b>{pendingPreview.summary.contracts}</b></div>
            <div className="bg-white dark:bg-navy-950 p-2 rounded border border-slate-200 dark:border-navy-800">Counterparties: <b>{pendingPreview.summary.counterparties}</b></div>
            <div className="bg-white dark:bg-navy-950 p-2 rounded border border-slate-200 dark:border-navy-800">Documents: <b>{pendingPreview.summary.documents}</b></div>
            <div className="bg-white dark:bg-navy-950 p-2 rounded border border-slate-200 dark:border-navy-800">Reviews: <b>{pendingPreview.summary.reviews}</b></div>
            <div className="bg-white dark:bg-navy-950 p-2 rounded border border-slate-200 dark:border-navy-800">Obligations: <b>{pendingPreview.summary.obligations}</b></div>
            <div className="bg-white dark:bg-navy-950 p-2 rounded border border-slate-200 dark:border-navy-800">Renewals: <b>{pendingPreview.summary.renewals}</b></div>
          </div>
          {pendingPreview.warnings && pendingPreview.warnings.length > 0 && (
            <div className="text-xs text-amber-800 dark:text-amber-300">
              Warnings: {pendingPreview.warnings.join(' ')}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setPendingRaw(null); setPendingPreview(null); }} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-navy-700 text-xs">
              Cancel
            </button>
            <button type="button" onClick={confirmRestoreBackup} className="px-3 py-1.5 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 text-xs font-medium">
              Confirm & Restore
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-navy-800">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'px-3.5 py-2 text-xs font-medium border-b-2 -mb-px transition-colors',
              tab === t.id
                ? 'border-gold-500 text-navy-900 dark:text-gold-300'
                : 'border-transparent text-slate-500 hover:text-navy-900 dark:hover:text-white'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-4">
          <h2 className="font-semibold text-navy-900 dark:text-white">Organization Profile & Defaults</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Company Name</label>
              <input disabled={!perms.canManageSettings} value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Tagline</label>
              <input disabled={!perms.canManageSettings} value={tagline} onChange={(e) => setTagline(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">City</label>
              <input disabled={!perms.canManageSettings} value={city} onChange={(e) => setCity(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">State</label>
              <input disabled={!perms.canManageSettings} value={stateName} onChange={(e) => setStateName(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Email</label>
              <input disabled={!perms.canManageSettings} type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Phone</label>
              <input disabled={!perms.canManageSettings} value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Default Currency</label>
                <select disabled={!perms.canManageSettings} value={defaultCurrency} onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60">
                  {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Date Format</label>
                <select disabled={!perms.canManageSettings} value={dateFormat} onChange={(e) => setDateFormat(e.target.value as typeof dateFormat)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60">
                  <option value="DD MMM YYYY">DD MMM YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Notice (days)</label>
                <input disabled={!perms.canManageSettings} type="number" value={defaultNoticeDays} onChange={(e) => setDefaultNoticeDays(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Escalation (days)</label>
                <input disabled={!perms.canManageSettings} type="number" value={escalationThresholdDays} onChange={(e) => setEscalationThresholdDays(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60" />
              </div>
            </div>
          </div>
          {perms.canManageSettings && (
            <div className="flex justify-end">
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 text-xs font-medium">
                <Save className="h-4 w-4" /> Save Settings
              </button>
            </div>
          )}
        </form>
      )}

      {tab === 'dictionaries' && (
        <form onSubmit={handleSaveDictionaries} className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-4">
          <h2 className="font-semibold text-navy-900 dark:text-white">Branches, Departments & Categories (one per line)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Branches / Sites</label>
              <textarea disabled={!perms.canManageSettings} rows={4} value={branchesText} onChange={(e) => setBranchesText(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 font-mono text-xs disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Departments</label>
              <textarea disabled={!perms.canManageSettings} rows={4} value={departmentsText} onChange={(e) => setDepartmentsText(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 font-mono text-xs disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Contract Categories</label>
              <textarea disabled={!perms.canManageSettings} rows={4} value={contractCatsText} onChange={(e) => setContractCatsText(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 font-mono text-xs disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Obligation Categories</label>
              <textarea disabled={!perms.canManageSettings} rows={4} value={obligationCatsText} onChange={(e) => setObligationCatsText(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 font-mono text-xs disabled:opacity-60" />
            </div>
          </div>
          {perms.canManageSettings && (
            <div className="flex justify-end">
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 text-xs font-medium">
                <Save className="h-4 w-4" /> Save Dictionaries
              </button>
            </div>
          )}
        </form>
      )}

      {tab === 'rules' && (
        <form onSubmit={handleSaveRules} className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-4">
          <h2 className="font-semibold text-navy-900 dark:text-white">Numbering, Approval Rules & Print Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Contract Number Prefix</label>
              <input disabled={!perms.canManageSettings} value={contractPrefix} onChange={(e) => setContractPrefix(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 font-mono disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Require Finance Sign-off Above (INR)</label>
              <input disabled={!perms.canManageSettings} type="number" value={financeAbove} onChange={(e) => setFinanceAbove(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Renewal Notice Alert Window (days)</label>
              <input disabled={!perms.canManageSettings} type="number" value={renewalAlertDays} onChange={(e) => setRenewalAlertDays(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">PDF / Print Footer Note</label>
              <input disabled={!perms.canManageSettings} value={footerNote} onChange={(e) => setFooterNote(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2 disabled:opacity-60" />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input disabled={!perms.canManageSettings} type="checkbox" checked={allowParallel} onChange={(e) => setAllowParallel(e.target.checked)} />
              Allow parallel review stages
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input disabled={!perms.canManageSettings} type="checkbox" checked={showPoweredBy} onChange={(e) => setShowPoweredBy(e.target.checked)} />
              Include "Powered by Legendary One" on exports & printouts
            </label>
          </div>
          {perms.canManageSettings && (
            <div className="flex justify-end">
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 text-xs font-medium">
                <Save className="h-4 w-4" /> Save Rules
              </button>
            </div>
          )}
        </form>
      )}

      {tab === 'roles' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-3">
            <h2 className="font-semibold text-navy-900 dark:text-white">Simulated Role Permission Matrix</h2>
            <p className="text-[11px] text-slate-400 italic">Frontend-only demonstration controls — not production authentication.</p>
            <div className="space-y-3">
              {Object.values(ROLE_DEFINITIONS).map((r) => (
                <div key={r.id} className={cn('p-3 rounded-lg border text-xs', r.id === activeRole ? 'border-gold-400 bg-gold-50/40 dark:bg-navy-800' : 'border-slate-200 dark:border-navy-800')}>
                  <div className="font-semibold text-navy-900 dark:text-white flex items-center justify-between">
                    <span>{r.label}</span>
                    {r.id === activeRole && <span className="text-[10px] px-2 py-0.5 rounded bg-gold-500/20 text-gold-700 dark:text-gold-300">Active</span>}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {Object.entries(r.permissions).map(([k, v]) => (
                      <span key={k} className={v ? 'text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-400 dark:bg-navy-950 line-through'}>
                        {k.replace(/^can/, '')}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-3">
            <h2 className="font-semibold text-navy-900 dark:text-white">Demo Staff Directory ({staff.length})</h2>
            <div className="divide-y divide-slate-100 dark:divide-navy-800 text-xs">
              {staff.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-navy-900 dark:text-white">{m.name}</div>
                    <div className="text-slate-500">{m.title} • {m.department} • {m.branch}</div>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-navy-50 dark:bg-navy-800 text-navy-700 dark:text-gold-300 shrink-0">
                    {ROLE_DEFINITIONS[m.role].shortLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 dark:border-navy-800 font-semibold text-navy-900 dark:text-white">
            Immutable Local Audit Log ({auditLogs.length})
          </div>
          <div className="divide-y divide-slate-100 dark:divide-navy-800">
            {auditLogs.map((log) => (
              <div key={log.id} className="px-5 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <span className="font-semibold text-navy-900 dark:text-white">{log.action}</span>{' '}
                  <span className="font-mono text-slate-400">({log.entityRef})</span> —{' '}
                  <span className="text-slate-600 dark:text-slate-300">{log.details}</span>
                </div>
                <div className="text-slate-400 whitespace-nowrap">
                  {log.actorName} • {formatDateTime(log.timestamp)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
