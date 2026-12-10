import { Optional } from "@nestjs/common";
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, RelationId, Unique } from "typeorm";
import { BaseEntityTrack } from "../../core/database/entity.base";
import { User } from "../../users/entities/user.entity";

export enum TaskStatus {
    TODO= "TODO",
    IN_PROGRESS= 'IN_PROGRESS',
    DONE= "DONE",
}

@Entity("tasks")
@Index(['status'])        // index composite
@Unique(['title'])        // unicité composée
export class Task extends BaseEntityTrack {
    @PrimaryGeneratedColumn() 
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


    @ManyToOne(() => User, (user) => user.tasks, {
        nullable: true,
        onDelete: 'SET NULL', // si l'utilisateur disparaît, la tâche devient « non attribuée »
    })
    @JoinColumn({ name: 'owner_id' })
    owner: User | null;
    
    @RelationId((task: Task) => task.owner)
    ownerId: number | null;
}
