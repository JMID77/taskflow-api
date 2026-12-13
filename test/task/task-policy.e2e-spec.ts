import { Task } from "../../src/tasks/entities/task.entity";
import { TaskPolicy } from "../../src/tasks/policy/task-policy";
import { UserRole, User } from "../../src/users/entities/user.entity";


/*
>> npm run test:e2e -- task/task-policy
*/

const user = (id: number | string, role: UserRole) => ({ id, role }) as unknown as User;
const task = (managerId: number | string, ownerId: number | string | null) =>
  ({
    project: { manager: { id: managerId } },
    owner: ownerId === null ? null : { id: ownerId },
  }) as unknown as Task;

describe('TaskPolicy', () => {
  const policy = new TaskPolicy();

  const admin = user(1, UserRole.ADMIN);
  const manager = user(2, UserRole.MANAGER);
  const otherManager = user(3, UserRole.MANAGER);
  const member = user(4, UserRole.MEMBER);
  const otherMember = user(5, UserRole.MEMBER);

  const t = task(2, 4);            // projet de `manager`, assignée à `member`
  const unassigned = task(2, null);

  describe('before', () => {
    it("autorise l'admin", () => expect(policy.before(admin)).toBe(true));
    it('laisse les autres rôles aux règles', () => {
      expect(policy.before(manager)).toBeUndefined();
      expect(policy.before(member)).toBeUndefined();
      expect(policy.before(null)).toBeUndefined();
    });
  });

  describe('règles de route', () => {
    it('create : MANAGER seulement', () => {
      expect(policy.create(manager)).toBe(true);
      expect(policy.create(member)).toBe(false);
      expect(policy.create(null)).toBe(false);
    });
    it('viewAll et useAnyProject : jamais via les règles (admin via before)', () => {
      expect(policy.viewAll(manager)).toBe(false);
      expect(policy.useAnyProject(manager)).toBe(false);
    });
  });

  describe('view / update', () => {
    it('le chef du projet et son assigné passent', () => {
      expect(policy.view(manager, t)).toBe(true);
      expect(policy.view(member, t)).toBe(true);
      expect(policy.update(manager, t)).toBe(true);
      expect(policy.update(member, t)).toBe(true);
    });
    it('les autres sont refusés', () => {
      expect(policy.view(otherManager, t)).toBe(false);
      expect(policy.view(otherMember, t)).toBe(false);
      expect(policy.update(otherManager, t)).toBe(false);
      expect(policy.update(otherMember, t)).toBe(false);
    });
    it('un MANAGER n\'est jamais "assigné" et un MEMBER n\'est jamais "chef"', () => {
      expect(policy.view(user(4, UserRole.MANAGER), t)).toBe(false);
      expect(policy.view(user(2, UserRole.MEMBER), t)).toBe(false);
    });
    it('tâche non attribuée : chef du projet seulement', () => {
      expect(policy.view(manager, unassigned)).toBe(true);
      expect(policy.view(member, unassigned)).toBe(false);
      expect(policy.view(otherMember, unassigned)).toBe(false);
    });
    it('compare correctement les identifiants bigint renvoyés en chaîne', () => {
      expect(policy.view(manager, task('2', 4))).toBe(true);
      expect(policy.view(user('4', UserRole.MEMBER), t)).toBe(true);
    });
  });

  describe('updateStructure / delete', () => {
    it('réservés au chef du projet', () => {
      expect(policy.updateStructure(manager, t)).toBe(true);
      expect(policy.updateStructure(member, t)).toBe(false);
      expect(policy.updateStructure(otherManager, t)).toBe(false);
      expect(policy.delete(manager, t)).toBe(true);
      expect(policy.delete(member, t)).toBe(false);
      expect(policy.delete(otherManager, t)).toBe(false);
    });
  });
});