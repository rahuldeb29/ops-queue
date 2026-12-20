"use client";

import { useEffect, useState } from "react";
import {
  Layers3,
  Inbox,
  CheckCircle2,
  Clock3,
  Activity,
  Plus,
  Play,
  Loader2,
  X,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import {
  getAgents,
  getRequests,
  createRequest,
  runAssignment,
} from "@/lib/api";

import type { AgentWithCapacity } from "@/lib/api";
import type { OpsRequest, Skill } from "@/lib/types";

const initialForm = {
  title: "",
  priority: 2,
  skill: "api" as Skill,
  effortPoints: 1,
};

const reasonLabels = {
  no_matching_skill: "No matching skill",
  no_capacity: "Insufficient capacity",
};

export default function Home() {
  const [agents, setAgents] = useState<AgentWithCapacity[]>([]);

  const [requests, setRequests] = useState<OpsRequest[]>([]);

  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [creating, setCreating] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [priorityFilter, setPriorityFilter] = useState("all");

  const [statusFilter, setStatusFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [formError, setFormError] = useState("");

  async function loadData() {
    const [agentData, requestData] = await Promise.all([
      getAgents(),
      getRequests(),
    ]);

    setAgents(agentData);
    setRequests(requestData);
  }

  async function refreshData() {
    setLoading(true);
    setError("");

    try {
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshData();
  }, []);

  async function handleAssignment() {
    setAssigning(true);
    setError("");
    setSuccess("");

    try {
      const result = await runAssignment();

      await loadData();

      setSuccess(
        `${result.assignedCount} newly assigned. ` +
          `${result.unassignedIds.length} requests remain unassigned.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Assignment failed");
    } finally {
      setAssigning(false);
    }
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setCreating(true);
    setFormError("");
    setSuccess("");

    try {
      await createRequest(form);

      setShowModal(false);
      setForm(initialForm);
      setSuccess("Request created successfully.");

      try {
        await loadData();
      } catch {
        setError("Request was created, but refreshing failed.");
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to create request",
      );
    } finally {
      setCreating(false);
    }
  }

  const assignedCount = requests.filter(
    (request) => request.assignedAgentId !== null,
  ).length;

  const unassignedCount = requests.length - assignedCount;

  const totalCapacity = agents.reduce(
    (sum, agent) => sum + agent.capacityPoints,
    0,
  );

  const usedCapacity = agents.reduce(
    (sum, agent) => sum + agent.usedCapacity,
    0,
  );

  const capacityPercentage = totalCapacity
    ? Math.round((usedCapacity / totalCapacity) * 100)
    : 0;

  const filteredRequests = requests.filter((request) => {
    const matchesPriority =
      priorityFilter === "all" || String(request.priority) === priorityFilter;

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "assigned" && request.assignedAgentId !== null) ||
      (statusFilter === "unassigned" && request.assignedAgentId === null);

    return matchesPriority && matchesStatus;
  });

  const stats = [
    {
      label: "Total requests",
      value: requests.length,
      icon: Inbox,
      color: "text-slate-600",
      background: "bg-slate-100",
    },
    {
      label: "Assigned",
      value: assignedCount,
      icon: CheckCircle2,
      color: "text-emerald-600",
      background: "bg-emerald-50",
    },
    {
      label: "Unassigned",
      value: unassignedCount,
      icon: Clock3,
      color: "text-amber-600",
      background: "bg-amber-50",
    },
    {
      label: "Capacity used",
      value: `${capacityPercentage}%`,
      icon: Activity,
      color: "text-blue-600",
      background: "bg-blue-50",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-slate-900 p-2.5 text-white">
              <Layers3 size={22} />
            </div>

            <div>
              <h1 className="text-lg font-bold">Ops Queue</h1>
              <p className="text-xs text-slate-500">Operations management</p>
            </div>
          </div>

          <button
            onClick={refreshData}
            disabled={loading || assigning || creating}
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-8">
        {/* Page heading */}
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage incoming requests and agent workloads.
          </p>
        </div>

        {/* Feedback */}
        {error && (
          <div
            role="alert"
            className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={18} />
            {error}
            <button
              aria-label="Dismiss error"
              onClick={() => setError("")}
              className="ml-auto"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <CheckCircle2 size={18} />
            {success}
            <button
              aria-label="Dismiss notification"
              onClick={() => setSuccess("")}
              className="ml-auto"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-24 text-slate-500">
            <Loader2 className="animate-spin" />
            Loading dashboard...
          </div>
        ) : (
          <>
            {/* Statistics */}
            <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-500">
                      {stat.label}
                    </p>

                    <div
                      className={`rounded-lg p-2 ${stat.background} ${stat.color}`}
                    >
                      <stat.icon size={18} />
                    </div>
                  </div>

                  <p className="mt-4 text-3xl font-semibold tracking-tight">
                    {stat.value}
                  </p>
                </div>
              ))}
            </section>

            {/* Agent capacity */}
            <section>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Agent capacity</h2>
                <p className="text-sm text-slate-500">
                  Current workload across all agents.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {agents.map((agent) => (
                  <div
                    key={agent.id}
                    className="rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 font-semibold">
                        {agent.name.charAt(0)}
                      </div>

                      <div>
                        <p className="font-semibold">{agent.name}</p>
                        <p className="text-xs text-slate-500">{agent.id}</p>
                      </div>

                      <span className="ml-auto text-sm font-medium">
                        {agent.usedCapacity}/{agent.capacityPoints}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {agent.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium uppercase text-slate-600"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>

                    <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          agent.remainingCapacity === 0
                            ? "bg-slate-500"
                            : "bg-blue-600"
                        }`}
                        style={{
                          width: `${
                            agent.capacityPoints
                              ? Math.min(
                                  100,
                                  (agent.usedCapacity / agent.capacityPoints) *
                                    100,
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>

                    <p className="mt-2 text-xs text-slate-500">
                      {agent.remainingCapacity} capacity points remaining
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Request queue */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 p-5">
                <div>
                  <h2 className="text-lg font-semibold">Request queue</h2>
                  <p className="text-sm text-slate-500">
                    Review and assign incoming requests.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleAssignment}
                    disabled={assigning || creating}
                    className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                  >
                    {assigning ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Play size={16} />
                    )}

                    {assigning ? "Assigning..." : "Run assignment"}
                  </button>

                  <button
                    disabled={assigning}
                    onClick={() => {
                      setForm(initialForm);
                      setFormError("");
                      setShowModal(true);
                    }}
                    className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                  >
                    <Plus size={16} />
                    New request
                  </button>
                </div>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
                <select
                  aria-label="Filter by priority"
                  value={priorityFilter}
                  onChange={(event) => setPriorityFilter(event.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="all">All priorities</option>
                  <option value="1">P1 — High</option>
                  <option value="2">P2 — Medium</option>
                  <option value="3">P3 — Low</option>
                </select>

                <select
                  aria-label="Filter by assignment status"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="all">All statuses</option>
                  <option value="assigned">Assigned</option>
                  <option value="unassigned">Unassigned</option>
                </select>

                <span className="ml-auto text-sm text-slate-500">
                  {filteredRequests.length} requests
                </span>
              </div>

              {/* Requests table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      {[
                        "Request",
                        "Priority",
                        "Skill",
                        "Effort",
                        "Assigned agent",
                        "Status / Reason",
                      ].map((heading) => (
                        <th key={heading} className="px-5 py-3 font-medium">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredRequests.map((request) => {
                      const agent = agents.find(
                        (item) => item.id === request.assignedAgentId,
                      );

                      return (
                        <tr key={request.id} className="hover:bg-slate-50">
                          <td className="px-5 py-4">
                            <p className="font-medium">{request.title}</p>
                            <p
                              title={request.id}
                              className="mt-1 text-xs text-slate-400"
                            >
                              {request.id.length > 12
                                ? `${request.id.slice(0, 8)}...`
                                : request.id}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-md px-2 py-1 text-xs font-medium ${
                                request.priority === 1
                                  ? "bg-red-50 text-red-700"
                                  : request.priority === 2
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              P{request.priority}
                            </span>
                          </td>

                          <td className="px-5 py-4 uppercase text-slate-600">
                            {request.skill}
                          </td>

                          <td className="px-5 py-4">
                            {request.effortPoints} pts
                          </td>

                          <td className="px-5 py-4">
                            {agent?.name ?? request.assignedAgentId ?? "—"}
                          </td>

                          <td className="px-5 py-4">
                            {request.assignedAgentId ? (
                              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                                <CheckCircle2 size={15} />
                                Assigned
                              </span>
                            ) : (
                              <div>
                                <span className="inline-flex items-center gap-1.5 text-amber-700">
                                  <Clock3 size={15} />
                                  Unassigned
                                </span>

                                <p className="mt-1 text-xs text-slate-500">
                                  {request.unassignedReason
                                    ? reasonLabels[request.unassignedReason]
                                    : "Awaiting assignment"}
                                </p>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}

                    {filteredRequests.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-16 text-center text-slate-500"
                        >
                          No requests match your filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500">
                Showing {filteredRequests.length} of {requests.length} requests
              </div>
            </section>
          </>
        )}
      </main>

      {/* Create request modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 id="modal-title" className="text-xl font-semibold">
                  Create request
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Add a new request to the operations queue.
                </p>
              </div>

              <button
                aria-label="Close modal"
                disabled={creating}
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-5">
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="title"
                  className="mb-2 block text-sm font-medium"
                >
                  Request title
                </label>

                <input
                  id="title"
                  autoFocus
                  required
                  minLength={3}
                  maxLength={120}
                  value={form.title}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      title: event.target.value,
                    })
                  }
                  placeholder="e.g. Fix authentication API"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="priority"
                    className="mb-2 block text-sm font-medium"
                  >
                    Priority
                  </label>

                  <select
                    id="priority"
                    value={form.priority}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        priority: Number(event.target.value),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value={1}>P1 — High</option>
                    <option value={2}>P2 — Medium</option>
                    <option value={3}>P3 — Low</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="skill"
                    className="mb-2 block text-sm font-medium"
                  >
                    Required skill
                  </label>

                  <select
                    id="skill"
                    value={form.skill}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        skill: event.target.value as Skill,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="api">API</option>
                    <option value="ui">UI</option>
                    <option value="data">Data</option>
                    <option value="security">Security</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="effort"
                  className="mb-2 block text-sm font-medium"
                >
                  Effort points
                </label>

                <select
                  id="effort"
                  value={form.effortPoints}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      effortPoints: Number(event.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                >
                  {[1, 2, 3, 4, 5].map((point) => (
                    <option key={point} value={point}>
                      {point} {point === 1 ? "point" : "points"}
                    </option>
                  ))}
                </select>

                <p className="mt-2 text-xs text-slate-500">
                  Estimated agent capacity required.
                </p>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creating}
                  className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                >
                  {creating && <Loader2 size={16} className="animate-spin" />}

                  {creating ? "Creating..." : "Create request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
