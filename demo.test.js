import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createDemo } from "./demo.js";

function fixture() {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key),
    setItem: (key, value) => values.set(key, value),
  };
  const demo = createDemo(storage);
  const send = (path, body, method = "POST") => demo.api(path, { method, body: JSON.stringify(body) });
  return { demo, send, storage, values };
}

const candidate = { email: "candidata@lunojob.example", password: "LunoJob#2026" };
const recruiter = { email: "recrutadora@lunojob.example", password: "LunoJob#2026" };

test("visitante lê vagas, e o login exige a combinação fictícia do README", async () => {
  const { demo, send } = fixture();
  const readme = await readFile(new URL("README.md", import.meta.url), "utf8");
  assert.ok(readme.includes(candidate.email) && readme.includes(candidate.password));
  const { jobs } = await demo.api("/jobs");
  assert.equal(jobs.length, 20);
  assert.equal(new Set(jobs.map((job) => job.title)).size, 20);
  assert.ok(jobs.every((job) => job.description && job.requirements && job.accessibility));
  const remote = await demo.api("/jobs?location=Campinas&workplace=Remoto");
  assert.ok(remote.jobs.length > 1 && remote.jobs.every((job) => job.workplace === "Remoto" && job.location === "Campinas, SP"));
  const { job } = await demo.api("/jobs/1");
  assert.equal(job.image, "biblioteca");
  await assert.rejects(demo.api("/applications"), { status: 401 });
  await assert.rejects(send("/login", { ...candidate, password: "SenhaErrada#1" }), { status: 401 });
  await assert.rejects(send("/login", { ...candidate, email: "outro@example.test" }), { status: 401 });
  assert.equal((await demo.api("/me")).user, null);
  assert.equal((await send("/login", candidate)).user.role, "candidate");
  assert.equal((await demo.api("/applications")).applications[0].status, "reviewing");
});

test("cadastro simulado abre o painel e descarta a senha digitada", async () => {
  const { demo, send, storage, values } = fixture();
  const details = { email: "cadastro@example.test", name: "Pessoa Fictícia", password: "Cadastro#Teste123", role: "candidate" };
  const { user } = await send("/register", details);
  assert.equal(user.name, details.name);
  assert.equal((await demo.api("/me")).user.email, details.email);
  assert.equal((await createDemo(storage).api("/me")).user.name, details.name);
  assert.ok([...values.values()].every((value) => !value.includes(details.password)));
  await send("/logout", {});
  await assert.rejects(send("/login", details), { status: 401 });
});

test("recrutador e candidata percorrem a simulação na mesma aba", async () => {
  const { demo, send, storage } = fixture();
  assert.equal((await send("/login", recruiter)).user.role, "recruiter");
  assert.equal((await demo.api("/jobs?mine=1")).jobs.length, 20);
  const { job } = await send("/jobs", {
    title: "Auxiliar cultural de teste", company: "Biblioteca Horizonte", location: "São Paulo, SP",
    workplace: "Remoto", contract: "CLT", description: "Ajude a organizar inscrições e materiais de oficinas culturais.",
  });
  await send("/logout", {});
  await send("/login", candidate);
  const { application } = await send("/applications", { jobId: job.id });
  await assert.rejects(send("/applications", { jobId: job.id }), { status: 409 });
  await send("/logout", {});
  await send("/login", recruiter);
  assert.equal((await demo.api(`/jobs/${job.id}/applications`)).applications[0].name, "Clara Luz");
  await send(`/applications/${application.id}`, { status: "interview" }, "PATCH");
  await send("/logout", {});
  await send("/login", candidate);
  assert.equal((await createDemo(storage).api(`/jobs/${job.id}`)).application.status, "interview");
  const emptyStorage = fixture();
  assert.equal((await emptyStorage.demo.api("/jobs")).jobs.length, 20);
});

test("uma aba aberta na versão anterior recebe novas vagas e conserva publicações", async () => {
  const { send, storage, values } = fixture();
  await send("/login", recruiter);
  const [[key, stored]] = values;
  const old = JSON.parse(stored);
  delete old.catalogVersion;
  old.jobs = old.jobs.filter(({ id }) => id <= 3);
  old.jobs.push({ ...old.jobs[0], id: 100, title: "Vaga criada antes da atualização" });
  storage.setItem(key, JSON.stringify(old));

  const updated = createDemo(storage);
  const { jobs } = await updated.api("/jobs?mine=1");
  assert.equal(jobs.length, 21);
  assert.equal(new Set(jobs.map((job) => job.id)).size, 21);
  assert.equal((await updated.api("/jobs/100")).job.title, "Vaga criada antes da atualização");
  assert.ok(jobs.some((job) => job.title === "Agente de empréstimo e devolução"));
  assert.equal((await createDemo(storage).api("/jobs?mine=1")).jobs.length, 21);
});
