import { Optional } from "@nestjs/common";
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, RelationId, Unique } from "typeorm";
import { BaseEntityTrack } from "../../core/database/entity.base";
import { User } from "../../users/entities/user.entity";
import { Project } from "../../projects/entities/project.entity";

export enum TaskStatus {
    TODO= "TODO",
    IN_PROGRESS= 'IN_PROGRESS',
    DONE= "DONE",
}

@Entity("tasks")
@Index('IDX_TASKS_STATUS', ['status'])        // index composite
@Unique(['title'])        // unicité composée
export class Task extends BaseEntityTrack {
    @PrimaryGeneratedColumn({type: 'bigint'}) 
    id: number;
    
    @Column({ type: 'varchar', length: 200 })
    title: string;
    
    @Column({ type: 'text', nullable: true })
    description: string;
    
    @Column({ type: 'enum', enum: TaskStatus, default: TaskStatus.TODO })
    status: TaskStatus;

    @Optional()
    @Column('timestamp', { name: 'due_date', nullable: true })
    dueDate: Date; // le type 'date' est renvoyé sous forme de chaîne "2026-12-31"

    @RelationId((task: Task) => task.project)
    projectId: number;

    @ManyToOne(() => Project, (project) => project.tasks, {
        nullable: false,
        onDelete: 'CASCADE', // Delete on project and delete all tasks linked
    })
    @JoinColumn({ name: 'project_id' })
    project: Project;

    @ManyToOne(() => User, (user) => user.tasks, {
        nullable: true,
        onDelete: 'SET NULL', // If the user deleted, the task become "No attributed"
    })
    @JoinColumn({ name: 'owner_id' })
    owner: User | null;
    
    @RelationId((task: Task) => task.owner)
    ownerId: number | null;
}
