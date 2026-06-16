import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { SCHEMA_SQL, SEED_SQL, SCHEMA_FOR_PROMPT } from "@/lib/schema";
import initSqlJs from "sql.js";
import path from "path";
import { readFileSync } from "fs";

const SYSTEM_PROMPT = `You are a SQLite expert. Given a database schema and a plain-English question, produce a valid SQLite SELECT query.

Database schema:
${SCHEMA_FOR_PROMPT}

Rules:
- Output ONLY the raw SQL query — no markdown fences, no explanation, no trailing semicolon
- Only SELECT statements allowed (no INSERT, UPDATE, DELETE, DROP, ALTER, CREATE, etc.)
- Use only tables and columns defined in the schema above
- Use correct SQLite syntax (TEXT date comparisons work lexicographically as YYYY-MM-DD)
- For questions that cannot be answered from this schema (off-topic questions, requests to modify data, questions about other systems), respond with exactly the word: OUT_OF_SCOPE`;

// Cache the SQL.js module across warm invocations
let sqlJsPromise: ReturnType<typeof initSqlJs> | null = null;

function getSqlJs() {
  if (!sqlJsPromise) {
    // Load WASM binary from the package directory so Vercel's file tracer picks it up
    const wasmPath = path.join(
      process.cwd(),
      "node_modules",
      "sql.js",
      "dist",
      "sql-wasm.wasm"
    );
    const wasmBinary = new Uint8Array(readFileSync(wasmPath)).buffer;
    sqlJsPromise = initSqlJs({ wasmBinary });
  }
  return sqlJsPromise;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const question: string = body?.question ?? "";

  if (!question || typeof question !== "string" || question.trim().length === 0) {
    return NextResponse.json({ error: "No question provided." }, { status: 400 });
  }

  if (question.length > 500) {
    return NextResponse.json(
      { error: "Question too long (max 500 characters)." },
      { status: 400 }
    );
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  let generatedSql: string;
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      temperature: 0,
      max_tokens: 400,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: question },
      ],
    });
    generatedSql = completion.choices[0]?.message?.content?.trim() ?? "";
  } catch (err) {
    const msg = err instanceof Error ? err.message : "OpenAI request failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  if (generatedSql === "OUT_OF_SCOPE") {
    return NextResponse.json({ outOfScope: true });
  }

  // Hard safety gate: reject anything that isn't a SELECT
  if (!/^\s*SELECT\b/i.test(generatedSql)) {
    return NextResponse.json({ outOfScope: true });
  }

  try {
    const SQL = await getSqlJs();
    const db = new SQL.Database();
    db.run(SCHEMA_SQL);
    db.run(SEED_SQL);

    const results = db.exec(generatedSql);
    db.close();

    if (results.length === 0) {
      return NextResponse.json({ sql: generatedSql, columns: [], rows: [] });
    }

    const { columns, values } = results[0];
    return NextResponse.json({ sql: generatedSql, columns, rows: values });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Query execution failed.";
    return NextResponse.json(
      { error: `SQL error: ${msg}`, sql: generatedSql },
      { status: 422 }
    );
  }
}
