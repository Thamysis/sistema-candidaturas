import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import http from "node:http";
import test from "node:test";
import { createClient } from "@libsql/client";
import { handleApi } from "./api-handler.js";
import { apiUrl, cloudQueries, initializeDatabase } from "./api/lunojob.js";

test("a API para Vercel carrega o seed e mantém o fluxo com o adaptador libSQL", async () => {
  const client = createClient({ url: ":memory:" });
  const password = "Fixture!7" + randomBytes(12).toString("hex");
  await initializeDatabase(client, password);
  const queries = cloudQueries(client);
  const server = http.createServer((req, res) => handleApi(queries, req, res, apiUrl(req.url)));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    async function request(route, { method = "GET", data, cookie } = {}) {
      const response = await fetch(`${base}/api/lunojob?__lunoRoute=${route}`, {
        method,
        headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
        body: data === undefined ? undefined : JSON.stringify(data),
      });
      return {
        status: response.status,
        data: response.headers.get("content-type").includes("application/json") ? await response.json() : Buffer.from(await response.arrayBuffer()),
        cookie: response.headers.get("set-cookie")?.split(";")[0],
      };
    }

    const login = (email) => request("login", { method: "POST", data: { email, password } });
    const candidate = await login("candidata@lunojob.example");
    const recruiter = await login("recrutadora@lunojob.example");
    assert.equal(candidate.data.user.role, "candidate");
    assert.equal(recruiter.data.user.role, "recruiter");
    assert.equal((await request("register", {
      method: "POST", data: { name: "Pessoa fictícia", email: "teste@example.test", password, role: "candidate" },
    })).status, 201);

    const matches = await fetch(`${base}/api/lunojob?__lunoRoute=jobs&workplace=Presencial`);
    const { jobs } = await matches.json();
    assert.equal(jobs.length, 1);
    const [job] = jobs;
    assert.equal(job.title, "Assistente de atendimento em biblioteca");
    const requestApplication = () => request("applications", {
      method: "POST", cookie: candidate.cookie, data: { jobId: job.id },
    });
    const response = await requestApplication();
    assert.equal(response.status, 201);
    assert.equal((await requestApplication()).status, 409);

    const resume = Buffer.alloc(2 * 1024 * 1024, 32);
    resume.write("%PDF-1.7");
    const upload = await request("me/resume", {
      method: "POST", cookie: candidate.cookie,
      data: { name: "curriculo.pdf", type: "application/pdf", data: resume.toString("base64") },
    });
    assert.equal(upload.status, 200);
    const id = response.data.application.id;
    const download = await request(`applications/${id}/resume`, { cookie: recruiter.cookie });
    assert.equal(download.status, 200);
    assert.deepEqual(download.data, resume);

    const update = await request(`applications/${id}`, {
      method: "PATCH", cookie: recruiter.cookie, data: { status: "interview" },
    });
    assert.equal(update.status, 200);
    await initializeDatabase(client, "Diferente!12345");
    const saved = await request(`jobs/${job.id}`, { cookie: candidate.cookie });
    assert.equal(saved.data.application.status, "interview");
    assert.equal((await request("jobs")).data.jobs.length, 3);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    client.close();
  }
});
