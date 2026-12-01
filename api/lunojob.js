import { createClient as createLibsqlClient } from "@libsql/client/web";
import { createClient as createTursoClient } from "@tursodatabase/serverless/compat";
import { handleApi, hashPassword } from "../api-handler.js";
import { schema } from "../database-schema.js";
import { presentationStatements } from "../seed/presentation.js";

const schemaStatements = schema.split(";").map((statement) => statement.trim()).filter(Boolean);
const seedApplied = "SELECT 1 FROM presentation_seed WHERE version = 1";

export async function initializeDatabase(client, seedPassword) {
  await client.batch([
    ...schemaStatements,
    "CREATE TABLE IF NOT EXISTS presentation_seed (version INTEGER PRIMARY KEY, access_file TEXT NOT NULL)",
  ], "write");
  if (!seedPassword || (await client.execute(seedApplied)).rows.length) return;

  const strongPassword = seedPassword.length >= 12 && seedPassword.length <= 128 &&
    /[A-Z]/.test(seedPassword) && /[a-z]/.test(seedPassword) &&
    /[0-9]/.test(seedPassword) && /(\W|_)/.test(seedPassword);
  if (!strongPassword) {
    throw new Error("LUNO_SEED_PASSWORD deve ter entre 12 e 128 caracteres, com maiúscula, minúscula, número e símbolo.");
  }
  const hashes = {
    recruiter_hash: hashPassword(seedPassword),
    candidate_hash: hashPassword(seedPassword),
    second_hash: hashPassword(seedPassword),
  };
  try {
    await client.batch([
      ...presentationStatements(hashes),
      "INSERT INTO presentation_seed (version, access_file) VALUES (1, '')",
    ], "write");
  } catch (error) {
    if (!(await client.execute(seedApplied)).rows.length) throw error;
  }
}

export function cloudQueries(client) {
  const execute = (sql, args) => client.execute({ sql, args });
  return {
    get: async (sql, ...args) => (await execute(sql, args)).rows[0],
    all: async (sql, ...args) => (await execute(sql, args)).rows,
    run: (sql, ...args) => execute(sql, args),
  };
}

let database;
let ready;

export function apiUrl(requestUrl) {
  const url = new URL(requestUrl, "http://localhost");
  const rewritten = url.searchParams.get("__lunoRoute");
  if (url.pathname === "/api/lunojob" && /^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(rewritten ?? "")) {
    url.pathname = `/api/${rewritten}`;
  }

  return url;
}

export default async function lunojob(req, res) {
  try {
    const url = apiUrl(req.url);
    if (!database) {
      const endpoint = process.env.TURSO_DATABASE_URL;
      const authToken = process.env.TURSO_AUTH_TOKEN;
      const engine = process.env.TURSO_ENGINE || "turso";
      if (!endpoint || !authToken) throw new Error("Defina TURSO_DATABASE_URL e TURSO_AUTH_TOKEN na Vercel.");
      if (!/^(libsql|https):\/\//.test(endpoint)) throw new Error("Use a URL de conexão do banco do Turso.");
      if (!["turso", "libsql"].includes(engine)) throw new Error("TURSO_ENGINE deve ser turso ou libsql.");
      const options = { url: endpoint.replace(/^libsql:/, "https:"), authToken };
      const client = engine === "libsql" ? createLibsqlClient(options) : createTursoClient(options);
      database = { client, queries: cloudQueries(client) };
    }
    if (!ready) {
      ready = initializeDatabase(database.client, process.env.LUNO_SEED_PASSWORD).catch((error) => {
        ready = undefined;
        throw error;
      });
    }
    await ready;
    return await handleApi(database.queries, req, res, url);
  } catch (error) {
    // Driver errors can include connection details. Log only the type or code.
    const message = error.constructor === Error && /^(Defina TURSO_|Use a URL de conexão|TURSO_ENGINE deve|LUNO_SEED_PASSWORD deve)/.test(error.message)
      ? error.message
      : error.code || error.name;
    console.error("Banco da LunoJob indisponível:", message);
    res.writeHead(503, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    return res.end(JSON.stringify({ error: "O banco da LunoJob está indisponível. Tente novamente em instantes." }));
  }
}
