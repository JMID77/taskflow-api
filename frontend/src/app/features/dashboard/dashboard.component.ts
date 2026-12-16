import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { OrganizationRole } from '../../core/organization.models';
import { OrganizationsService } from '../../core/organizations.service';

interface DashboardContent {
  eyebrow: string;
  description: string;
  nextTitle: string;
  nextDescription: string;
}

const DASHBOARD_CONTENT: Record<OrganizationRole, DashboardContent> = {
  OWNER: {
    eyebrow: 'ESPACE PROPRIÉTAIRE',
    description: 'Gérez les projets et les tâches de l’organisation depuis cet espace.',
    nextTitle: 'Administration de l’organisation',
    nextDescription:
      'Créez des tâches dans les projets et invitez les gestionnaires et membres depuis Invitations.',
  },
  SYSTEM: {
    eyebrow: 'ESPACE ADMINISTRATEUR SYSTÈME',
    description: 'Consultez et gérez les projets et les tâches de l’organisation active.',
    nextTitle: 'Administration de la plateforme',
    nextDescription: 'Les outils de gestion de la plateforme arriveront dans une prochaine étape.',
  },
  MANAGER: {
    eyebrow: 'ESPACE GESTIONNAIRE',
    description: 'Créez et suivez les projets et les tâches de votre équipe.',
    nextTitle: 'Vos projets',
    nextDescription: 'Organisez les tâches et suivez leur avancement depuis la section Tâches.',
  },
  MEMBER: {
    eyebrow: 'ESPACE MEMBRE',
    description: 'Consultez les tâches qui vous sont attribuées et suivez leur avancement.',
    nextTitle: 'Espace tâches',
    nextDescription: 'Consultez les tâches qui vous sont attribuées et mettez à jour leur statut.',
  },
};

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  protected readonly user = inject(AuthService).authenticatedUser;
  private readonly organizationsService = inject(OrganizationsService);
  protected readonly content = computed(() => {
    const role: OrganizationRole = this.organizationsService.activeOrganization()?.role ?? 'MEMBER';
    return DASHBOARD_CONTENT[role];
  });
}
