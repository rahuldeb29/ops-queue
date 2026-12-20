import type { Agent, OpsRequest } from "./types";
import type { CreateRequestInput } from "./validation";

export interface AgentWithCapacity extends Agent {
  usedCapacity: number;
  remainingCapacity: number;
}

export interface AssignmentSummary {
  assignedCount: number;
  unassignedIds: string[];
}

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    const details = Array.isArray(data.details)
      ? data.details.map((item: { message: string }) => item.message).join(", ")
      : "";

    throw new Error(details || data.error || "Something went wrong");
  }

  return data as T;
}

export function getAgents() {
  return fetchJSON<AgentWithCapacity[]>("/api/agents");
}

export function getRequests() {
  return fetchJSON<OpsRequest[]>("/api/requests");
}

export function createRequest(input: CreateRequestInput) {
  return fetchJSON<OpsRequest>("/api/requests", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
}

export function runAssignment() {
  return fetchJSON<AssignmentSummary>("/api/assign", {
    method: "POST",
  });
}
