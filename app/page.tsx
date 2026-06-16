"use client";

import { useState } from "react";

type QueryState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; sql: string; columns: string[]; rows: (string | number | null)[][] }
  | { status: "empty"; sql: string }
  | { status: "outOfScope" }
  | { status: "error"; message: string; sql?: string };

const EXAMPLES = [
  "Show all employees and their salaries",
  "Which employees earn more than $90,000?",
  "List all active projects with their deadlines",
  "Who is working on the API v2 project?",
  "What is the total salary budget per department?",
  "Which projects are overdue?",
];

const SCHEMA_TABLES = [
  { name: "departments", cols: "id, name, budget" },
  { name: "employees", cols: "id, name, department_id, role, salary, hire_date" },
  { name: "projects", cols: "id, name, status, deadline, department_id" },
  { name: "assignments", cols: "employee_id, project_id, hours_per_week" },
];

export default function Home() {
  const [question, setQuestion] = useState("");
  const [state, setState] = useState<QueryState>({ status: "idle" });
  const [sqlOpen, setSqlOpen] = useState(true);
  const [schemaOpen, setSchemaOpen] = useState(false);

  async function runQuery(q?: string) {
    const text = (q ?? question).trim();
    if (!text) return;
    if (q) setQuestion(q);
    setState({ status: "loading" });
    setSqlOpen(true);

    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text }),
      });
      const data = await res.json();

      if (!res.ok) {
        setState({ status: "error", message: data.error ?? "Unknown error", sql: data.sql });
        return;
      }

      if (data.outOfScope) {
        setState({ status: "outOfScope" });
        return;
      }

      if (data.error) {
        setState({ status: "error", message: data.error, sql: data.sql });
        return;
      }

      if (!data.columns || data.columns.length === 0) {
        setState({ status: "empty", sql: data.sql });
        return;
      }

      setState({ status: "done", sql: data.sql, columns: data.columns, rows: data.rows ?? [] });
    } catch {
      setState({ status: "error", message: "Network error — please try again." });
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") runQuery();
  }

  const hasResult = state.status === "done" || state.status === "empty" || state.status === "error";

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 px-4 py-12">
      <div className="w-full max-w-3xl mx-auto space-y-8">

        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Ask your database anything
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-sm">
            Type a question in plain English — AI writes the SQL and runs it.
          </p>
        </div>

        {/* Input */}
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={handleKey}
              placeholder="e.g. Show me all employees in Engineering"
              className="flex-1 h-12 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 text-sm text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500"
              disabled={state.status === "loading"}
            />
            <button
              onClick={() => runQuery()}
              disabled={state.status === "loading" || question.trim().length === 0}
              className="h-12 px-6 rounded-xl bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 font-semibold text-sm transition-opacity hover:opacity-80 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {state.status === "loading" ? "Running…" : "Run Query"}
            </button>
          </div>

          {/* Example chips */}
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => runQuery(ex)}
                disabled={state.status === "loading"}
                className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-600 dark:text-zinc-400 hover:border-zinc-400 dark:hover:border-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        {/* Out-of-scope */}
        {state.status === "outOfScope" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950 p-4">
            <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
              That question is outside the scope of this database.
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
              This demo only knows about departments, employees, projects, and assignments. Try one of the example questions above.
            </p>
          </div>
        )}

        {/* SQL + Results */}
        {(state.status === "done" || state.status === "empty" || state.status === "error") && (
          <div className="space-y-4">

            {/* Generated SQL */}
            {(state.status === "done" || state.status === "empty" || (state.status === "error" && state.sql)) && (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
                <button
                  onClick={() => setSqlOpen((o) => !o)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-zinc-100 dark:bg-zinc-800 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <DatabaseIcon />
                    Generated SQL
                  </span>
                  <ChevronIcon open={sqlOpen} />
                </button>
                {sqlOpen && (
                  <pre className="px-4 py-3 text-xs font-mono text-zinc-800 dark:text-zinc-200 bg-white dark:bg-zinc-900 overflow-x-auto leading-relaxed whitespace-pre-wrap">
                    {state.status === "error" ? state.sql : state.sql}
                  </pre>
                )}
              </div>
            )}

            {/* Error */}
            {state.status === "error" && (
              <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950 p-4">
                <p className="text-sm font-medium text-red-800 dark:text-red-200">Error</p>
                <p className="text-xs text-red-700 dark:text-red-300 mt-1">{state.message}</p>
              </div>
            )}

            {/* Empty result */}
            {state.status === "empty" && (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-6 text-center">
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  The query ran successfully but returned no rows.
                </p>
              </div>
            )}

            {/* Results table */}
            {state.status === "done" && (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
                <div className="px-4 py-3 bg-zinc-100 dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700 flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                    <TableIcon />
                    Results
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {state.rows.length} {state.rows.length === 1 ? "row" : "rows"}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50">
                        {state.columns.map((col) => (
                          <th
                            key={col}
                            className="px-4 py-2.5 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide whitespace-nowrap"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-zinc-900">
                      {state.rows.map((row, i) => (
                        <tr
                          key={i}
                          className="border-b border-zinc-100 dark:border-zinc-800 last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                        >
                          {row.map((cell, j) => (
                            <td
                              key={j}
                              className="px-4 py-2.5 text-zinc-800 dark:text-zinc-200 whitespace-nowrap font-mono text-xs"
                            >
                              {cell === null ? (
                                <span className="text-zinc-400 dark:text-zinc-600 italic">null</span>
                              ) : (
                                String(cell)
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Schema reference */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
          <button
            onClick={() => setSchemaOpen((o) => !o)}
            className="w-full flex items-center justify-between px-4 py-3 bg-zinc-100 dark:bg-zinc-800 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
          >
            <span className="flex items-center gap-2">
              <SchemaIcon />
              Database Schema
            </span>
            <ChevronIcon open={schemaOpen} />
          </button>
          {schemaOpen && (
            <div className="px-4 py-4 bg-white dark:bg-zinc-900 space-y-3">
              {SCHEMA_TABLES.map((t) => (
                <div key={t.name}>
                  <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 font-mono">
                    {t.name}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono ml-2">
                    ({t.cols})
                  </span>
                </div>
              ))}
              <p className="text-xs text-zinc-400 dark:text-zinc-500 pt-1">
                Sample data: 4 departments · 8 employees · 5 projects · 9 assignments
              </p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

function DatabaseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </svg>
  );
}

function TableIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2v-4M9 21H5a2 2 0 0 1-2-2v-4m0 0h18" />
    </svg>
  );
}

function SchemaIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M17.5 17.5V21M17.5 21H21M17.5 21H14" />
      <path d="M6.5 10v4M17.5 10v3.5" />
      <path d="M6.5 14h11" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`transition-transform ${open ? "rotate-180" : ""}`}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}
