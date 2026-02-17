import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";

const validDraft = {
  profile: {
    fullName: "Jane Doe",
    dateOfBirth: "1990-05-15",
    nationality: "US",
  },
  document: {
    documentType: "PASSPORT",
    documentNumber: "P12345678",
  },
  address: {
    addressLine1: "123 Main St",
    city: "Springfield",
    country: "US",
  },
  consents: {
    termsAccepted: true,
  },
} as const;

const loginAndGetAccessToken = async (app: ReturnType<typeof createApp>): Promise<string> => {
  const response = await request(app).post("/v1/auth/login").send({
    email: "jane.doe@example.com",
    password: "password123",
  });

  expect(response.status).toBe(200);
  return response.body.session.accessToken;
};

describe("v1 API", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp();
  });

  it("Login success/failure then me endpoint works", async () => {
    const failedLogin = await request(app).post("/v1/auth/login").send({
      email: "jane.doe@example.com",
      password: "wrong-password",
    });

    expect(failedLogin.status).toBe(401);
    expect(failedLogin.body.error.code).toBe("UNAUTHORIZED");
    expect(typeof failedLogin.body.error.requestId).toBe("string");

    const accessToken = await loginAndGetAccessToken(app);

    const meResponse = await request(app)
      .get("/v1/user/me")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(meResponse.status).toBe(200);
    expect(meResponse.body.user).toEqual({
      id: "USR-001",
      email: "jane.doe@example.com",
      fullName: "Jane Doe",
    });
  });

  it("submit invalid draft and check for both high-level and nested validation", async () => {
    const accessToken = await loginAndGetAccessToken(app);

    const highLevelValidation = await request(app)
      .post("/v1/verification/submit")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("Idempotency-Key", "idem-high-level")
      .send({});

    expect(highLevelValidation.status).toBe(400);
    expect(highLevelValidation.body.error.code).toBe("VALIDATION_ERROR");
    expect(highLevelValidation.body.error.details.fieldErrors.profile).toBeDefined();
    expect(typeof highLevelValidation.body.error.requestId).toBe("string");

    const nestedValidation = await request(app)
      .post("/v1/verification/submit")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("Idempotency-Key", "idem-nested")
      .send({
        ...validDraft,
        profile: {
          ...validDraft.profile,
          fullName: "",
        },
      });

    expect(nestedValidation.status).toBe(400);
    expect(nestedValidation.body.error.code).toBe("VALIDATION_ERROR");
    expect(nestedValidation.body.error.details.fieldErrors["profile.fullName"]).toBeDefined();
  });

  it("idempotency returns same submission id", async () => {
    const accessToken = await loginAndGetAccessToken(app);

    const firstSubmit = await request(app)
      .post("/v1/verification/submit")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("Idempotency-Key", "same-key")
      .send(validDraft);

    const secondSubmit = await request(app)
      .post("/v1/verification/submit")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("Idempotency-Key", "same-key")
      .send(validDraft);

    expect(firstSubmit.status).toBe(201);
    expect(secondSubmit.status).toBe(201);
    expect(firstSubmit.body.submissionId).toBe(secondSubmit.body.submissionId);
  });

  it("Auth check for all protected endpoints", async () => {
    const meResponse = await request(app).get("/v1/user/me");
    const submitResponse = await request(app)
      .post("/v1/verification/submit")
      .set("Idempotency-Key", "no-auth")
      .send(validDraft);
    const statusResponse = await request(app).get("/v1/verification/status");

    [meResponse, submitResponse, statusResponse].forEach((response) => {
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe("UNAUTHORIZED");
      expect(typeof response.body.error.requestId).toBe("string");
    });
  });
});
