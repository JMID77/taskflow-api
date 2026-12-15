import { User, UserRole } from '../entities/user.entity';
import { UserPolicy } from './user-policy';

const user = (id: number, role: UserRole) => ({ id, role }) as User;

describe('UserPolicy', () => {
  const policy = new UserPolicy();
  const admin = user(1, UserRole.ADMIN);
  const manager = user(2, UserRole.MANAGER);
  const member = user(3, UserRole.MEMBER);
  const anotherManager = user(4, UserRole.MANAGER);

  it('allows admins to bypass the individual rules', () => {
    expect(policy.before(admin)).toBe(true);
    expect(policy.before(manager)).toBeUndefined();
    expect(policy.before(null)).toBeUndefined();
  });

  it('allows managers to list users but not all roles', () => {
    expect(policy.viewAll(manager)).toBe(true);
    expect(policy.viewAll(member)).toBe(false);
    expect(policy.viewAll(null)).toBe(false);
    expect(policy.viewAnyRole(manager)).toBe(false);
  });

  it('allows managers to view members only', () => {
    expect(policy.view(manager, member)).toBe(true);
    expect(policy.view(manager, anotherManager)).toBe(false);
    expect(policy.view(member, member)).toBe(false);
  });

  it('reserves create, update and delete for admins', () => {
    expect(policy.create(manager)).toBe(false);
    expect(policy.update(manager)).toBe(false);
    expect(policy.delete(manager)).toBe(false);
  });
});
