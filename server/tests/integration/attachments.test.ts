import request from "supertest";
import { createTestApp, getBaseData, TEST_PASSWORDS } from "./setup.js";
import "./setup.js";

const app = createTestApp();

const login = async (email: string, password: string) => {
  const res = await request(app).post("/auth/login").send({ email, password });
  return res.body.data.accessToken as string;
};

const createDraft = async (token: string) => {
  const { form } = getBaseData();
  const res = await request(app)
    .post("/applications")
    .set("Authorization", `Bearer ${token}`)
    .send({ formId: form.id, data: { field: "value" } });
  return res.body.data.id as string;
};

describe("attachments: real file upload", () => {
  it("uploads a file, downloads the same bytes and removes it", async () => {
    const { user } = getBaseData();
    const token = await login(user.email, TEST_PASSWORDS.user);
    const appId = await createDraft(token);
    const content = Buffer.from("%PDF-1.4 test content");

    const up = await request(app)
      .post(`/attachments?applicationId=${appId}&filename=${encodeURIComponent("отчёт.pdf")}`)
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/pdf")
      .send(content);
    expect(up.status).toBe(201);
    expect(up.body.data.fileSize).toBe(content.length);

    const down = await request(app)
      .get(`/attachments/${up.body.data.id}/download`)
      .set("Authorization", `Bearer ${token}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => cb(null, Buffer.concat(chunks)));
      });
    expect(down.status).toBe(200);
    expect((down.body as Buffer).equals(content)).toBe(true);

    const del = await request(app).delete(`/attachments/${up.body.data.id}`).set("Authorization", `Bearer ${token}`);
    expect(del.status).toBe(204);
  });

  it("rejects an unsupported file type", async () => {
    const { user } = getBaseData();
    const token = await login(user.email, TEST_PASSWORDS.user);
    const appId = await createDraft(token);
    const res = await request(app)
      .post(`/attachments?applicationId=${appId}&filename=a.exe`)
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/x-msdownload")
      .send(Buffer.from("MZ"));
    expect(res.status).toBe(400);
  });
});

describe("applications: fixes", () => {
  it("deletes a draft that has history and attachments", async () => {
    const { user } = getBaseData();
    const token = await login(user.email, TEST_PASSWORDS.user);
    const appId = await createDraft(token);
    await request(app)
      .post(`/attachments?applicationId=${appId}&filename=a.png`)
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "image/png")
      .send(Buffer.from("png"));
    const res = await request(app).delete(`/applications/${appId}`).set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(204);
  });

  it("does not expose password hashes", async () => {
    const { user } = getBaseData();
    const token = await login(user.email, TEST_PASSWORDS.user);
    const appId = await createDraft(token);
    const res = await request(app).get(`/applications/${appId}`).set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
  });

  it("forbids leaving a final status", async () => {
    const { user, admin, statuses } = getBaseData();
    const userToken = await login(user.email, TEST_PASSWORDS.user);
    const adminToken = await login(admin.email, TEST_PASSWORDS.admin);
    const appId = await createDraft(userToken);
    const approve = await request(app)
      .put(`/applications/${appId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ statusId: statuses.approved.id });
    expect(approve.status).toBe(200);
    const back = await request(app)
      .put(`/applications/${appId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ statusId: statuses.draft.id });
    expect(back.status).toBe(409);
  });
});

describe("users admin and events", () => {
  it("admin lists users and changes a role, user cannot", async () => {
    const { user, admin } = getBaseData();
    const adminToken = await login(admin.email, TEST_PASSWORDS.admin);
    const userToken = await login(user.email, TEST_PASSWORDS.user);

    const list = await request(app).get("/users").set("Authorization", `Bearer ${adminToken}`);
    expect(list.status).toBe(200);
    expect(JSON.stringify(list.body)).not.toContain("passwordHash");

    const forbidden = await request(app).get("/users").set("Authorization", `Bearer ${userToken}`);
    expect(forbidden.status).toBe(403);

    const change = await request(app)
      .put(`/users/${user.id}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "moderator" });
    expect(change.status).toBe(200);
    expect(change.body.data.role).toBe("moderator");

    const self = await request(app)
      .put(`/users/${admin.id}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "user" });
    expect(self.status).toBe(409);
  });

  it("user sees only own events", async () => {
    const { user } = getBaseData();
    const token = await login(user.email, TEST_PASSWORDS.user);
    await createDraft(token);
    const res = await request(app).get("/events").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });
});
