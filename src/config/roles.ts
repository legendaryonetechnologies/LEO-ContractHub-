import type { UserRole } from '@/types/domain';

export interface RoleDefinition {
  id: UserRole;
  label: string;
  shortLabel: string;
  description: string;
  permissions: {
    canCreate: boolean;
    canEdit: boolean;
    canApprove: boolean;
    canReject: boolean;
    canArchive: boolean;
    canExport: boolean;
    canManageSettings: boolean;
    canDeleteDraft: boolean;
  };
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  business_owner: {
    id: 'business_owner',
    label: 'Business Owner',
    shortLabel: 'Owner',
    description: 'Full demonstration control across contracts, approvals, renewals, exports, and configuration.',
    permissions: {
      canCreate: true,
      canEdit: true,
      canApprove: true,
      canReject: true,
      canArchive: true,
      canExport: true,
      canManageSettings: true,
      canDeleteDraft: true,
    },
  },
  contract_manager: {
    id: 'contract_manager',
    label: 'Contract Manager',
    shortLabel: 'Manager',
    description: 'Creates and administers contracts, document versions, obligations, renewals, and review cycles.',
    permissions: {
      canCreate: true,
      canEdit: true,
      canApprove: true,
      canReject: true,
      canArchive: true,
      canExport: true,
      canManageSettings: false,
      canDeleteDraft: true,
    },
  },
  department_reviewer: {
    id: 'department_reviewer',
    label: 'Department Reviewer',
    shortLabel: 'Reviewer',
    description: 'Reviews assigned versions, posts comments, records approval/rejection decisions, and checks obligations.',
    permissions: {
      canCreate: false,
      canEdit: false,
      canApprove: true,
      canReject: true,
      canArchive: false,
      canExport: true,
      canManageSettings: false,
      canDeleteDraft: false,
    },
  },
  procurement_user: {
    id: 'procurement_user',
    label: 'Procurement User',
    shortLabel: 'Procurement',
    description: 'Manages counterparties, drafts vendor contracts, uploads document metadata, and logs milestones.',
    permissions: {
      canCreate: true,
      canEdit: true,
      canApprove: false,
      canReject: false,
      canArchive: false,
      canExport: true,
      canManageSettings: false,
      canDeleteDraft: false,
    },
  },
  finance_user: {
    id: 'finance_user',
    label: 'Finance User',
    shortLabel: 'Finance',
    description: 'Reviews commercial values, signs off financial approvals, monitors renewals, and exports reports.',
    permissions: {
      canCreate: false,
      canEdit: false,
      canApprove: true,
      canReject: true,
      canArchive: false,
      canExport: true,
      canManageSettings: false,
      canDeleteDraft: false,
    },
  },
};

export const ROLE_LIST: RoleDefinition[] = Object.values(ROLE_DEFINITIONS);

export function getPermissions(role: UserRole) {
  return ROLE_DEFINITIONS[role].permissions;
}
