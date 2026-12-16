import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { describeAuthError } from '../../core/auth-error';
import { OrganizationsService } from '../../core/organizations.service';
import { Project, ProjectUser } from '../../core/project.models';
import { ProjectsService } from '../../core/projects.service';
import { UsersService } from '../../core/users.service';

@Component({
  selector: 'app-invitations',
  imports: [ReactiveFormsModule],
  templateUrl: './invitations.component.html',
  styleUrl: './invitations.component.scss',
})
export class InvitationsComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly organizationsService = inject(OrganizationsService);
  private readonly projectsService = inject(ProjectsService);
  private readonly usersService = inject(UsersService);

  protected readonly activeOrganization = this.organizationsService.activeOrganization;
  protected readonly canInviteManagers = computed(() => {
    const role = this.activeOrganization()?.role;
    return role === 'OWNER' || role === 'SYSTEM';
  });
  protected readonly canInviteOrganizationMembers = computed(() => {
    const role = this.activeOrganization()?.role;
    return this.canInviteManagers() || role === 'MANAGER';
  });
  protected readonly canManageProjectMembers = computed(() => {
    const role = this.activeOrganization()?.role;
    return role === 'OWNER' || role === 'MANAGER' || role === 'SYSTEM';
  });
  protected readonly projects = signal<Project[]>([]);
  protected readonly members = signal<ProjectUser[]>([]);
  protected readonly isLoadingProjects = signal(false);
  protected readonly isLoadingMembers = signal(false);
  protected readonly projectsError = signal('');
  protected readonly membersError = signal('');
  protected readonly isSendingOrganizationInvitation = signal(false);
  protected readonly isAddingProjectMember = signal(false);
  protected readonly organizationInvitationError = signal('');
  protected readonly projectMemberError = signal('');
  protected readonly organizationInvitationSuccess = signal('');
  protected readonly projectMemberSuccess = signal('');
  protected readonly organizationForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    role: this.formBuilder.nonNullable.control<'MANAGER' | 'MEMBER'>('MANAGER'),
  });
  protected readonly projectForm = this.formBuilder.nonNullable.group({
    projectId: ['', Validators.required],
    memberId: ['', Validators.required],
  });

  ngOnInit(): void {
    if (this.canInviteOrganizationMembers()) {
      this.organizationForm.controls.role.setValue(
        this.canInviteManagers() ? 'MANAGER' : 'MEMBER',
      );
    }
    if (this.canManageProjectMembers()) {
      this.loadProjects();
      this.loadMembers();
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
              403: 'Vous ne pouvez pas inviter de membres de projet.',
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

  protected addProjectMember(): void {
    if (this.projectForm.invalid || this.isAddingProjectMember()) {
      this.projectForm.markAllAsTouched();
      return;
    }

    this.projectMemberError.set('');
    this.projectMemberSuccess.set('');
    this.isAddingProjectMember.set(true);
    const { memberId, projectId } = this.projectForm.getRawValue();
    this.projectsService
      .addMember(projectId, Number(memberId))
      .pipe(finalize(() => this.isAddingProjectMember.set(false)))
      .subscribe({
        next: () => {
          this.projectMemberSuccess.set('Le membre a été rattaché au projet.');
          this.projectForm.reset({ projectId: '', memberId: '' });
        },
        error: (error: unknown) =>
          this.projectMemberError.set(
            describeAuthError(error, 'Le rattachement au projet a échoué. Réessayez.', {
              400: 'Vérifiez le projet et le membre sélectionnés.',
              401: 'Votre session a expiré. Reconnectez-vous.',
              403: 'Vous ne pouvez pas ajouter de membres à ce projet.',
              404: 'Le membre doit appartenir à l’organisation et le projet doit être le vôtre.',
              409: 'Ce membre est déjà rattaché au projet.',
            }),
          ),
      });
  }

  protected sendOrganizationInvitation(): void {
    if (this.organizationForm.invalid || this.isSendingOrganizationInvitation()) {
      this.organizationForm.markAllAsTouched();
      return;
    }

    this.organizationInvitationError.set('');
    this.organizationInvitationSuccess.set('');
    this.isSendingOrganizationInvitation.set(true);
    const { email, role: selectedRole } = this.organizationForm.getRawValue();
    const role = this.canInviteManagers() ? selectedRole : 'MEMBER';
    this.organizationsService
      .inviteOrganizationMember(email.trim(), role)
      .pipe(finalize(() => this.isSendingOrganizationInvitation.set(false)))
      .subscribe({
        next: () => {
          this.organizationInvitationSuccess.set(`L’invitation a été envoyée à ${email.trim()}.`);
          this.organizationForm.reset({
            email: '',
            role: this.canInviteManagers() ? 'MANAGER' : 'MEMBER',
          });
        },
        error: (error: unknown) =>
          this.organizationInvitationError.set(
            describeAuthError(error, 'L’envoi de l’invitation a échoué. Réessayez.', {
              401: 'Votre session a expiré. Reconnectez-vous.',
              403: 'Vous ne pouvez pas inviter ce rôle dans l’organisation.',
              409: 'Cette adresse appartient déjà à un membre de l’organisation.',
            }),
          ),
      });
  }
}
