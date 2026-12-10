import { Optional } from "@nestjs/common";
import { Column, Entity, Index, PrimaryGeneratedColumn, Unique } from "typeorm";
import { BaseEntityTrack } from "../../core/database/entity.base";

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
}
