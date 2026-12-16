import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { BaseEntityTrack } from '../../core/database/entity.base';
import { OrganizationMembership } from './organization-membership.entity';
import { Project } from '../../projects/entities/project.entity';

@Entity('organizations')
export class Organization extends BaseEntityTrack {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 250 })
  name: string;

  @OneToMany(() => OrganizationMembership, (membership) => membership.organization)
  memberships: OrganizationMembership[];

  @OneToMany(() => Project, (project) => project.organization)
  projects: Project[];
}
