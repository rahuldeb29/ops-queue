import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import type { Agent, OpsRequest } from "./types";

const dataDir = path.join(process.cwd(), "data");

fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, "ops-queue.db"));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    skills TEXT NOT NULL,
    capacityPoints INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS requests (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    priority INTEGER NOT NULL
      CHECK(priority BETWEEN 1 AND 3),
    createdAt TEXT NOT NULL,
    skill TEXT NOT NULL
      CHECK(skill IN ('api', 'ui', 'data', 'security')),
    effortPoints INTEGER NOT NULL
      CHECK(effortPoints BETWEEN 1 AND 5),
    assignedAgentId TEXT,
    unassignedReason TEXT,
    FOREIGN KEY (assignedAgentId) REFERENCES agents(id)
  );

  CREATE TABLE IF NOT EXISTS metadata (
    key TEXT PRIMARY KEY
  );
`);

export function transaction<T>(callback: () => T): T {
  db.exec("BEGIN IMMEDIATE");

  try {
    const result = callback();

    db.exec("COMMIT");

    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function initializeDatabase() {
  transaction(() => {
    const initialized = db
      .prepare(
        `
      SELECT key FROM metadata WHERE key = ?
    `,
      )
      .get("seeded");

    if (initialized) {
      return;
    }

    const seedPath = path.join(dataDir, "seed.json");

    const seed = JSON.parse(fs.readFileSync(seedPath, "utf-8")) as {
      agents: Agent[];
      requests: OpsRequest[];
    };

    const insertAgent = db.prepare(`
      INSERT INTO agents (
        id, name, skills, capacityPoints
      )
      VALUES (?, ?, ?, ?)
    `);

    for (const agent of seed.agents) {
      insertAgent.run(
        agent.id,
        agent.name,
        JSON.stringify(agent.skills),
        agent.capacityPoints,
      );
    }

    const insertRequest = db.prepare(`
      INSERT INTO requests (
        id, title, priority, createdAt,
        skill, effortPoints
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const request of seed.requests) {
      insertRequest.run(
        request.id,
        request.title,
        request.priority,
        request.createdAt,
        request.skill,
        request.effortPoints,
      );
    }

    db.prepare(
      `
      INSERT INTO metadata (key) VALUES (?)
    `,
    ).run("seeded");

    console.log("[Database] Seed data initialized");
  });
}

initializeDatabase();

export default db;
