import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, FileStack, GitCompare, Plus, Search, Upload } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { DOCUMENT_TYPE_OPTIONS } from '@/config/constants';
import { getPermissions } from '@/config/roles';
import { documentFormSchema } from '@/lib/validation';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import type { DocumentType } from '@/types/domain';

export function DocumentsPage() {
  const documents = useAppStore((s) => s.documents);
  const contracts = useAppStore((s) => s.contracts);
  const staff = useAppStore((s) => s.staff);
  const settings = useAppStore((s) => s.settings);
  const activeRole = useAppStore((s) => s.activeRole);
  const activeStaffId = useAppStore((s) => s.activeStaffId);
  const addDocumentVersion = useAppStore((s) => s.addDocumentVersion);
  const toggleArchiveDocument = useAppStore((s) => s.toggleArchiveDocument);

  const perms = getPermissions(activeRole);
  const contractMap = useMemo(() => new Map(contracts.map((c) => [c.id, c])), [contracts]);
  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s.name])), [staff]);

  const [query, setQuery] = useState('');
  const [contractFilter, setContractFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [compareA, setCompareA] = useState(documents[0]?.id ?? '');
  const [compareB, setCompareB] = useState(documents[1]?.id ?? '');

  const [contractId, setContractId] = useState(contracts[0]?.id ?? '');
  const [versionNumber, setVersionNumber] = useState('v1.2');
  const [filename, setFilename] = useState('');
  const [sizeKB, setSizeKB] = useState(520);
  const [documentType, setDocumentType] = useState<DocumentType>('Addendum');
  const [changeSummary, setChangeSummary] = useState('');
  const [previewNote, setPreviewNote] = useState('');
  const [markCurrent, setMarkCurrent] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((d) => {
      if (contractFilter !== 'ALL' && d.contractId !== contractFilter) return false;
      if (typeFilter !== 'ALL' && d.documentType !== typeFilter) return false;
      if (!q) return true;
      return (
        d.filename.toLowerCase().includes(q) ||
        d.refId.toLowerCase().includes(q) ||
        d.changeSummary.toLowerCase().includes(q) ||
        d.versionNumber.toLowerCase().includes(q)
      );
    });
  }, [documents, query, contractFilter, typeFilter]);

  const docA = documents.find((d) => d.id === compareA);
  const docB = documents.find((d) => d.id === compareB);

  function handleLocalFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFilename(file.name);
    setSizeKB(Math.max(1, Math.round(file.size / 1024)));
    setPreviewNote(`Local file metadata read (${file.type || 'unknown type'}). File bytes are not uploaded.`);
    e.target.value = '';
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const result = documentFormSchema.safeParse({
      contractId,
      versionNumber,
      filename,
      documentType,
      authorId: activeStaffId,
      changeSummary,
      previewNote,
      sizeKB,
      markCurrent,
    });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Invalid document fields.');
      return;
    }
    addDocumentVersion(result.data);
    setFilename('');
    setChangeSummary('');
    setPreviewNote('');
    setSizeKB(520);
    setShowForm(false);
  }

  const diffValue = docA && docB && docA.metadataSnapshot.value !== docB.metadataSnapshot.value;
  const diffEndDate = docA && docB && docA.metadataSnapshot.endDate !== docB.metadataSnapshot.endDate;
  const diffStatus = docA && docB && docA.status !== docB.status;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl lg:text-3xl font-bold text-navy-900 dark:text-white">
            Document Versions
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Maintain version history and compare metadata snapshots (local references only).
          </p>
        </div>
        {perms.canCreate && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 text-xs font-medium self-start"
          >
            <Plus className="h-4 w-4" />
            Log New Version
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-navy-900 dark:text-white">Add Document Version Metadata</h2>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-navy-700 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-navy-800">
              <Upload className="h-3.5 w-3.5 text-gold-600" />
              Read Local File Info
              <input type="file" onChange={handleLocalFilePick} className="hidden" />
            </label>
          </div>
          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <select
              value={contractId}
              onChange={(e) => setContractId(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
            >
              {contracts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.refId} — {c.title}
                </option>
              ))}
            </select>
            <input
              placeholder="Version (e.g. v2.1)"
              value={versionNumber}
              onChange={(e) => setVersionNumber(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
              required
            />
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value as DocumentType)}
              className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
            >
              {DOCUMENT_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              placeholder="Filename (e.g. Agreement_v2.1.pdf)"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              className="md:col-span-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
              required
            />
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 px-2">
              <input
                type="checkbox"
                checked={markCurrent}
                onChange={(e) => setMarkCurrent(e.target.checked)}
              />
              Mark as current version
            </label>
            <input
              placeholder="Change summary"
              value={changeSummary}
              onChange={(e) => setChangeSummary(e.target.value)}
              className="md:col-span-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
              required
            />
            <input
              placeholder="Preview note (optional)"
              value={previewNote}
              onChange={(e) => setPreviewNote(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg text-xs border border-slate-300 dark:border-navy-700">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg text-xs bg-navy-900 dark:bg-gold-500 text-white dark:text-navy-950 font-medium">
              Save Version
            </button>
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
            placeholder="Search filename, ref, summary..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-sm"
          />
        </div>
        <select
          value={contractFilter}
          onChange={(e) => setContractFilter(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm"
        >
          <option value="ALL">All Contracts</option>
          {contracts.map((c) => (
            <option key={c.id} value={c.id}>{c.refId} — {c.title}</option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 px-3 py-2 text-sm"
        >
          <option value="ALL">All Document Types</option>
          {DOCUMENT_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-navy-950 text-xs uppercase text-slate-500">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Ref</th>
              <th className="text-left px-4 py-3 font-medium">Document / Contract</th>
              <th className="text-left px-4 py-3 font-medium">Version</th>
              <th className="text-left px-4 py-3 font-medium">Type</th>
              <th className="text-left px-4 py-3 font-medium">Author</th>
              <th className="text-left px-4 py-3 font-medium">Uploaded</th>
              <th className="text-left px-4 py-3 font-medium">Status</th>
              {perms.canArchive && <th className="text-right px-4 py-3 font-medium">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
            {filtered.map((d) => {
              const c = contractMap.get(d.contractId);
              return (
                <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-navy-800/40">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">{d.refId}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-navy-900 dark:text-white flex items-center gap-2">
                      <FileStack className="h-3.5 w-3.5 text-gold-500 shrink-0" />
                      {d.filename}
                      <span className="text-[10px] font-normal text-slate-400">({d.sizeKB} KB)</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {c ? (
                        <Link to={`/contracts/${c.id}`} className="text-gold-700 dark:text-gold-400 hover:underline font-mono">
                          {c.refId}
                        </Link>
                      ) : (
                        d.contractId
                      )}{' '}
                      — {d.changeSummary}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                    {d.versionNumber}{' '}
                    {d.isCurrent && (
                      <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-sans">
                        Current
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">{d.documentType}</td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">{staffMap.get(d.authorId) ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{formatDate(d.uploadedDate, settings.dateFormat)}</td>
                  <td className="px-4 py-3">
                    <span className={cn('text-xs px-2 py-0.5 rounded-full border', d.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800' : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-navy-800 dark:text-slate-300 dark:border-navy-700')}>
                      {d.status}
                    </span>
                  </td>
                  {perms.canArchive && (
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleArchiveDocument(d.id)}
                        title={d.status === 'Archived' ? 'Restore document' : 'Archive document'}
                        className="p-1.5 rounded-md text-slate-500 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Metadata Compare */}
      <div className="bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-navy-900 dark:text-white flex items-center gap-2">
            <GitCompare className="h-4 w-4 text-gold-500" />
            Metadata Version Compare
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            <select
              value={compareA}
              onChange={(e) => setCompareA(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-2.5 py-1.5"
            >
              {documents.map((d) => (
                <option key={d.id} value={d.id}>{d.refId} ({d.versionNumber})</option>
              ))}
            </select>
            <span className="self-center text-slate-400">vs</span>
            <select
              value={compareB}
              onChange={(e) => setCompareB(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-950 px-2.5 py-1.5"
            >
              {documents.map((d) => (
                <option key={d.id} value={d.id}>{d.refId} ({d.versionNumber})</option>
              ))}
            </select>
          </div>
        </div>

        {docA && docB && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {[docA, docB].map((doc, idx) => (
              <div
                key={`${doc.id}-${idx}`}
                className="rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 p-4 space-y-2"
              >
                <div className="font-semibold text-navy-900 dark:text-white">
                  {doc.refId} — {doc.versionNumber}
                </div>
                <div className="text-slate-500">{doc.filename}</div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-navy-800">
                  <div className={cn(diffValue && 'px-1.5 py-0.5 rounded bg-amber-100/70 dark:bg-amber-900/40 font-medium')}>
                    <span className="text-slate-500">Value:</span> {formatCurrency(doc.metadataSnapshot.value, doc.metadataSnapshot.currency)}
                  </div>
                  <div className={cn(diffStatus && 'px-1.5 py-0.5 rounded bg-amber-100/70 dark:bg-amber-900/40 font-medium')}>
                    <span className="text-slate-500">Status:</span> {doc.status}
                  </div>
                  <div><span className="text-slate-400">Effective:</span> {formatDate(doc.metadataSnapshot.effectiveDate, settings.dateFormat)}</div>
                  <div className={cn(diffEndDate && 'px-1.5 py-0.5 rounded bg-amber-100/70 dark:bg-amber-900/40 font-medium')}>
                    <span className="text-slate-500">End Date:</span> {formatDate(doc.metadataSnapshot.endDate, settings.dateFormat)}
                  </div>
                  <div className="col-span-2"><span className="text-slate-400">Change Summary:</span> {doc.changeSummary}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
