import { Project } from "../../src/projects/entities/project.entity";
import { ProjectPolicy } from "../../src/projects/policy/project-policy";
import { UserRole, User } from "../../src/users/entities/user.entity";

/*
>> npm run test:e2e -- project/project-policy
*/

describe('ProjectPolicy', () => {
  const policy = new ProjectPolicy();
  const admin = { id: 1, role: UserRole.ADMIN } as User;
  const managerA = { id: 2, role: UserRole.MANAGER } as User;
  const managerB = { id: 3, role: UserRole.MANAGER } as User;
  const member = { id: 4, role: UserRole.MEMBER } as User;
  const projectOfA = { managerId: 2, manager: { id: 2 } } as unknown as Project;

  it('l’admin passe avant toutes les règles', () => {
    expect(policy.before(admin)).toBe(true);
    expect(policy.before(managerA)).toBeUndefined();
  });

  it('seul le chef accède à son projet', () => {
    expect(policy.view(managerA, projectOfA)).toBe(true);
    expect(policy.view(managerB, projectOfA)).toBe(false);
    expect(policy.update(member, projectOfA)).toBe(false);
  });

  it('seuls les MANAGER créent un projet', () => {
    expect(policy.create(managerA)).toBe(true);
    expect(policy.create(member)).toBe(false);
    expect(policy.create(null)).toBe(false);
  });

  it('personne d’autre que l’admin ne choisit un chef ni ne voit tout', () => {
    expect(policy.assignManager(managerA)).toBe(false);
    expect(policy.viewAll(managerA)).toBe(false);
  });
});