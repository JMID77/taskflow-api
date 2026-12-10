import { Column, Entity, Index, OneToMany, PrimaryGeneratedColumn, Unique } from "typeorm";
import { BaseEntityTrack } from "../../core/database/entity.base";
import { Task } from "../../tasks/entities/task.entity";

export enum UserRole {
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
}

@Entity('users')
@Index(['email'])   // index composite
@Unique(['email'])  // unicité composée
export class User extends BaseEntityTrack {
    @PrimaryGeneratedColumn() 
    id: number;

    @Column({ type: 'varchar', length: 255, unique: true })
    email: string;
    
    // select: false => jamais renvoyé sauf demande explicite
    @Column({ name: 'password_hash', type: 'varchar', select: false })
    passwordHash: string;

    @Column({ name: 'display_name', type: 'varchar', length: 100, nullable: true })
    displayName: string | null;
    
    @Column({ type: 'enum', enum: UserRole, default: UserRole.MEMBER })
    role: UserRole;

    // Tâches qui lui sont attribuées
    @OneToMany(() => Task, (task) => task.owner)
    tasks: Task[];
}
