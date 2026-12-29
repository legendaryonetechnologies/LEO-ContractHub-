import type { BusinessSettings, Contract, Counterparty, Obligation, PersistedState } from '@/types/domain';
import { POWERED_BY_TEXT } from '@/config/constants';
import { formatCurrency, formatDate } from '@/lib/utils';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportContractsToCSV(contracts: Contract[], counterparties: Counterparty[]): void {
  const cpMap = new Map(counterparties.map((c) => [c.id, c.alias]));
  const headers = [
    'Ref ID',
    'Title',
    'Counterparty',
    'Department',
    'Branch',
    'Category',
    'Status',
    'Risk',
    'Value',
    'Currency',
    'Effective Date',
    'End Date',
    'Notice Date',
    'Auto Renew',
  ];
  const rows = contracts.map((c) => [
    c.refId,
    c.title,
    cpMap.get(c.counterpartyId) ?? c.counterpartyId,
    c.department,
    c.branch,
    c.category,
    c.status,
    c.riskLabel,
    String(c.value),
    c.currency,
    c.effectiveDate,
    c.endDate,
    c.noticeDate,
    c.autoRenew ? 'Yes' : 'No',
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  downloadBlob(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `leo-contracthub-contracts-${new Date().toISOString().slice(0, 10)}.csv`
  );
}

export async function exportContractsToExcel(
  contracts: Contract[],
  counterparties: Counterparty[]
): Promise<void> {
  const XLSX = await import('xlsx');
  const cpMap = new Map(counterparties.map((c) => [c.id, c.alias]));
  const data = contracts.map((c) => ({
    'Ref ID': c.refId,
    Title: c.title,
    Counterparty: cpMap.get(c.counterpartyId) ?? c.counterpartyId,
    Department: c.department,
    Branch: c.branch,
    Category: c.category,
    Status: c.status,
    Risk: c.riskLabel,
    Value: c.value,
    Currency: c.currency,
    'Effective Date': c.effectiveDate,
    'End Date': c.endDate,
    'Notice Date': c.noticeDate,
    'Auto Renew': c.autoRenew ? 'Yes' : 'No',
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Contracts');
  XLSX.writeFile(wb, `leo-contracthub-contracts-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function exportContractsToPDF(
  contracts: Contract[],
  counterparties: Counterparty[],
  companyNameOrSettings: string | BusinessSettings = 'Legendary One'
): Promise<void> {
  const { default: jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const cpMap = new Map(counterparties.map((c) => [c.id, c.alias]));
  const doc = new jsPDF({ orientation: 'landscape' });

  const isObj = typeof companyNameOrSettings === 'object';
  const companyName = isObj ? companyNameOrSettings.companyName : companyNameOrSettings;
  const dateFormat = isObj ? companyNameOrSettings.dateFormat : 'DD MMM YYYY';
  const showPoweredBy = isObj ? companyNameOrSettings.printSettings.showPoweredBy : true;
  const includeDisclaimer = isObj ? companyNameOrSettings.printSettings.includeDisclaimer : true;
  const footerNote = isObj
    ? companyNameOrSettings.printSettings.footerNote
    : `${POWERED_BY_TEXT} — Demonstration Workspace (No Legal Advice)`;

  doc.setFontSize(16);
  doc.text('LEO ContractHub — Contract Register', 14, 15);
  doc.setFontSize(9);
  doc.setTextColor(100);
  const subtitleParts = [`${companyName}`, `Generated ${new Date().toLocaleDateString('en-IN')}`];
  if (showPoweredBy) subtitleParts.push(POWERED_BY_TEXT);
  doc.text(subtitleParts.join(' • '), 14, 21);

  autoTable(doc, {
    startY: 27,
    head: [['Ref ID', 'Title', 'Counterparty', 'Dept', 'Status', 'Risk', 'Value', 'End Date']],
    body: contracts.map((c) => [
      c.refId,
      c.title,
      cpMap.get(c.counterpartyId) ?? '—',
      c.department,
      c.status,
      c.riskLabel,
      formatCurrency(c.value, c.currency),
      formatDate(c.endDate, dateFormat),
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [11, 22, 40] },
  });

  if (includeDisclaimer || footerNote) {
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(footerNote, 14, pageHeight - 8);
  }

  doc.save(`leo-contracthub-register-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportObligationsToCSV(obligations: Obligation[], contracts: Contract[]): void {
  const contractMap = new Map(contracts.map((c) => [c.id, c.refId]));
  const headers = ['Ref ID', 'Contract Ref', 'Label', 'Category', 'Frequency', 'Due Date', 'Status', 'Evidence Ref'];
  const rows = obligations.map((o) => [
    o.refId,
    contractMap.get(o.contractId) ?? o.contractId,
    o.label,
    o.category,
    o.frequency,
    o.dueDate,
    o.status,
    o.evidenceRef,
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  downloadBlob(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `leo-contracthub-obligations-${new Date().toISOString().slice(0, 10)}.csv`
  );
}

export function exportStateBackupJSON(state: PersistedState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `leo-contracthub-backup-${new Date().toISOString().slice(0, 10)}.json`);
}
