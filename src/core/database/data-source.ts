import 'dotenv/config';
import * as dotenv from 'dotenv';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { Task } from '../../tasks/entities/task.entity';
import { User } from '../../users/entities/user.entity';
import { Project } from '../../projects/entities/project.entity';
import { AuthToken } from '../../auth/entity/auth.token';
import { SessionEntity } from '../../auth/entity/session-entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { OrganizationMembership } from '../../organizations/entities/organization-membership.entity';
import { OrganizationInvitation } from '../../organizations/entities/organization-invitation.entity';
import { ProjectMember } from '../../projects/entities/project-member.entity';


// Charge manuellement le fichier .env uniquement pour l'exécution du CLI TypeORM
dotenv.config();

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  entities: [
    Task,
    User,
    Project,
    AuthToken,
    SessionEntity,
    Organization,
    OrganizationMembership,
    OrganizationInvitation,
    ProjectMember,
  ],
  migrations: [join(__dirname, '../../migrations/*{.ts,.js}')],
});