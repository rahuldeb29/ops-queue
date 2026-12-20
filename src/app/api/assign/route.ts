import { NextResponse } from "next/server";
import db, { transaction } from "@/lib/db";
import { assignRequests } from "@/lib/assignment";
import type { Agent, OpsRequest } from "@/lib/types";

interface AgentRow {
  id: string;
  name: string;
  skills: string;
  capacityPoints: number;
}

export async function POST() {
  try {
    const result = transaction(() => {
      // Load agents from the database.
      const agentRows = db
        .prepare(
          `
        SELECT *
        FROM agents
        ORDER BY id ASC
      `,
        )
        .all() as unknown as AgentRow[];

      const agents: Agent[] = agentRows.map((agent) => ({
        id: agent.id,
        name: agent.name,
        skills: JSON.parse(agent.skills),
        capacityPoints: agent.capacityPoints,
      }));

      // Load all requests, including existing assignments.
      const requests = db
        .prepare(
          `
        SELECT *
        FROM requests
        ORDER BY
          priority ASC,
          createdAt ASC,
          id ASC
      `,
        )
        .all() as unknown as OpsRequest[];

      // Run the assignment algorithm.
      const assignment = assignRequests(agents, requests);

      const updateRequest = db.prepare(`
        UPDATE requests
        SET
          assignedAgentId = ?,
          unassignedReason = ?
        WHERE id = ?
          AND assignedAgentId IS NULL
      `);

      // Persist results without modifying existing assignments.
      for (const request of assignment.requests) {
        updateRequest.run(
          request.assignedAgentId,
          request.unassignedReason,
          request.id,
        );
      }

      return {
        assignedCount: assignment.assignedCount,
        unassignedIds: assignment.unassignedIds,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[Assignment API]", error);

    return NextResponse.json(
      { error: "Failed to run assignment" },
      { status: 500 },
    );
  }
}
