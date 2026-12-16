import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthUser } from '../../core/auth.models';
import { AuthService } from '../../core/auth.service';
import { Organization, OrganizationRole } from '../../core/organization.models';
import { OrganizationsService } from '../../core/organizations.service';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  const authenticatedUser = signal<AuthUser | null>(null);
  const activeOrganization = signal<Organization | null>(null);

  beforeEach(() => {
    authenticatedUser.set(null);
    activeOrganization.set(null);
    TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        { provide: AuthService, useValue: { authenticatedUser } },
        { provide: OrganizationsService, useValue: { activeOrganization } },
      ],
    });
  });

  it('shows role-specific welcome and next-step content', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    const cases: Array<{
      role: OrganizationRole;
      eyebrow: string;
      nextTitle: string;
    }> = [
      {
        role: 'OWNER',
        eyebrow: 'ESPACE PROPRIÉTAIRE',
        nextTitle: 'Administration de l’organisation',
      },
      {
        role: 'SYSTEM',
        eyebrow: 'ESPACE ADMINISTRATEUR SYSTÈME',
        nextTitle: 'Administration de la plateforme',
      },
      {
        role: 'MANAGER',
        eyebrow: 'ESPACE GESTIONNAIRE',
        nextTitle: 'Vos projets',
      },
      {
        role: 'MEMBER',
        eyebrow: 'ESPACE MEMBRE',
        nextTitle: 'Espace tâches',
      },
    ];

    for (const { role, eyebrow, nextTitle } of cases) {
      authenticatedUser.set({
        id: '42',
        email: 'person@example.com',
        displayName: 'Person Example',
        emailVerified: false,
        role: 'MEMBER',
      });
      activeOrganization.set({ id: '12', name: 'Acme', role });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.eyebrow')?.textContent).toContain(eyebrow);
      expect(compiled.querySelector('h2')?.textContent).toContain(nextTitle);
      expect(compiled.querySelector('h1')?.textContent).toContain('Bonjour Person Example');
      expect(compiled.querySelector('[role="status"]')?.textContent).toContain(
        "Votre adresse e-mail n'est pas encore vérifiée",
      );
    }
  });
});
