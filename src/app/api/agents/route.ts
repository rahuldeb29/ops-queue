import { NextResponse } from "next/server";
import db from "@/lib/db";

interface AgentRow {
  id: string;
  name: string;
  skills: string;
  capacityPoints: number;
  usedCapacity: number;
}

export async function GET() {
  try {
    const agents = db
      .prepare(
        `
      SELECT
        agents.*,
        COALESCE(
          SUM(requests.effortPoints), 0
        ) AS usedCapacity
      FROM agents
      LEFT JOIN requests
        ON requests.assignedAgentId = agents.id
      GROUP BY agents.id
      ORDER BY agents.id ASC
    `,
      )
      .all() as unknown as AgentRow[];

    return NextResponse.json(
      agents.map((agent) => ({
        ...agent,
        skills: JSON.parse(agent.skills),
        remainingCapacity: agent.capacityPoints - agent.usedCapacity,
      })),
    );
  } catch (error) {
    console.error("[Agents API]", error);

    return NextResponse.json(
      { error: "Failed to retrieve agents" },
      { status: 500 },
    );
  }
}
