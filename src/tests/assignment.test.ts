import { describe, it, expect } from "vitest";
import { assignRequests } from "../lib/assignment";
import type { Agent, OpsRequest } from "../lib/types";

function makeAgent(overrides: Partial<Agent> = {}): Agent {
  return {
    id: "A1",
    name: "Test Agent",
    skills: ["api"],
    capacityPoints: 5,
    ...overrides,
  };
}

function makeRequest(overrides: Partial<OpsRequest> = {}): OpsRequest {
  return {
    id: "R1",
    title: "Test request",
    priority: 1,
    createdAt: "2026-11-10T09:00:00Z",
    skill: "api",
    effortPoints: 2,
    assignedAgentId: null,
    unassignedReason: null,
    ...overrides,
  };
}

describe("Assignment algorithm", () => {
  it("assigns a request to an eligible agent", () => {
    const result = assignRequests([makeAgent()], [makeRequest()]);

    expect(result.assignedCount).toBe(1);
    expect(result.requests[0].assignedAgentId).toBe("A1");
    expect(result.requests[0].unassignedReason).toBeNull();
    expect(result.unassignedIds).toEqual([]);
  });

  it("rejects requests with no matching skill", () => {
    const result = assignRequests(
      [makeAgent()],
      [makeRequest({ skill: "security" })],
    );

    expect(result.assignedCount).toBe(0);
    expect(result.requests[0].assignedAgentId).toBeNull();

    expect(result.requests[0].unassignedReason).toBe("no_matching_skill");

    expect(result.unassignedIds).toEqual(["R1"]);
  });

  it("rejects requests with insufficient capacity", () => {
    const result = assignRequests(
      [makeAgent({ capacityPoints: 1 })],
      [makeRequest({ effortPoints: 3 })],
    );

    expect(result.assignedCount).toBe(0);

    expect(result.requests[0].unassignedReason).toBe("no_capacity");
  });

  it("allows assignment when capacity exactly matches effort", () => {
    const result = assignRequests(
      [makeAgent({ capacityPoints: 2 })],
      [makeRequest({ effortPoints: 2 })],
    );

    expect(result.assignedCount).toBe(1);
    expect(result.requests[0].assignedAgentId).toBe("A1");
  });

  it("chooses the agent with the highest remaining capacity", () => {
    const result = assignRequests(
      [
        makeAgent({
          id: "A1",
          capacityPoints: 3,
        }),
        makeAgent({
          id: "A2",
          capacityPoints: 5,
        }),
      ],
      [makeRequest()],
    );

    expect(result.requests[0].assignedAgentId).toBe("A2");
  });

  it("breaks capacity ties using the lowest agent ID", () => {
    const result = assignRequests(
      [makeAgent({ id: "A2" }), makeAgent({ id: "A1" })],
      [makeRequest()],
    );

    expect(result.requests[0].assignedAgentId).toBe("A1");
  });

  it("processes higher priority requests first", () => {
    const result = assignRequests(
      [makeAgent({ capacityPoints: 2 })],
      [
        makeRequest({
          id: "R1",
          priority: 3,
        }),
        makeRequest({
          id: "R2",
          priority: 1,
        }),
      ],
    );

    expect(result.requests.find((r) => r.id === "R2")?.assignedAgentId).toBe(
      "A1",
    );

    expect(result.requests.find((r) => r.id === "R1")?.unassignedReason).toBe(
      "no_capacity",
    );
  });

  it("processes older requests first when priorities match", () => {
    const result = assignRequests(
      [makeAgent({ capacityPoints: 2 })],
      [
        makeRequest({
          id: "R1",
          createdAt: "2026-11-10T10:00:00Z",
        }),
        makeRequest({
          id: "R2",
          createdAt: "2026-11-10T09:00:00Z",
        }),
      ],
    );

    expect(result.requests.find((r) => r.id === "R2")?.assignedAgentId).toBe(
      "A1",
    );
  });

  it("uses request ID when priority and timestamp match", () => {
    const result = assignRequests(
      [makeAgent({ capacityPoints: 2 })],
      [makeRequest({ id: "R2" }), makeRequest({ id: "R1" })],
    );

    expect(result.requests.find((r) => r.id === "R1")?.assignedAgentId).toBe(
      "A1",
    );
  });

  it("accounts for existing assignments", () => {
    const result = assignRequests(
      [makeAgent({ capacityPoints: 5 })],
      [
        makeRequest({
          id: "R1",
          effortPoints: 4,
          assignedAgentId: "A1",
        }),
        makeRequest({
          id: "R2",
          effortPoints: 2,
        }),
      ],
    );

    expect(result.assignedCount).toBe(0);
    expect(result.requests[0].assignedAgentId).toBe("A1");

    expect(result.requests[1].unassignedReason).toBe("no_capacity");
  });

  it("does not modify existing assignments", () => {
    const existing = makeRequest({
      assignedAgentId: "A2",
    });

    const result = assignRequests(
      [makeAgent({ id: "A1" }), makeAgent({ id: "A2" })],
      [existing],
    );

    expect(result.requests[0]).toEqual(existing);
    expect(result.assignedCount).toBe(0);
  });

  it("is idempotent when executed repeatedly", () => {
    const agents = [makeAgent({ capacityPoints: 3 })];

    const requests = [makeRequest({ id: "R1" }), makeRequest({ id: "R2" })];

    const firstRun = assignRequests(agents, requests);

    const secondRun = assignRequests(agents, firstRun.requests);

    expect(firstRun.assignedCount).toBe(1);
    expect(secondRun.assignedCount).toBe(0);

    expect(secondRun.requests).toEqual(firstRun.requests);

    expect(secondRun.unassignedIds).toEqual(firstRun.unassignedIds);
  });

  it("does not mutate the original input", () => {
    const agents = [makeAgent()];
    const requests = [makeRequest()];

    const originalAgents = structuredClone(agents);
    const originalRequests = structuredClone(requests);

    assignRequests(agents, requests);

    expect(agents).toEqual(originalAgents);
    expect(requests).toEqual(originalRequests);
  });

  it("handles an empty request queue", () => {
    const result = assignRequests([makeAgent()], []);

    expect(result.assignedCount).toBe(0);
    expect(result.requests).toEqual([]);
    expect(result.unassignedIds).toEqual([]);
  });

  it("handles an empty agent list", () => {
    const result = assignRequests([], [makeRequest()]);

    expect(result.assignedCount).toBe(0);

    expect(result.requests[0].unassignedReason).toBe("no_matching_skill");
  });
});
