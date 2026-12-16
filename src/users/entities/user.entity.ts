import { Column, Entity, Index, OneToMany, PrimaryGeneratedColumn, Unique } from "typeorm";
import { BaseEntityTrack } from "../../core/database/entity.base";
import { Task } from "../../tasks/entities/task.entity";
import { Project } from "../../projects/entities/project.entity";
import { OrganizationMembership } from "../../organizations/entities/organization-membership.entity";
import { ProjectMember } from "../../projects/entities/project-member.entity";

export enum UserRole {
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
  MANAGER='MANAGER',
}

export enum UserSystemRole {
    USER = 'USER',
    SYSTEM = 'SYSTEM',
}

@Entity('users')
// @Index('IDX_USERS_EMAIL', ['email'])   // index composite
// @Unique(['email'])  // unicité composée
export class User extends BaseEntityTrack {
    @PrimaryGeneratedColumn({type: 'bigint'}) 
    id: number;

    @Column({ type: 'varchar', length: 255, unique: true })
    email: string;
    
    // select: false => jamais renvoyé sauf demande explicite
    @Column({ name: 'password_hash', nullable: true, type: 'varchar', select: false })  // Select=False => avoid the retrieve on SELECT
    passwordHash: string | null;

    @Column({ name: 'display_name', type: 'varchar', length: 100, nullable: true })
    displayName: string | null;

    @Column({ type: 'enum', enum: UserRole, default: UserRole.MEMBER })
    role: UserRole;

    @Column({ type: 'enum', enum: UserSystemRole, default: UserSystemRole.USER, name: 'system_role' })
    systemRole: UserSystemRole = UserSystemRole.USER;

    @Column({ default: false, name: 'email_verified' })
    emailVerified: boolean;

    @Column({ type: 'timestamptz', nullable: true, name: 'email_verified_at' })
    emailVerifiedAt: Date | null;

    // Projets dont il est chef de projet
    @OneToMany(() => Project, (project) => project.manager)
    managedProjects: Project[];
    
    // Tâches qui lui sont attribuées
    @OneToMany(() => Task, (task) => task.owner)
    tasks: Task[];

    @OneToMany(() => OrganizationMembership, (membership) => membership.user)
    organizationMemberships: OrganizationMembership[];

    @OneToMany(() => ProjectMember, (membership) => membership.user)
    projectMemberships: ProjectMember[];
}
