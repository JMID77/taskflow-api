import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs';
import { describeAuthError } from './auth-error';
import { AuthService } from './auth.service';
import { OrganizationRole } from './organization.models';
import { OrganizationsService } from './organizations.service';
import { ThemeToggleComponent } from './theme-toggle.component';

const ROLE_LABELS: Record<OrganizationRole, string> = {
  OWNER: 'Propriétaire',
  MANAGER: 'Gestionnaire',
  MEMBER: 'Membre',
  SYSTEM: 'Administrateur système',
};

const trimmedOrganizationName: ValidatorFn = (control) => {
  const name = typeof control.value === 'string' ? control.value.trim() : '';
  return name.length >= 3 && name.length <= 250
    ? null
    : { organizationNameLength: { min: 3, max: 250 } };
};

@Component({
  selector: 'app-shell',
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    ThemeToggleComponent,
  ],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly organizationsService = inject(OrganizationsService);
  private readonly router = inject(Router);

  protected readonly user = this.authService.authenticatedUser;
  protected readonly organizations = this.organizationsService.organizations;
  protected readonly activeOrganization = this.organizationsService.activeOrganization;
  protected readonly isLoadingOrganizations = this.organizationsService.isLoading;
  protected readonly isOrganizationsLoaded = this.organizationsService.isLoaded;
  protected readonly organizationLoadError = signal('');
  protected readonly roleLabel = computed(
    () => ROLE_LABELS[this.activeOrganization()?.role ?? 'MEMBER'],
  );
  protected readonly canManageProjects = computed(() => {
    const role = this.activeOrganization()?.role;
    return role === 'OWNER' || role === 'MANAGER' || role === 'SYSTEM';
  });
  protected readonly canCreateOrganization = computed(
    () =>
      this.organizations().length === 0 ||
      this.organizations().some((organization) => ['OWNER', 'SYSTEM'].includes(organization.role)),
  );
  protected readonly isOrganizationFormOpen = signal(false);
  protected readonly isSidebarCollapsed = signal(false);
  protected readonly isMobileNavigationOpen = signal(false);
  protected readonly isCreatingOrganization = signal(false);
  protected readonly createOrganizationError = signal('');
  protected readonly initials = computed(() => {
    const user = this.user();
    return (user?.displayName || user?.email || '?').slice(0, 1).toUpperCase();
  });
  protected readonly isSigningOut = signal(false);
  protected readonly signOutError = signal('');
  protected readonly organizationForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, trimmedOrganizationName]],
  });

  ngOnInit(): void {
    this.loadOrganizations();
  }

  protected loadOrganizations(): void {
    this.organizationLoadError.set('');
    this.organizationsService.loadAll().subscribe({
      error: (error: unknown) =>
        this.organizationLoadError.set(
          describeAuthError(error, 'Impossible de charger vos organisations. Réessayez.', {
            401: 'Votre session a expiré. Reconnectez-vous.',
          }),
        ),
    });
  }

  protected selectOrganization(event: Event): void {
    const organizationId = (event.target as HTMLSelectElement).value;
    if (this.organizationsService.setActiveOrganization(organizationId)) {
      this.closeMobileNavigation();
      void this.router.navigateByUrl('/dashboard');
    }
  }

  protected toggleSidebar(): void {
    this.isSidebarCollapsed.update((collapsed) => !collapsed);
  }

  protected toggleMobileNavigation(): void {
    this.isMobileNavigationOpen.update((open) => !open);
  }

  protected closeMobileNavigation(): void {
    this.isMobileNavigationOpen.set(false);
  }

  protected openOrganizationForm(): void {
    this.createOrganizationError.set('');
    this.organizationForm.reset({ name: '' });
    this.isOrganizationFormOpen.set(true);
  }

  protected cancelOrganizationForm(): void {
    this.isOrganizationFormOpen.set(false);
    this.createOrganizationError.set('');
  }

  protected createOrganization(): void {
    if (this.organizationForm.invalid || this.isCreatingOrganization()) {
      this.organizationForm.markAllAsTouched();
      return;
    }

    this.createOrganizationError.set('');
    this.isCreatingOrganization.set(true);
    this.organizationsService
      .create(this.organizationForm.controls.name.value.trim())
      .pipe(finalize(() => this.isCreatingOrganization.set(false)))
      .subscribe({
        next: () => {
          this.isOrganizationFormOpen.set(false);
          this.organizationForm.reset({ name: '' });
          void this.router.navigateByUrl('/dashboard');
        },
        error: (error: unknown) =>
          this.createOrganizationError.set(
            describeAuthError(error, 'La création de l’organisation a échoué. Réessayez.', {
              401: 'Votre session a expiré. Reconnectez-vous.',
              403: 'Seul un propriétaire peut créer une autre organisation.',
            }),
          ),
      });
  }

  protected signOut(): void {
    if (this.isSigningOut()) {
      return;
    }

    this.signOutError.set('');
    this.isSigningOut.set(true);
    this.authService
      .signOut()
      .pipe(finalize(() => this.isSigningOut.set(false)))
      .subscribe({
        next: () => {
          this.organizationsService.reset();
          void this.router.navigateByUrl('/login');
        },
        error: (error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 401) {
            this.authService.clearAuthenticatedUser();
            this.organizationsService.reset();
            void this.router.navigateByUrl('/login');
            return;
          }

          this.signOutError.set(describeAuthError(error, 'La déconnexion a échoué. Réessayez.'));
        },
      });
  }
}
