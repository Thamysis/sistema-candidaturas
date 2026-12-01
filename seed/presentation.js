import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";

const accounts = [
  { key: "recruiter", role: "Recrutadora", name: "Marina Vale", email: "recrutadora@lunojob.example" },
  { key: "candidate", role: "Candidata para apresentar", name: "Clara Luz", email: "candidata@lunojob.example" },
  { key: "second", role: "Segunda pessoa candidata", name: "Rafael Couto", email: "candidato@lunojob.example" },
];

const sql = readFileSync(new URL("presentation.sql", import.meta.url), "utf8");
const [seedAccounts, seedJobs, seedApplications] = sql.trim().split(/;\s*(?:\r?\n|$)/u).filter(Boolean);

export function presentationStatements(hashes) {
  return [
    { sql: seedAccounts, args: hashes },
    { sql: seedJobs, args: [] },
    { sql: seedApplications, args: [] },
  ];
}

export function seedPresentation(db, databasePath, hashPassword) {
  if (databasePath === ":memory:") throw new Error("Use um arquivo SQLite para preservar a carga da apresentação.");
  const folder = path.dirname(path.resolve(databasePath));
  let createdFile;

  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS presentation_seed (
      version INTEGER PRIMARY KEY,
      access_file TEXT NOT NULL
    )`);
    const previous = db.prepare("SELECT access_file FROM presentation_seed WHERE version = 1").get();
    if (previous) {
      db.exec("COMMIT");
      const accessPath = path.join(folder, previous.access_file);
      console.log("A carga de apresentação já foi aplicada. Nenhum registro foi alterado.");
      console.log(existsSync(accessPath) ? `Acessos fictícios em: ${accessPath}` : "O arquivo local de acessos fictícios está ausente.");
      return;
    }

    const reservedEmail = db.prepare("SELECT 1 FROM users WHERE email = ?");
    if (accounts.some(({ email }) => reservedEmail.get(email))) {
      throw new Error("Há uma conta com um dos endereços reservados para a apresentação. Nenhum registro foi alterado.");
    }

    const hashes = {};
    const access = accounts.map(({ key, role, name, email }) => {
      const password = `Demo!7${randomBytes(15).toString("base64url")}`;
      hashes[`${key}_hash`] = hashPassword(password);
      return `${role}: ${name}\nE-mail: ${email}\nSenha temporária: ${password}`;
    });
    for (const { sql, args } of presentationStatements(hashes)) {
      if (Array.isArray(args)) db.prepare(sql).run(...args);
      else db.prepare(sql).run(args);
    }

    const basename = path.basename(databasePath, path.extname(databasePath));
    const filename = `${basename}-acesso-apresentacao-${randomBytes(5).toString("hex")}.txt`;
    const accessPath = path.join(folder, filename);
    writeFileSync(accessPath, ["Acessos fictícios da LunoJob", ...access,
      "Para a apresentação, entre como Clara Luz e candidate-se à vaga Assistente de atendimento em biblioteca.",
      "Na conta de Marina Vale, abra as candidaturas dessa vaga para acompanhar o envio.",
    ].join("\n\n") + "\n", { encoding: "utf8", mode: 0o600, flag: "wx" });
    createdFile = accessPath;
    db.prepare("INSERT INTO presentation_seed (version, access_file) VALUES (1, ?)").run(filename);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    if (createdFile) unlinkSync(createdFile);
    throw error;
  }

  console.log("Carga concluída: 3 contas fictícias, 3 vagas abertas e 2 candidaturas.");
  console.log(`Acessos fictícios em: ${createdFile}`);
}
