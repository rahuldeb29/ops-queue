import { describe, it, expect } from "vitest";
import { createRequestSchema } from "../lib/validation";

const validRequest = {
  title: "Fix production API",
  priority: 1,
  skill: "api",
  effortPoints: 3,
};

describe("Request validation", () => {
  it("accepts a valid request", () => {
    const result = createRequestSchema.safeParse(validRequest);

    expect(result.success).toBe(true);
  });

  it("rejects titles shorter than 3 characters", () => {
    expect(
      createRequestSchema.safeParse({
        ...validRequest,
        title: "AB",
      }).success,
    ).toBe(false);
  });

  it("rejects titles longer than 120 characters", () => {
    expect(
      createRequestSchema.safeParse({
        ...validRequest,
        title: "A".repeat(121),
      }).success,
    ).toBe(false);
  });

  it("rejects whitespace-only titles", () => {
    expect(
      createRequestSchema.safeParse({
        ...validRequest,
        title: "     ",
      }).success,
    ).toBe(false);
  });

  it("trims whitespace from valid titles", () => {
    const result = createRequestSchema.parse({
      ...validRequest,
      title: "  Fix API  ",
    });

    expect(result.title).toBe("Fix API");
  });

  it.each([0, 4, -1, 1.5])("rejects invalid priority %s", (priority) => {
    expect(
      createRequestSchema.safeParse({
        ...validRequest,
        priority,
      }).success,
    ).toBe(false);
  });

  it.each([0, 6, -1, 2.5])("rejects invalid effort %s", (effortPoints) => {
    expect(
      createRequestSchema.safeParse({
        ...validRequest,
        effortPoints,
      }).success,
    ).toBe(false);
  });

  it.each(["api", "ui", "data", "security"])(
    "accepts supported skill %s",
    (skill) => {
      expect(
        createRequestSchema.safeParse({
          ...validRequest,
          skill,
        }).success,
      ).toBe(true);
    },
  );

  it("rejects unsupported skills", () => {
    expect(
      createRequestSchema.safeParse({
        ...validRequest,
        skill: "marketing",
      }).success,
    ).toBe(false);
  });

  it("rejects missing required fields", () => {
    expect(
      createRequestSchema.safeParse({
        title: "Test request",
      }).success,
    ).toBe(false);
  });

  it("rejects client-generated IDs", () => {
    expect(
      createRequestSchema.safeParse({
        ...validRequest,
        id: "R999",
      }).success,
    ).toBe(false);
  });

  it("rejects client-generated timestamps", () => {
    expect(
      createRequestSchema.safeParse({
        ...validRequest,
        createdAt: "2026-11-10T09:00:00Z",
      }).success,
    ).toBe(false);
  });

  it("rejects client-controlled assignments", () => {
    expect(
      createRequestSchema.safeParse({
        ...validRequest,
        assignedAgentId: "A1",
      }).success,
    ).toBe(false);
  });

  it("rejects numeric strings", () => {
    expect(
      createRequestSchema.safeParse({
        ...validRequest,
        priority: "1",
      }).success,
    ).toBe(false);
  });

  it("accepts minimum boundary values", () => {
    expect(
      createRequestSchema.safeParse({
        ...validRequest,
        title: "API",
        priority: 1,
        effortPoints: 1,
      }).success,
    ).toBe(true);
  });

  it("accepts maximum boundary values", () => {
    expect(
      createRequestSchema.safeParse({
        ...validRequest,
        title: "A".repeat(120),
        priority: 3,
        effortPoints: 5,
      }).success,
    ).toBe(true);
  });
});
