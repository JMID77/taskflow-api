import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, RelationId, Unique } from "typeorm";
import { Task } from "../../tasks/entities/task.entity";
import { User } from "../../users/entities/user.entity";
import { BaseEntityTrack } from "../../core/database/entity.base";
import { ProjectMember } from "./project-member.entity";
import { Organization } from "../../organizations/entities/organization.entity";

@Entity('projects')
@Index('IDX_PROJECTS_NAME', ['name'])
@Unique('UQ_PROJECTS_ORG_MANAGER_NAME', ['organization', 'manager', 'name'])
export class Project extends BaseEntityTrack {
    @PrimaryGeneratedColumn({type: 'bigint'})
    id: number;

    @Column({type: 'varchar', length: 250})
    name: string;

    @ManyToOne(() => Organization, (organization) => organization.projects, {
        nullable: false,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'organization_id' })
    organization: Organization;

    @RelationId((project: Project) => project.organization)
    organizationId: number;

    @RelationId((project: Project) => project.manager)
    managerId: number;

    @ManyToOne(() => User, (user) => user.managedProjects, {
        nullable: false,
        onDelete: "RESTRICT", // Don't delete if a project manager is alway attributed
    })
    @JoinColumn({ name: 'manager_id' })
    manager: User;

    @OneToMany(() => Task, (task) => task.project)
    tasks: Task[];

    @OneToMany(() => ProjectMember, (membership) => membership.project)
    members: ProjectMember[];
}
