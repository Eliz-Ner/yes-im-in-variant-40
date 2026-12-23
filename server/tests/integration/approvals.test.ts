import request from "supertest";
import bcrypt from "bcryptjs";
import { beforeEach } from "vitest";
import { Role } from "@prisma/client";
import { prisma } from "../../src/lib/prisma.js";
import { createTestApp, getBaseData, TEST_PASSWORDS } from "./setup.js";
import "./setup.js";

const app = createTestApp();
const MODERATOR = { email: "moderator@test.local", password: "Moder123!" };

let stages: { review: string; final: string };

const login = async (email: string, password: string) => {
  const res = await request(app).post("/auth/login").send({ email, password });
  return res.body.data.accessToken as string;
};

const createPendingApplication = async () => {
  const { user, form } = getBaseData();
  const token = await login(user.email, TEST_PASSWORDS.user);
  const created = await request(app)
    .post("/applications")
    .set("Authorization", `Bearer ${token}`)
    .send({ formId: form.id, data: { field: "value" } });
  await request(app).post(`/applications/${created.body.data.id}/submit`).set("Authorization", `Bearer ${token}`);
  return { id: created.body.data.id as string, token };
};

beforeEach(async () => {
  await prisma.user.create({
    data: {
      email: MODERATOR.email,
      username: "moderator",
      passwordHash: await bcrypt.hash(MODERATOR.password, 4),
      role: Role.moderator
    }
  });
  const review = await prisma.approvalStage.create({ data: { name: "Проверка", order: 1, approverRole: Role.moderator } });
  const final = await prisma.approvalStage.create({ data: { name: "Утверждение", order: 2, approverRole: Role.admin } });
  stages = { review: review.id, final: final.id };
});

describe("approval stages", () => {
  it("shows the first stage as current for a pending application", async () => {
    const { id, token } = await createPendingApplication();
    const res = await request(app).get(`/applications/${id}/approvals`).set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.currentStageId).toBe(stages.review);
    expect(res.body.data.canDecide).toBe(false);
  });

  it("moves the application through both stages to approved", async () => {
    const { id } = await createPendingApplication();
    const { admin, statuses } = getBaseData();
    const moderatorToken = await login(MODERATOR.email, MODERATOR.password);
    const adminToken = await login(admin.email, TEST_PASSWORDS.admin);

    const first = await request(app)
      .post(`/applications/${id}/approvals`)
      .set("Authorization", `Bearer ${moderatorToken}`)
      .send({ decision: "approved" });
    expect(first.status).toBe(201);
    expect(first.body.data.currentStageId).toBe(stages.final);

    const second = await request(app)
      .post(`/applications/${id}/approvals`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ decision: "approved", comment: "Утверждаю" });
    expect(second.status).toBe(201);

    const saved = await prisma.application.findUnique({ where: { id } });
    expect(saved?.statusId).toBe(statuses.approved.id);
  });

  it("does not let a moderator decide the administrator stage", async () => {
    const { id } = await createPendingApplication();
    const moderatorToken = await login(MODERATOR.email, MODERATOR.password);
    await request(app).post(`/applications/${id}/approvals`).set("Authorization", `Bearer ${moderatorToken}`).send({ decision: "approved" });

    const res = await request(app)
      .post(`/applications/${id}/approvals`)
      .set("Authorization", `Bearer ${moderatorToken}`)
      .send({ decision: "approved" });
    expect(res.status).toBe(403);
  });

  it("requires a reason for rejection and then rejects the application", async () => {
    const { id } = await createPendingApplication();
    const { statuses } = getBaseData();
    const moderatorToken = await login(MODERATOR.email, MODERATOR.password);

    const noReason = await request(app)
      .post(`/applications/${id}/approvals`)
      .set("Authorization", `Bearer ${moderatorToken}`)
      .send({ decision: "rejected" });
    expect(noReason.status).toBe(400);

    const res = await request(app)
      .post(`/applications/${id}/approvals`)
      .set("Authorization", `Bearer ${moderatorToken}`)
      .send({ decision: "rejected", comment: "Не хватает данных" });
    expect(res.status).toBe(201);

    const saved = await prisma.application.findUnique({ where: { id } });
    expect(saved?.statusId).toBe(statuses.rejected.id);
  });

  it("forbids a regular user from deciding", async () => {
    const { id, token } = await createPendingApplication();
    const res = await request(app)
      .post(`/applications/${id}/approvals`)
      .set("Authorization", `Bearer ${token}`)
      .send({ decision: "approved" });
    expect(res.status).toBe(403);
  });
});
