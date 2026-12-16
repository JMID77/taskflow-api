import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { describeAuthError } from '../../core/auth-error';
import { OrganizationsService } from '../../core/organizations.service';
import { Project, ProjectId, ProjectUser } from '../../core/project.models';
import { ProjectsService } from '../../core/projects.service';
import { Task, TaskStatus, TaskWriteRequest } from '../../core/task.models';
import { TasksService } from '../../core/tasks.service';
import { UsersService } from '../../core/users.service';

const trimmedTitle: ValidatorFn = (control) => {
  const title = typeof control.value === 'string' ? control.value.trim() : '';

  if (!title) {
    return { required: true };
  }
  if (title.length < 5) {
    return { minlength: { requiredLength: 5, actualLength: title.length } };
  }

  return title.length > 200
    ? { maxlength: { requiredLength: 200, actualLength: title.length } }
    : null;
};

type TaskFormMode = 'create' | 'edit' | null;
type TaskStatusFilter = TaskStatus | 'ALL';

const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'À faire',
  IN_PROGRESS: 'En cours',
  DONE: 'Terminée',
};

const TASK_STATUS_ORDER: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];

@Component({
  selector: 'app-tasks',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './tasks.component.html',
  styleUrl: './tasks.component.scss',
})
export class TasksComponent implements OnInit {
  private taskListRequestVersion = 0;
  private readonly formBuilder = inject(FormBuilder);
  private readonly organizationsService = inject(OrganizationsService);
  private readonly projectsService = inject(ProjectsService);
  private readonly tasksService = inject(TasksService);
  private readonly usersService = inject(UsersService);

  protected readonly organization = this.organizationsService.activeOrganization;
  protected readonly role = computed(() => this.organization()?.role ?? null);
  protected readonly canManageTasks = computed(() => {
    const role = this.role();
    return role === 'OWNER' || role === 'SYSTEM' || role === 'MANAGER';
  });
  protected readonly isLoadingTasks = signal(false);
  protected readonly isLoadingProjects = signal(false);
  protected readonly isLoadingMembers = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly isDeleting = signal(false);
  protected readonly isLoadingDetails = signal(false);
  protected readonly isDeleteConfirmationOpen = signal(false);
  protected readonly tasks = signal<Task[]>([]);
  protected readonly projects = signal<Project[]>([]);
  protected readonly members = signal<ProjectUser[]>([]);
  protected readonly selectedTask = signal<Task | null>(null);
  protected readonly formMode = signal<TaskFormMode>(null);
  protected readonly statusFilter = signal<TaskStatusFilter>('ALL');
  protected readonly searchTerm = signal('');
  protected readonly tasksError = signal('');
  protected readonly projectsError = signal('');
  protected readonly membersError = signal('');
  protected readonly detailsError = signal('');
  protected readonly formError = signal('');
  protected readonly deleteError = signal('');
  protected readonly successMessage = signal('');
  protected readonly filteredTasks = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    return this.tasks().filter((task) => {
      const matchesStatus = this.statusFilter() === 'ALL' || task.status === this.statusFilter();
      const matchesSearch =
        !search ||
        task.title.toLocaleLowerCase().includes(search) ||
        (task.project?.name ?? '').toLocaleLowerCase().includes(search) ||
        (task.owner?.displayName ?? task.owner?.email ?? '').toLocaleLowerCase().includes(search);
      return matchesStatus && matchesSearch;
    });
  });
  protected readonly statusLabels = TASK_STATUS_LABELS;
  protected readonly statuses = TASK_STATUS_ORDER;
  protected readonly form = this.formBuilder.group({
    title: this.formBuilder.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(200),
      trimmedTitle,
    ]),
    description: this.formBuilder.nonNullable.control(''),
    status: this.formBuilder.nonNullable.control<TaskStatus>('TODO'),
    dueDate: this.formBuilder.nonNullable.control(''),
    projectId: this.formBuilder.nonNullable.control('', Validators.required),
    ownerId: this.formBuilder.nonNullable.control('', Validators.required),
  });

  ngOnInit(): void {
    if (!this.organization()) {
      return;
    }

    this.loadTasks();
    if (this.canManageTasks()) {
      this.loadOptions();
    }
  }

  protected loadTasks(): void {
    const requestVersion = ++this.taskListRequestVersion;
    this.tasksError.set('');
    this.isLoadingTasks.set(true);
    this.tasksService
      .getAll()
      .pipe(
        finalize(() => {
          if (requestVersion === this.taskListRequestVersion) {
            this.isLoadingTasks.set(false);
          }
        }),
      )
      .subscribe({
        next: (tasks) => {
          if (requestVersion === this.taskListRequestVersion) {
            this.tasks.set(tasks);
          }
        },
        error: (error: unknown) => {
          if (requestVersion === this.taskListRequestVersion) {
            this.tasksError.set(
              describeAuthError(error, 'Impossible de charger les tâches. Réessayez.', {
                400: 'Sélectionnez une organisation pour afficher ses tâches.',
                401: 'Votre session a expiré. Reconnectez-vous.',
                403: 'Vous ne disposez pas des droits pour consulter ces tâches.',
              }),
            );
          }
        },
      });
  }

  protected loadOptions(): void {
    this.loadProjects();
    this.loadMembers();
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
              403: 'Vous ne pouvez pas consulter les projets de cette organisation.',
            }),
          ),
      });
  }

  protected loadMembers(): void {
    this.membersError.set('');
    this.isLoadingMembers.set(true);
    this.usersService
      .getAll()
      .pipe(finalize(() => this.isLoadingMembers.set(false)))
      .subscribe({
        next: (users) => this.members.set(users.filter((user) => user.role === 'MEMBER')),
        error: (error: unknown) =>
          this.membersError.set(
            describeAuthError(error, 'Impossible de charger les membres. Réessayez.', {
              401: 'Votre session a expiré. Reconnectez-vous.',
              403: 'Vous ne pouvez pas consulter les membres de cette organisation.',
            }),
          ),
      });
  }

  protected openTask(task: Task): void {
    this.selectedTask.set(task);
    this.detailsError.set('');
    this.successMessage.set('');
    this.isLoadingDetails.set(true);
    this.tasksService
      .getById(task.id)
      .pipe(finalize(() => this.isLoadingDetails.set(false)))
      .subscribe({
        next: (details) => this.selectedTask.set(details),
        error: (error: unknown) =>
          this.detailsError.set(
            describeAuthError(error, 'Impossible de charger cette tâche.', {
              401: 'Votre session a expiré. Reconnectez-vous.',
              404: 'Cette tâche n’existe plus ou n’est plus accessible.',
            }),
          ),
      });
  }

  protected closeTask(): void {
    this.selectedTask.set(null);
    this.detailsError.set('');
    this.formMode.set(null);
    this.isDeleteConfirmationOpen.set(false);
    this.deleteError.set('');
  }

  protected startCreate(): void {
    this.selectedTask.set(null);
    this.successMessage.set('');
    this.formError.set('');
    this.configureFormValidators(true);
    this.formMode.set('create');
    this.form.reset({
      title: '',
      description: '',
      status: 'TODO',
      dueDate: '',
      projectId: '',
      ownerId: '',
    });
  }

  protected startEdit(): void {
    const task = this.selectedTask();
    if (!task) {
      return;
    }

    this.formError.set('');
    this.configureFormValidators(this.canManageTasks());
    this.formMode.set('edit');
    this.form.reset({
      title: task.title,
      description: task.description ?? '',
      status: task.status,
      dueDate: this.toDateInput(task.dueDate),
      projectId: task.project ? String(task.project.id) : '',
      ownerId: task.owner ? String(task.owner.id) : '',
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

    const values = this.form.getRawValue();
    let taskRequest: TaskWriteRequest;
    if (mode === 'create') {
      taskRequest = {
        title: values.title.trim(),
        description: values.description,
        status: values.status,
        due_date: values.dueDate || null,
        project_id: Number(values.projectId),
        owner_id: Number(values.ownerId),
      };
    } else {
      const task = this.selectedTask();
      if (!task) {
        return;
      }

      taskRequest = this.canManageTasks()
        ? {
            title: values.title.trim(),
            description: values.description,
            status: values.status,
            due_date: values.dueDate || null,
            project_id: Number(values.projectId),
            owner_id: Number(values.ownerId),
          }
        : {
            description: values.description,
            status: values.status,
            due_date: values.dueDate || null,
          };
    }

    let request: Observable<Task>;
    if (mode === 'create') {
      request = this.tasksService.create(taskRequest);
    } else {
      const task = this.selectedTask();
      if (!task) {
        return;
      }
      request = this.tasksService.update(task.id, taskRequest);
    }

    this.formError.set('');
    this.successMessage.set('');
    this.isSaving.set(true);
    request.pipe(finalize(() => this.isSaving.set(false))).subscribe({
      next: (savedTask) => {
        this.invalidateTaskListRequests();
        this.tasks.update((tasks) => {
          const exists = tasks.some((task) => this.sameId(task.id, savedTask.id));
          const updated = exists
            ? tasks.map((task) => (this.sameId(task.id, savedTask.id) ? savedTask : task))
            : [...tasks, savedTask];
          return updated.sort((left, right) => left.title.localeCompare(right.title));
        });
        this.selectedTask.set(savedTask);
        this.formMode.set(null);
        this.successMessage.set(
          mode === 'create' ? 'La tâche a été créée.' : 'La tâche a été mise à jour.',
        );
      },
      error: (error: unknown) =>
        this.formError.set(
          describeAuthError(error, 'L’enregistrement de la tâche a échoué. Réessayez.', {
            400: 'Vérifiez les informations de la tâche.',
            401: 'Votre session a expiré. Reconnectez-vous.',
            403: 'Vous ne disposez pas des droits pour modifier cette tâche.',
            404: 'Le projet, le membre ou la tâche n’est plus accessible.',
            409: 'Une tâche portant ce titre existe déjà dans ce projet.',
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
    const task = this.selectedTask();
    if (!task || !this.canManageTasks() || this.isDeleting()) {
      return;
    }

    this.deleteError.set('');
    this.isDeleting.set(true);
    this.tasksService
      .remove(task.id)
      .pipe(finalize(() => this.isDeleting.set(false)))
      .subscribe({
        next: () => {
          this.invalidateTaskListRequests();
          this.tasks.update((tasks) => tasks.filter((item) => !this.sameId(item.id, task.id)));
          this.closeTask();
          this.successMessage.set('La tâche a été supprimée.');
        },
        error: (error: unknown) =>
          this.deleteError.set(
            describeAuthError(error, 'La suppression de la tâche a échoué. Réessayez.', {
              401: 'Votre session a expiré. Reconnectez-vous.',
              404: 'Cette tâche n’existe plus ou n’est plus accessible.',
            }),
          ),
      });
  }

  protected setStatusFilter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'ALL' || TASK_STATUS_ORDER.includes(value as TaskStatus)) {
      this.statusFilter.set(value as TaskStatusFilter);
    }
  }

  protected setSearchTerm(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  protected projectName(project: Project | null): string {
    return project?.name ?? 'Projet indisponible';
  }

  protected memberName(member: ProjectUser | null): string {
    return member?.displayName || member?.email || 'Non attribuée';
  }

  protected statusLabel(status: TaskStatus): string {
    return TASK_STATUS_LABELS[status];
  }

  protected dueDateLabel(value: string | null): string {
    if (!value) {
      return 'Aucune échéance';
    }

    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? 'Échéance invalide'
      : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
  }

  protected projectIdValue(project: Project): string {
    return String(project.id);
  }

  protected memberIdValue(member: ProjectUser): string {
    return String(member.id);
  }

  protected showTitleError(): boolean {
    return this.form.controls.title.touched && this.form.controls.title.invalid;
  }

  protected optionsUnavailable(): boolean {
    return (
      this.isLoadingProjects() ||
      this.isLoadingMembers() ||
      !!this.projectsError() ||
      !!this.membersError() ||
      this.projects().length === 0 ||
      this.members().length === 0
    );
  }

  private toDateInput(value: string | null): string {
    return value ? value.slice(0, 10) : '';
  }

  private configureFormValidators(canManage: boolean): void {
    const managedControls = [
      this.form.controls.title,
      this.form.controls.projectId,
      this.form.controls.ownerId,
    ];

    if (canManage) {
      this.form.controls.title.setValidators([
        Validators.required,
        Validators.maxLength(200),
        trimmedTitle,
      ]);
      this.form.controls.projectId.setValidators(Validators.required);
      this.form.controls.ownerId.setValidators(Validators.required);
    } else {
      managedControls.forEach((control) => control.clearValidators());
    }

    managedControls.forEach((control) => control.updateValueAndValidity({ emitEvent: false }));
  }

  private invalidateTaskListRequests(): void {
    this.taskListRequestVersion += 1;
    this.isLoadingTasks.set(false);
  }

  private sameId(left: ProjectId, right: ProjectId): boolean {
    return String(left) === String(right);
  }
}
