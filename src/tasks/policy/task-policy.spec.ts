import { Task } from '../entities/task.entity';
import { TaskPolicy } from './task-policy';
import { UserRole, User, UserSystemRole } from '../../users/entities/user.entity';

const user = (id: number | string, role: UserRole) => ({ id, role }) as unknown as User;
const task = (managerId: number | string, ownerId: number | string | null) =>
  ({
    project: { manager: { id: managerId } },
    owner: ownerId === null ? null : { id: ownerId },
  }) as unknown as Task;

describe('TaskPolicy', () => {
  const policy = new TaskPolicy();

  const admin = user(1, UserRole.ADMIN);
  const system = { id: 6, role: UserRole.MEMBER, systemRole: UserSystemRole.SYSTEM } as User;
  const manager = user(2, UserRole.MANAGER);
  const otherManager = user(3, UserRole.MANAGER);
  const member = user(4, UserRole.MEMBER);
  const otherMember = user(5, UserRole.MEMBER);

  const assignedTask = task(2, 4);
  const unassignedTask = task(2, null);

  describe('before', () => {
    it('allows SYSTEM users', () => {
      expect(policy.before(system)).toBe(true);
      expect(policy.before(admin)).toBeUndefined();
    });
    it('leaves other roles to the policy rules', () => {
      expect(policy.before(manager)).toBeUndefined();
      expect(policy.before(member)).toBeUndefined();
      expect(policy.before(null)).toBeUndefined();
    });
  });

  describe('route rules', () => {
    it('allows only managers to create tasks', () => {
      expect(policy.create(manager)).toBe(true);
      expect(policy.create(member)).toBe(false);
      expect(policy.create(null)).toBe(false);
    });

    it('does not grant view-all or cross-project access to non-admins', () => {
      expect(policy.viewAll(manager)).toBe(false);
      expect(policy.useAnyProject(manager)).toBe(false);
    });
  });

  describe('view and update', () => {
    it('allows the project manager and assignee', () => {
      expect(policy.view(manager, assignedTask)).toBe(true);
      expect(policy.view(member, assignedTask)).toBe(true);
      expect(policy.update(manager, assignedTask)).toBe(true);
      expect(policy.update(member, assignedTask)).toBe(true);
    });

    it('rejects users unrelated to the task', () => {
      expect(policy.view(otherManager, assignedTask)).toBe(false);
      expect(policy.view(otherMember, assignedTask)).toBe(false);
      expect(policy.update(otherManager, assignedTask)).toBe(false);
      expect(policy.update(otherMember, assignedTask)).toBe(false);
    });

    it('does not confuse roles when IDs happen to match', () => {
      expect(policy.view(user(4, UserRole.MANAGER), assignedTask)).toBe(false);
      expect(policy.view(user(2, UserRole.MEMBER), assignedTask)).toBe(false);
    });

    it('allows an unassigned task to be viewed only by its project manager', () => {
      expect(policy.view(manager, unassignedTask)).toBe(true);
      expect(policy.view(member, unassignedTask)).toBe(false);
      expect(policy.view(otherMember, unassignedTask)).toBe(false);
    });

    it('compares bigint identifiers returned as strings', () => {
      expect(policy.view(manager, task('2', 4))).toBe(true);
      expect(policy.view(user('4', UserRole.MEMBER), assignedTask)).toBe(true);
    });
  });

  describe('structural updates and deletion', () => {
    it('reserves them for the project manager', () => {
      expect(policy.updateStructure(manager, assignedTask)).toBe(true);
      expect(policy.updateStructure(member, assignedTask)).toBe(false);
      expect(policy.updateStructure(otherManager, assignedTask)).toBe(false);
      expect(policy.delete(manager, assignedTask)).toBe(true);
      expect(policy.delete(member, assignedTask)).toBe(false);
      expect(policy.delete(otherManager, assignedTask)).toBe(false);
    });
  });
});
