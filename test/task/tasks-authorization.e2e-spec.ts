import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { Repository, In } from "typeorm";
import { AppModule } from "../../src/app.module";
import { setupApp } from "../../src/app.setup";
import { Project } from "../../src/projects/entities/project.entity";
import { ProjectMember } from "../../src/projects/entities/project-member.entity";
import { User, UserRole } from "../../src/users/entities/user.entity";
import { createUser, loginAs } from "../helpers/users";
import * as request from 'supertest';

/*
>> npm run test:e2e -- task/tasks-authorization
*/

type Agent = ReturnType<typeof request.agent>;

describe('Tâches : autorisation', () => {
  let app: INestApplication;
  let projectRepo: Repository<Project>;
  let projectMemberRepo: Repository<ProjectMember>;
  let userRepo: Repository<User>;
  let users: User[];
  let admin: Agent, managerA: Agent, managerB: Agent, memberA: Agent, memberB: Agent;
  let managerAUser: User, memberAUser: User, memberBUser: User;
  let projectAId: number, projectBId: number;
  let taskId: number; // projet de managerA, assignée à memberA

  const api = '/api/v1/tasks';
  const base = `Tache-${Date.now()}`;
  let counter = 0;
  const title = (p = base) => `${p}-${++counter}`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    projectRepo = app.get(getRepositoryToken(Project));
    projectMemberRepo = app.get(getRepositoryToken(ProjectMember));
    userRepo = app.get(getRepositoryToken(User));

    const [uAdmin, uMgrA, uMgrB, uMemA, uMemB] = await Promise.all([
      createUser(app, UserRole.ADMIN, 'admin'),
      createUser(app, UserRole.MANAGER, 'mgr-a'),
      createUser(app, UserRole.MANAGER, 'mgr-b'),
      createUser(app, UserRole.MEMBER, 'mem-a'),
      createUser(app, UserRole.MEMBER, 'mem-b'),
    ]);
    users = [uAdmin, uMgrA, uMgrB, uMemA, uMemB];
    managerAUser = uMgrA;
    memberAUser = uMemA;
    memberBUser = uMemB;
    [admin, managerA, managerB, memberA, memberB] = await Promise.all(users.map((u) => loginAs(app, u)));

    const pA = await managerA.post('/api/v1/projects').send({ name: title('Projet') }).expect(201);
    const pB = await managerB.post('/api/v1/projects').send({ name: title('Projet') }).expect(201);
    projectAId = pA.body.id;
    projectBId = pB.body.id;

    const t = await managerA.post(api)
      .send({ title: title(), project_id: projectAId, owner_id: Number(memberAUser.id) })
      .expect(201);
    taskId = t.body.id;
  });

  afterAll(async () => {
    // les projets d'abord (leurs tâches partent en cascade, le chef est protégé par RESTRICT), puis les utilisateurs
    await projectRepo.delete({ manager: { id: In(users.map((u) => u.id)) } });
    await userRepo.delete({ id: In(users.map((u) => u.id)) });
    await app.close();
  });

  // --- création ---

  it('un MEMBER ne peut pas créer de tâche', () =>
    memberA.post(api)
      .send({ title: title(), project_id: projectAId, owner_id: Number(memberAUser.id) }).expect(403));

  it('un MANAGER crée une tâche dans son projet pour un MEMBER', async () => {
    const res = await managerA.post(api)
      .send({ title: title(), project_id: projectAId, owner_id: Number(memberAUser.id) }).expect(201);
    expect(Number(res.body.owner.id)).toBe(Number(memberAUser.id));
  });

  it("un MANAGER ne crée pas dans le projet d'un autre", () =>
    managerA.post(api)
      .send({ title: title(), project_id: projectBId, owner_id: Number(memberAUser.id) }).expect(404));

  it("l'assigné doit être un MEMBER", () =>
    managerA.post(api)
      .send({ title: title(), project_id: projectAId, owner_id: Number(managerAUser.id) }).expect(400));

  it('le titre est unique par projet, pas globalement', async () => {
    const t = title();
    await managerA.post(api).send({ title: t, project_id: projectAId, owner_id: Number(memberAUser.id) }).expect(201);
    await managerA.post(api).send({ title: t, project_id: projectAId, owner_id: Number(memberAUser.id) }).expect(409);
    await managerB.post(api).send({ title: t, project_id: projectBId, owner_id: Number(memberAUser.id) }).expect(201);
  });

  it("l'admin désigne un projet et un MEMBER", async () => {
    await admin.post(api)
      .send({ title: title(), project_id: projectBId, owner_id: Number(memberBUser.id) }).expect(201);
    await admin.post(api)
      .send({ title: title(), project_id: projectBId, owner_id: Number(managerAUser.id) }).expect(400);
  });

  // --- lecture ---

  it('un MEMBER ne voit que ses tâches', async () => {
    const res = await memberA.get(api).expect(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((t: any) => Number(t.owner?.id) === Number(memberAUser.id))).toBe(true);
  });

  it('un MANAGER ne voit que les tâches de ses projets', async () => {
    const res = await managerA.get(api).expect(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((t: any) => Number(t.project.id) === Number(projectAId))).toBe(true);
  });

  it('les autres ne voient pas la tâche, le chef, le MEMBER et l’admin oui', async () => {
    await managerA.get(`${api}/${taskId}`).expect(200);
    await memberA.get(`${api}/${taskId}`).expect(200);
    await admin.get(`${api}/${taskId}`).expect(200);
    await managerB.get(`${api}/${taskId}`).expect(404);
    await memberB.get(`${api}/${taskId}`).expect(404);
  });

  it("l'admin voit les tâches de tous les projets", async () => {
    const res = await admin.get(api).expect(200);
    const projectIds = res.body.map((t: any) => Number(t.project.id));
    expect(projectIds).toContain(Number(projectAId));
    expect(projectIds).toContain(Number(projectBId));
  });

  // --- modification ---

  it("un MEMBER modifie le statut de sa tâche", async () => {
    const res = await memberA.patch(`${api}/${taskId}`).send({ status: 'DONE' }).expect(200);
    expect(res.body.status).toBe('DONE');
  });

  it('un MEMBER ne change ni le titre, ni l’assigné, ni le projet', async () => {
    await memberA.patch(`${api}/${taskId}`).send({ title: title() }).expect(400);
    await memberA.patch(`${api}/${taskId}`).send({ owner_id: Number(memberBUser.id) }).expect(400);
    await memberA.patch(`${api}/${taskId}`).send({ project_id: Number(projectAId) }).expect(400);
  });

  it("un MEMBER ne modifie pas la tâche d'un autre", () =>
    memberB.patch(`${api}/${taskId}`).send({ status: 'TODO' }).expect(404));

  it("un MANAGER ne modifie pas la tâche d'un autre", () =>
    managerB.patch(`${api}/${taskId}`).send({ status: 'TODO' }).expect(404));

  it('le chef du projet réattribue la tâche, mais seulement à un MEMBER', async () => {
    expect(
      await projectMemberRepo.existsBy({
        project: { id: projectAId },
        user: { id: memberBUser.id },
      }),
    ).toBe(false);
    const res = await managerA.patch(`${api}/${taskId}`).send({ owner_id: Number(memberBUser.id) }).expect(200);
    expect(Number(res.body.owner.id)).toBe(Number(memberBUser.id));
    expect(
      await projectMemberRepo.existsBy({
        project: { id: projectAId },
        user: { id: memberBUser.id },
      }),
    ).toBe(true);
    await managerA.patch(`${api}/${taskId}`).send({ owner_id: Number(managerAUser.id) }).expect(400);
    await managerA.patch(`${api}/${taskId}`).send({ owner_id: Number(memberAUser.id) }).expect(200); // remise en état
  });

  it("un MANAGER ne déplace pas une tâche vers le projet d'un autre", () =>
    managerA.patch(`${api}/${taskId}`).send({ project_id: Number(projectBId) }).expect(404));

  // --- tâche non attribuée ---

  it("une tâche dont l'assigné est supprimé reste visible du chef et de l'admin seulement", async () => {
    const orphan = await createUser(app, UserRole.MEMBER, 'orphan');
    const orphanAgent = await loginAs(app, orphan);
    const created = await managerA.post(api)
      .send({ title: title(), project_id: projectAId, owner_id: Number(orphan.id) }).expect(201);
    const id = created.body.id;

    await userRepo.delete({ id: orphan.id });

    const asManager = await managerA.get(`${api}/${id}`).expect(200);
    expect(asManager.body.owner).toBeNull();
    await admin.get(`${api}/${id}`).expect(200);
    await memberA.get(`${api}/${id}`).expect(404);
    await orphanAgent.get(`${api}/${id}`).expect(401);   // session encore ouverte ou refusée : voir note ci-dessous
  });

  // --- suppression ---

  it("un MEMBER ne supprime pas, ni un autre MANAGER", async () => {
    await memberA.delete(`${api}/${taskId}`).expect(404);
    await managerB.delete(`${api}/${taskId}`).expect(404);
    await managerA.get(`${api}/${taskId}`).expect(200); // toujours là
  });

  it('le chef du projet supprime sa tâche', async () => {
    const t = await managerA.post(api)
      .send({ title: title(), project_id: projectAId, owner_id: Number(memberAUser.id) }).expect(201);
    await managerA.delete(`${api}/${t.body.id}`).expect(204);
    await managerA.get(`${api}/${t.body.id}`).expect(404);
  });
});