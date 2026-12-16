import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { describeAuthError } from '../../core/auth-error';
import { OrganizationsService } from '../../core/organizations.service';
import { Project, ProjectId, ProjectManagerOption } from '../../core/project.models';
import { ProjectsService } from '../../core/projects.service';
import { UsersService } from '../../core/users.service';

const trimmedNameLength: ValidatorFn = (control) => {
  const name = typeof control.value === 'string' ? control.value.trim() : '';

  if (!name) {
    return { required: true };
  }
  if (name.length < 5) {
    return { minlength: { requiredLength: 5, actualLength: name.length } };
  }

  return name.length > 250
    ? { maxlength: { requiredLength: 250, actualLength: name.length } }
    : null;
};

type ProjectFormMode = 'create' | 'edit' | null;

@Component({
  selector: 'app-projects',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.scss',
})
export class ProjectsComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly organizationsService = inject(OrganizationsService);
  private readonly projectsService = inject(ProjectsService);
  private readonly usersService = inject(UsersService);

  protected readonly isOwner = computed(() => {
    const role = this.organizationsService.activeOrganization()?.role;
    return role === 'OWNER' || role === 'SYSTEM';
  });
  protected readonly canManageProjects = computed(
    () => this.isOwner() || this.organizationsService.activeOrganization()?.role === 'MANAGER',
  );
  protected readonly projects = signal<Project[]>([]);
  protected readonly managers = signal<ProjectManagerOption[]>([]);
  protected readonly selectedProject = signal<Project | null>(null);
  protected readonly formMode = signal<ProjectFormMode>(null);
  protected readonly isLoadingProjects = signal(false);
  protected readonly isLoadingManagers = signal(false);
  protected readonly isLoadingDetails = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly isDeleting = signal(false);
  protected readonly isDeleteConfirmationOpen = signal(false);
  protected readonly projectsError = signal('');
  protected readonly managersError = signal('');
  protected readonly detailsError = signal('');
  protected readonly formError = signal('');
  protected readonly deleteError = signal('');
  protected readonly successMessage = signal('');
  protected readonly form = this.formBuilder.group({
    name: this.formBuilder.nonNullable.control('', [Validators.required, trimmedNameLength]),
    managerId: this.formBuilder.control<number | null>(null),
  });

  constructor() {
    if (this.isOwner()) {
      this.form.controls.managerId.addValidators(Validators.required);
      this.form.controls.managerId.updateValueAndValidity({ emitEvent: false });
    }
  }

  ngOnInit(): void {
    if (!this.canManageProjects()) {
      return;
    }

    this.loadProjects();
    if (this.isOwner()) {
      this.loadManagers();
    }
  }

  protected loadProjects(): void {
    this.projectsError.set('');
    this.isLoadingProjects.set(true);
    this.projectsService
      .getAll()
      .pipe(finalize(() => this.isLoadingProjects.set(false)))
      .subscribe({
        next: (projects) => this.projects.set(projects),
        error: (error: unknown) =>
          this.projectsError.set(
            describeAuthError(error, 'Impossible de charger les projets. Réessayez.', {
              401: 'Votre session a expiré. Reconnectez-vous.',
              403: 'Vous ne disposez pas des droits pour consulter les projets.',
            }),
          ),
      });
  }

  protected loadManagers(): void {
    this.managersError.set('');
    this.isLoadingManagers.set(true);
    this.usersService
      .getAll()
      .pipe(finalize(() => this.isLoadingManagers.set(false)))
      .subscribe({
        next: (users) =>
          this.managers.set(
            users.filter((user): user is ProjectManagerOption => user.role === 'MANAGER'),
          ),
        error: (error: unknown) =>
          this.managersError.set(
            describeAuthError(error, 'Impossible de charger les gestionnaires.', {
              401: 'Votre session a expiré. Reconnectez-vous.',
              403: 'Vous ne pouvez pas consulter la liste des gestionnaires.',
            }),
          ),
      });
  }

  protected openProject(project: Project): void {
    this.successMessage.set('');
    this.detailsError.set('');
    this.selectedProject.set(project);
    this.isLoadingDetails.set(true);
    this.projectsService
      .getById(project.id)
      .pipe(finalize(() => this.isLoadingDetails.set(false)))
      .subscribe({
        next: (details) => this.selectedProject.set(details),
        error: (error: unknown) =>
          this.detailsError.set(
            describeAuthError(error, 'Impossible de charger ce projet.', {
              401: 'Votre session a expiré. Reconnectez-vous.',
              404: 'Ce projet n’existe plus ou n’est plus accessible.',
            }),
          ),
      });
  }

  protected closeDetails(): void {
    this.selectedProject.set(null);
    this.detailsError.set('');
    this.isDeleteConfirmationOpen.set(false);
    this.deleteError.set('');
  }

  protected startCreate(): void {
    this.selectedProject.set(null);
    this.formMode.set('create');
    this.successMessage.set('');
    this.formError.set('');
    this.form.reset({ name: '', managerId: null });
  }

  protected startEdit(): void {
    const project = this.selectedProject();
    if (!project) {
      return;
    }

    this.formMode.set('edit');
    this.formError.set('');
    this.form.reset({
      name: project.name,
      managerId: project.manager ? Number(project.manager.id) : null,
    });
  }

  protected cancelForm(): void {
    this.formMode.set(null);
    this.formError.set('');
  }

  protected submitForm(): void {
    if (this.form.invalid || this.isSaving()) {
      this.form.markAllAsTouched();
      return;
    }

    const mode = this.formMode();
    if (!mode) {
      return;
    }

    const name = this.form.controls.name.value.trim();
    const managerId = this.isOwner() ? this.form.controls.managerId.value : null;
    if (this.isOwner() && managerId === null) {
      this.form.controls.managerId.markAsTouched();
      return;
    }

    let request: Observable<Project>;
    if (mode === 'create') {
      request = this.projectsService.create(name, managerId ?? undefined);
    } else {
      const project = this.selectedProject();
      if (!project) {
        return;
      }

      request = this.projectsService.update(project.id, name, managerId ?? undefined);
    }

    this.formError.set('');
    this.successMessage.set('');
    this.isSaving.set(true);
    request.pipe(finalize(() => this.isSaving.set(false))).subscribe({
      next: (savedProject) => {
        this.projects.update((projects) => {
          const exists = projects.some((item) => this.sameId(item.id, savedProject.id));
          const updated = exists
            ? projects.map((item) => (this.sameId(item.id, savedProject.id) ? savedProject : item))
            : [...projects, savedProject];
          return updated.sort((left, right) => left.name.localeCompare(right.name));
        });
        this.selectedProject.set(savedProject);
        this.formMode.set(null);
        this.successMessage.set(
          mode === 'create' ? 'Le projet a été créé.' : 'Le projet a été modifié.',
        );
      },
      error: (error: unknown) =>
        this.formError.set(
          describeAuthError(error, 'L’enregistrement du projet a échoué. Réessayez.', {
            400: 'Vérifiez le nom du projet et le gestionnaire sélectionné.',
            401: 'Votre session a expiré. Reconnectez-vous.',
            403: 'Vous ne disposez pas des droits pour modifier ce projet.',
            404: 'Le gestionnaire ou le projet n’est plus disponible.',
            409: 'Un projet de ce nom existe déjà pour ce gestionnaire.',
          }),
        ),
    });
  }

  protected requestDelete(): void {
    this.deleteError.set('');
    this.isDeleteConfirmationOpen.set(true);
  }

  protected cancelDelete(): void {
    this.isDeleteConfirmationOpen.set(false);
    this.deleteError.set('');
  }

  protected confirmDelete(): void {
    const project = this.selectedProject();
    if (!project || this.isDeleting()) {
      return;
    }

    this.deleteError.set('');
    this.isDeleting.set(true);
    this.projectsService
      .remove(project.id)
      .pipe(finalize(() => this.isDeleting.set(false)))
      .subscribe({
        next: () => {
          this.projects.update((projects) =>
            projects.filter((item) => !this.sameId(item.id, project.id)),
          );
          this.closeDetails();
          this.successMessage.set('Le projet a été supprimé.');
        },
        error: (error: unknown) =>
          this.deleteError.set(
            describeAuthError(error, 'La suppression du projet a échoué. Réessayez.', {
              401: 'Votre session a expiré. Reconnectez-vous.',
              403: 'Vous ne disposez pas des droits pour supprimer ce projet.',
              404: 'Ce projet n’existe plus ou n’est plus accessible.',
            }),
          ),
      });
  }

  protected getManagerLabel(manager: Project['manager']): string {
    return manager?.displayName || manager?.email || 'Gestionnaire non renseigné';
  }

  protected managerIdValue(manager: ProjectManagerOption): number {
    return Number(manager.id);
  }

  protected showNameError(): boolean {
    const control = this.form.controls.name;
    return control.touched && control.invalid;
  }

  protected showManagerError(): boolean {
    const control = this.form.controls.managerId;
    return this.isOwner() && control.touched && control.hasError('required');
  }

  private sameId(left: ProjectId, right: ProjectId): boolean {
    return String(left) === String(right);
  }
}
