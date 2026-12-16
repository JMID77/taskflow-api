import { Project } from '../entities/project.entity';
import { ProjectPolicy } from './project-policy';
import { UserRole, User, UserSystemRole } from '../../users/entities/user.entity';

describe('ProjectPolicy', () => {
  const policy = new ProjectPolicy();
  const admin = { id: 1, role: UserRole.ADMIN } as User;
  const system = { id: 5, role: UserRole.MEMBER, systemRole: UserSystemRole.SYSTEM } as User;
  const managerA = { id: 2, role: UserRole.MANAGER } as User;
  const managerB = { id: 3, role: UserRole.MANAGER } as User;
  const member = { id: 4, role: UserRole.MEMBER } as User;
  const projectOfA = { managerId: 2, manager: { id: 2 } } as unknown as Project;

  it('lets a SYSTEM user bypass the individual rules', () => {
    expect(policy.before(system)).toBe(true);
    expect(policy.before(admin)).toBeUndefined();
    expect(policy.before(managerA)).toBeUndefined();
  });

  it('allows only the project manager to access that project', () => {
    expect(policy.view(managerA, projectOfA)).toBe(true);
    expect(policy.view(managerB, projectOfA)).toBe(false);
    expect(policy.update(member, projectOfA)).toBe(false);
  });

  it('allows only managers to create projects', () => {
    expect(policy.create(managerA)).toBe(true);
    expect(policy.create(member)).toBe(false);
    expect(policy.create(null)).toBe(false);
  });

  it('does not let non-admins assign managers or view all projects', () => {
    expect(policy.assignManager(managerA)).toBe(false);
    expect(policy.viewAll(managerA)).toBe(false);
  });
});
