import type { Agent, OpsRequest } from "./types";

export interface AssignmentResult {
  requests: OpsRequest[];
  assignedCount: number;
  unassignedIds: string[];
}

export function assignRequests(
  agents: Agent[],
  requests: OpsRequest[],
): AssignmentResult {
  // Clone requests to avoid modifying the original input.
  const updatedRequests = requests.map((request) => ({
    ...request,
  }));

  // Track remaining capacity for every agent.
  const remainingCapacity = new Map<string, number>();

  for (const agent of agents) {
    remainingCapacity.set(agent.id, agent.capacityPoints);
  }

  // Deduct capacity consumed by existing assignments.
  for (const request of updatedRequests) {
    if (request.assignedAgentId !== null) {
      const remaining = remainingCapacity.get(request.assignedAgentId);

      if (remaining !== undefined) {
        remainingCapacity.set(
          request.assignedAgentId,
          remaining - request.effortPoints,
        );
      }
    }
  }

  // Process only unassigned requests.
  const pendingRequests = updatedRequests
    .filter((request) => request.assignedAgentId === null)
    .sort((a, b) => {
      return (
        a.priority - b.priority ||
        Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
        a.id.localeCompare(b.id)
      );
    });

  let assignedCount = 0;

  for (const request of pendingRequests) {
    // Find agents with the required skill.
    const matchingAgents = agents.filter((agent) =>
      agent.skills.includes(request.skill),
    );

    if (matchingAgents.length === 0) {
      request.unassignedReason = "no_matching_skill";
      continue;
    }

    // Find agents with sufficient remaining capacity.
    const eligibleAgents = matchingAgents.filter(
      (agent) => (remainingCapacity.get(agent.id) ?? 0) >= request.effortPoints,
    );

    if (eligibleAgents.length === 0) {
      request.unassignedReason = "no_capacity";
      continue;
    }

    // Rank agents by remaining capacity after assignment.
    // Break ties using the agent ID.
    eligibleAgents.sort((a, b) => {
      const remainingA =
        (remainingCapacity.get(a.id) ?? 0) - request.effortPoints;

      const remainingB =
        (remainingCapacity.get(b.id) ?? 0) - request.effortPoints;

      return remainingB - remainingA || a.id.localeCompare(b.id);
    });

    const selectedAgent = eligibleAgents[0];

    // Assign the request.
    request.assignedAgentId = selectedAgent.id;
    request.unassignedReason = null;

    // Update remaining capacity.
    remainingCapacity.set(
      selectedAgent.id,
      (remainingCapacity.get(selectedAgent.id) ?? 0) - request.effortPoints,
    );

    assignedCount++;
  }

  return {
    requests: updatedRequests,
    assignedCount,
    unassignedIds: updatedRequests
      .filter((request) => request.assignedAgentId === null)
      .map((request) => request.id),
  };
}
