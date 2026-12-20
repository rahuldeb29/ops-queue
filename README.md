# Ops Queue

Ops Queue is a full-stack application for managing operational requests and assigning them to available agents based on their skills and remaining capacity.

The application uses a deterministic assignment algorithm to process requests in priority order while ensuring that no agent exceeds their allocated capacity.

## Tech Stack

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes
- **Database:** SQLite using `node:sqlite`
- **Validation:** Zod
- **Testing:** Vitest
- **Icons:** Lucide React

## Getting Started

### Prerequisites

- Node.js 22.18.0 (recommended)
- npm

### Installation

Clone the repository and navigate to the project directory.

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

No external database, API keys or environment variables are required.

The application automatically creates the SQLite database and initializes it using the provided `data/seed.json` file on first access.

## How It Works

### 1. Database Initialization

When the application first accesses the database, it creates the required tables and loads the agents and requests from `seed.json`.

A metadata table records whether initialization has already been completed. This prevents duplicate seed records from being inserted when the application restarts.

All newly created requests and assignment results are stored locally in SQLite.

### 2. Dashboard

The dashboard displays:

- Total number of requests.
- Assigned and unassigned request counts.
- Overall capacity utilization.
- Individual agent skills and remaining capacity.
- Request priority, required skill and effort points.
- Assigned agent and reasons for unassigned requests.

Requests can be filtered by priority and assignment status.

### 3. Creating a Request

Users can create a request by clicking the **New request** button and providing the following information:

| Field | Validation |
|---|---|
| Title | 3–120 characters |
| Priority | Integer between 1 and 3 |
| Required skill | api, ui, data or security |
| Effort points | Integer between 1 and 5 |

The backend validates the submitted data using Zod before inserting it into the database.

The request ID and creation timestamp are generated on the server. Newly created requests remain unassigned until the assignment algorithm is executed.

### 4. Running the Assignment Algorithm

Clicking **Run assignment** sends a POST request to the assignment API.

The backend retrieves all agents and requests, calculates the available capacity of each agent, executes the assignment algorithm and saves the results.

The dashboard then refreshes to display the updated assignments and remaining capacity.

## Assignment Algorithm

The assignment algorithm is implemented in `src/lib/assignment.ts`.

It follows a greedy, deterministic approach based on the specified assignment rules.

### Assignment Rules

1. Calculate each agent's remaining capacity by subtracting the effort points of their existing assignments from their total capacity.
2. Consider only requests that have not already been assigned.
3. Sort requests in ascending order by:
   - Priority.
   - Creation timestamp.
   - Request ID.
4. Find agents who possess the required skill.
5. Exclude agents who do not have sufficient remaining capacity.
6. Select the agent who would have the highest remaining capacity after assignment.
7. If multiple agents have equal remaining capacity, select the agent with the lowest ID.
8. Assign the request and deduct its effort points from the selected agent's remaining capacity.
9. Continue until all pending requests have been processed.

Existing assignments are never modified.

### Unassigned Requests

A request can remain unassigned for two reasons:

| Reason | Description |
|---|---|
| `no_matching_skill` | No agent possesses the required skill. |
| `no_capacity` | Agents with the required skill exist, but none has sufficient remaining capacity. |

Unassigned requests are retained in the queue and reconsidered during subsequent assignment runs.

### Example

Consider the following agents:

| Agent | Skills | Capacity |
|---|---|---:|
| Anika (A1) | API, UI | 4 |
| Dev (A2) | API, Data | 5 |
| Mira (A3) | UI, Data | 3 |

An incoming API request requires 3 effort points.

Both Anika and Dev have the required skill and sufficient initial capacity.

After assignment:

- Anika would have 1 remaining capacity point.
- Dev would have 2 remaining capacity points.

The algorithm therefore assigns the request to Dev.

If both agents would have the same remaining capacity, Anika would be selected because A1 comes before A2.

### Expected Results for the Original Seed Data

| Request | Assigned Agent / Reason |
|---|---|
| R101 | Dev |
| R102 | Anika |
| R103 | Mira |
| R104 | Dev |
| R105 | No matching skill |
| R106 | Insufficient capacity |
| R107 | Anika |
| R108 | Insufficient capacity |
| R109 | Dev |

After the initial assignment run:

- Total requests: 9
- Assigned requests: 6
- Unassigned requests: 3
- Total capacity: 12 points
- Used capacity: 11 points

Running the algorithm again without changing the data results in zero new assignments.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/agents` | Retrieve agents and capacity information |
| GET | `/api/requests` | Retrieve all requests and assignment details |
| POST | `/api/requests` | Create a new request |
| POST | `/api/assign` | Execute the assignment algorithm |

### GET /api/agents

Returns all agents along with their supported skills, total capacity, used capacity and remaining capacity.

Example response:

```json
[
  {
    "id": "A1",
    "name": "Anika",
    "skills": ["api", "ui"],
    "capacityPoints": 4,
    "usedCapacity": 0,
    "remainingCapacity": 4
  }
]
```

### GET /api/requests

Returns requests sorted by priority, creation timestamp and ID.

Each request includes its assigned agent ID and unassigned reason, where applicable.

### POST /api/requests

Example request body:

```json
{
  "title": "Fix authentication API",
  "priority": 1,
  "skill": "api",
  "effortPoints": 2
}
```

A successful request returns HTTP 201 with the newly created record.

Invalid input returns HTTP 400 with validation details.

### POST /api/assign

Executes the assignment algorithm and persists the results.

Example response for the original seed data:

```json
{
  "assignedCount": 6,
  "unassignedIds": [
    "R105",
    "R106",
    "R108"
  ]
}
```

## Database Design

The application uses three SQLite tables.

### Agents

| Column | Type |
|---|---|
| id | TEXT, Primary Key |
| name | TEXT |
| skills | TEXT (JSON array) |
| capacityPoints | INTEGER |

### Requests

| Column | Type |
|---|---|
| id | TEXT, Primary Key |
| title | TEXT |
| priority | INTEGER |
| createdAt | TEXT |
| skill | TEXT |
| effortPoints | INTEGER |
| assignedAgentId | TEXT, Foreign Key |
| unassignedReason | TEXT |

### Metadata

| Column | Type |
|---|---|
| key | TEXT, Primary Key |

The metadata table tracks whether the initial seed data has been inserted.

Agent capacity usage is calculated from existing request assignments instead of being stored separately. This avoids maintaining duplicate capacity values.

## Project Structure

```text
ops-queue/
├── data/
│   └── seed.json
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── agents/
│   │   │   │   └── route.ts
│   │   │   ├── requests/
│   │   │   │   └── route.ts
│   │   │   └── assign/
│   │   │       └── route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── lib/
│   │   ├── api.ts
│   │   ├── assignment.ts
│   │   ├── db.ts
│   │   ├── types.ts
│   │   └── validation.ts
│   └── tests/
│       ├── assignment.test.ts
│       └── validation.test.ts
├── vitest.config.mts
├── package.json
└── README.md
```

## Design Decisions

### Why SQLite?

SQLite was chosen because the application requires local persistent storage without external infrastructure. It keeps the setup simple and allows the evaluator to run the application without configuring a separate database server.

### Why a Greedy Assignment Algorithm?

The assignment requirements specify a fixed processing order and agent selection criteria. A greedy approach directly follows these rules and produces predictable results.

The objective is to follow the specified assignment policy rather than globally optimize the number of assigned requests.

### Separation of Business Logic

The assignment algorithm is implemented independently of the database and API routes.

It accepts agents and requests as inputs and returns the updated assignment results without modifying the original input objects.

This makes the algorithm easier to test and maintain.

### Database Transactions

Assignment operations are performed inside a SQLite transaction.

If an error occurs while saving assignment results, the transaction is rolled back to prevent partially updated data.

### Idempotency

The assignment algorithm considers only unassigned requests and accounts for capacity already consumed by existing assignments.

As a result, repeated execution does not overwrite existing assignments or deduct their capacity multiple times.

### Assumptions

- Priority 1 is the highest priority.
- Agent capacity is fixed.
- Assigned requests continue consuming capacity.
- Existing assignments cannot be changed by the automatic assignment process.
- Request timestamps are generated by the server and stored in ISO format.
- The application is intended for local usage.

## Testing

Run the automated tests using:

```bash
npm test
```

The project contains 40 automated unit tests.

| Test Suite | Tests |
|---|---:|
| Assignment algorithm | 15 |
| Request validation | 25 |
| Total | 40 |

All 40 tests passed during local development.

The tests cover:

- Successful assignment.
- Skill mismatch.
- Insufficient capacity.
- Exact capacity matching.
- Agent selection and tie-breaking.
- Priority, timestamp and ID ordering.
- Existing assignment preservation.
- Idempotency.
- Empty agent and request lists.
- Input mutation prevention.
- Invalid request data.
- Validation boundary conditions.

### Additional Checks

```bash
npm run lint
npx tsc --noEmit
```

## Production Build

```bash
npm run build
npm run start
```

The production application will be available at http://localhost:3000.

## Resetting the Database

To restore the original seed data, stop the application and delete the generated database files from the `data` directory:

- `ops-queue.db`
- `ops-queue.db-wal`,
- `ops-queue.db-shm`, 

Restart the application. The database will be recreated using the original seed file.

This operation removes locally created requests and assignment results.


## Development Time

Time spent:Around 3 Hours

