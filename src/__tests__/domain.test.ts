import { describe, expect, it } from 'vitest';
import { formatCompactCurrency, nextRefId } from '@/lib/utils';
import { contractFormSchema, documentFormSchema, obligationFormSchema } from '@/lib/validation';
import { createSeedState } from '@/data/seed';
import { getPermissions } from '@/config/roles';
import { validateBackupJSON } from '@/store/useAppStore';

describe('LEO ContractHub domain logic', () => {
  it('formats INR compact currency accurately', () => {
    expect(formatCompactCurrency(16800000, 'INR')).toBe('₹1.68 Cr');
    expect(formatCompactCurrency(9450000, 'INR')).toBe('₹94.50 L');
    expect(formatCompactCurrency(1500, 'INR')).toBe('₹1.5 K');
  });

  it('generates sequential reference IDs', () => {
    const year = new Date().getFullYear();
    expect(nextRefId('CNT', [`CNT-${year}-001`, `CNT-${year}-009`], year)).toBe(`CNT-${year}-010`);
  });

  it('rejects contracts where endDate is before effectiveDate', () => {
    const res = contractFormSchema.safeParse({
      title: 'Test MSA',
      counterpartyId: 'cp-1',
      category: 'IT & SaaS',
      department: 'IT & Cloud',
      branch: 'Chennai HQ',
      ownerId: 'staff-1',
      value: 100000,
      currency: 'INR',
      effectiveDate: '2026-12-31',
      endDate: '2026-01-01',
      noticePeriodDays: 30,
      autoRenew: false,
      riskLabel: 'Low',
      summary: 'Valid summary text',
    });
    expect(res.success).toBe(false);
  });

  it('validates document version and obligation schemas', () => {
    expect(
      documentFormSchema.safeParse({
        contractId: 'cnt-1',
        versionNumber: 'v2.1',
        filename: 'Test_v2.1.pdf',
        documentType: 'Addendum',
        authorId: 'staff-2',
        changeSummary: 'Updated SLA terms.',
        markCurrent: true,
      }).success
    ).toBe(true);

    expect(
      obligationFormSchema.safeParse({
        contractId: 'cnt-1',
        label: 'Quarterly SLA Review',
        category: 'SLA Reporting',
        responsibleId: 'staff-3',
        dueDate: '2027-01-15',
        frequency: 'Quarterly',
        requirementNote: 'Upload uptime report.',
        escalationDays: 7,
      }).success
    ).toBe(true);
  });

  it('seeds at least 8 interconnected records per core module', () => {
    const seed = createSeedState();
    expect(seed.counterparties.length).toBeGreaterThanOrEqual(8);
    expect(seed.contracts.length).toBeGreaterThanOrEqual(8);
    expect(seed.documents.length).toBeGreaterThanOrEqual(8);
    expect(seed.reviews.length).toBeGreaterThanOrEqual(8);
    expect(seed.obligations.length).toBeGreaterThanOrEqual(8);
    expect(seed.renewals.length).toBeGreaterThanOrEqual(8);

    const cpIds = new Set(seed.counterparties.map((c) => c.id));
    for (const c of seed.contracts) {
      expect(cpIds.has(c.counterpartyId)).toBe(true);
    }
    const cntIds = new Set(seed.contracts.map((c) => c.id));
    for (const d of seed.documents) {
      expect(cntIds.has(d.contractId)).toBe(true);
    }
    for (const o of seed.obligations) {
      expect(cntIds.has(o.contractId)).toBe(true);
    }
    for (const r of seed.renewals) {
      expect(cntIds.has(r.contractId)).toBe(true);
    }
  });

  it('enforces simulated role permissions', () => {
    expect(getPermissions('business_owner').canManageSettings).toBe(true);
    expect(getPermissions('procurement_user').canApprove).toBe(false);
    expect(getPermissions('finance_user').canApprove).toBe(true);
    expect(getPermissions('department_reviewer').canEdit).toBe(false);
  });

  it('validates JSON backups and rejects corrupted or orphan records', () => {
    const seed = createSeedState();
    const ok = validateBackupJSON(JSON.stringify(seed));
    expect(ok.ok).toBe(true);
    expect(ok.summary?.contracts).toBe(seed.contracts.length);
    expect(ok.summary?.reviews).toBe(seed.reviews.length);

    expect(validateBackupJSON('not json').ok).toBe(false);
    expect(validateBackupJSON(JSON.stringify({ ...seed, schemaVersion: 999 })).ok).toBe(false);

    const broken = {
      ...seed,
      contracts: [{ ...seed.contracts[0], counterpartyId: 'missing-cp' }],
    };
    const orphanResult = validateBackupJSON(JSON.stringify(broken));
    expect(orphanResult.ok).toBe(false);
    expect(orphanResult.error).toContain('missing counterparties');
  });
});
