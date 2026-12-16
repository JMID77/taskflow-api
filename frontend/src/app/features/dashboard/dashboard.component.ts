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
    description: 'Gérez les projets de l’organisation depuis cet espace.',
    nextTitle: 'Administration de l’organisation',
    nextDescription: 'Invitez les gestionnaires et les membres depuis la section Invitations.',
  },
  SYSTEM: {
    eyebrow: 'ESPACE ADMINISTRATEUR SYSTÈME',
    description: 'Gérez les organisations de la plateforme depuis cet espace.',
    nextTitle: 'Administration de la plateforme',
    nextDescription: 'Les outils de gestion de la plateforme arriveront dans une prochaine étape.',
  },
  MANAGER: {
    eyebrow: 'ESPACE GESTIONNAIRE',
    description: 'Créez et suivez les projets de votre équipe depuis votre espace.',
    nextTitle: 'Vos projets',
    nextDescription: 'La gestion des tâches associées arrivera dans une prochaine étape.',
  },
  MEMBER: {
    eyebrow: 'ESPACE MEMBRE',
    description: 'Consultez les tâches qui vous sont attribuées et suivez leur avancement.',
    nextTitle: 'Espace tâches',
    nextDescription:
      'La consultation et le suivi de vos tâches arriveront dans une prochaine étape.',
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
