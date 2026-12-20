import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import db from "@/lib/db";
import { createRequestSchema } from "@/lib/validation";
import type { OpsRequest } from "@/lib/types";

export async function GET() {
  try {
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
      .all();

    return NextResponse.json(requests);
  } catch (error) {
    console.error("[Requests GET]", error);

    return NextResponse.json(
      { error: "Failed to retrieve requests" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const result = createRequestSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  const newRequest: OpsRequest = {
    id: randomUUID(),
    title: result.data.title,
    priority: result.data.priority as 1 | 2 | 3,
    skill: result.data.skill,
    effortPoints: result.data.effortPoints,
    createdAt: new Date().toISOString(),
    assignedAgentId: null,
    unassignedReason: null,
  };

  try {
    db.prepare(
      `
      INSERT INTO requests (
        id,
        title,
        priority,
        createdAt,
        skill,
        effortPoints,
        assignedAgentId,
        unassignedReason
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    ).run(
      newRequest.id,
      newRequest.title,
      newRequest.priority,
      newRequest.createdAt,
      newRequest.skill,
      newRequest.effortPoints,
      newRequest.assignedAgentId,
      newRequest.unassignedReason,
    );

    return NextResponse.json(newRequest, { status: 201 });
  } catch (error) {
    console.error("[Requests POST]", error);

    return NextResponse.json(
      { error: "Failed to create request" },
      { status: 500 },
    );
  }
}
