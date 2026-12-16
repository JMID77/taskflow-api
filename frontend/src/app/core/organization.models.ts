export type OrganizationRole = 'OWNER' | 'MANAGER' | 'MEMBER' | 'SYSTEM';

export interface Organization {
  id: string;
  name: string;
  role: OrganizationRole;
}

export type InvitedOrganizationRole = 'MANAGER' | 'MEMBER';

export interface CreatedInvitation {
  email: string;
  role?: InvitedOrganizationRole;
  projectId?: string;
  expiresAt: string;
}

export interface AcceptedInvitation {
  email: string;
  organizationId: string;
  role: OrganizationRole;
  projectId: string | null;
}
