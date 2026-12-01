const demoPassword = "LunoJob#2026";
const accounts = new Map([
  ["candidata@lunojob.example", 1],
  ["recrutadora@lunojob.example", 2],
]);

const sampleDate = "2026-11-27T14:00:00Z";
const initialState = {
  userId: null,
  users: [
    { id: 1, role: "candidate", name: "Clara Luz", email: "candidata@lunojob.example", headline: "Atendimento e organização de acervos", location: "São Paulo, SP" },
    { id: 2, role: "recruiter", name: "Marina Vale", email: "recrutadora@lunojob.example", company: "Biblioteca Horizonte", headline: "Coordenação de pessoas" },
    { id: 3, role: "candidate", name: "Rafael Couto", email: "rafael@lunojob.example", headline: "Apoio administrativo", location: "São Paulo, SP", skills: "Atendimento, organização" },
  ],
  jobs: [
    {
      id: 1, recruiter_id: 2, title: "Assistente de atendimento em biblioteca", company: "Biblioteca Horizonte",
      location: "São Paulo, SP", workplace: "Presencial", contract: "CLT", image: "biblioteca",
      description: "Receba visitantes, oriente o cadastro na biblioteca e organize reservas de livros. A jornada é de 30 horas, de segunda a sexta. A equipe usa um roteiro escrito para orientar os atendimentos.",
      requirements: "Ensino médio completo. Familiaridade com e-mail e planilhas simples. Experiência em biblioteca é opcional.",
      accessibility: "Há entrada sem degraus e banheiro acessível. A seleção pode ser feita por entrevista remota ou presencial. As etapas e a duração da entrevista são informadas antes do encontro.",
    },
    {
      id: 2, recruiter_id: 2, title: "Auxiliar de catalogação digital", company: "Acervo Vereda",
      location: "Campinas, SP", workplace: "Remoto", contract: "CLT",
      description: "Revise títulos e descrições de documentos em uma coleção digital. A equipe divide o trabalho em lotes semanais e oferece treinamento inicial com exemplos preenchidos.",
      requirements: "Ensino médio completo. Leitura atenta e experiência básica com edição de textos.",
      accessibility: "As instruções são enviadas por escrito. A conversa inicial pode ser feita por texto e o teste prático pode ser realizado com tempo adicional.",
    },
    {
      id: 3, recruiter_id: 2, title: "Apoio a oficinas culturais", company: "Biblioteca Horizonte",
      location: "São Paulo, SP", workplace: "Híbrido", contract: "Estágio",
      description: "Apoie inscrições, prepare materiais para oficinas e atualize a agenda. A parte presencial acontece em dois dias da semana.",
      requirements: "Estar cursando ensino superior e ter disponibilidade à tarde.",
      accessibility: "A programação e as instruções são enviadas antes da seleção. A sala tem acesso por elevador.",
    },
  ].map((job) => ({ status: "open", created_at: sampleDate, ...job })),
  applications: [
    { id: 1, job_id: 2, candidate_id: 1, status: "reviewing", created_at: sampleDate },
    { id: 2, job_id: 1, candidate_id: 3, status: "interview", created_at: sampleDate },
  ],
};

const workplaces = ["Remoto", "Híbrido", "Presencial"];
const resumeTypes = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const profileFields = ["name", "company", "headline", "location", "bio", "skills", "accessibility", "phone", "cpf", "birthdate", "civilStatus", "socialNetworks", "experience", "education"];
const nextId = (rows) => rows.reduce((max, row) => Math.max(row.id, max), 0) + 1;
const clean = (value) => String(value ?? "").trim();
const normalize = (value) => clean(value).toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{Diacritic}/gu, "");
const now = () => new Date().toISOString();

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function requireRole(user, role) {
  if (!user) fail(401, "Entre na sua conta para continuar.");
  if (role && user.role !== role) fail(403, "Esta ação não está disponível para seu perfil.");
}

function jobFields(body) {
  const fields = Object.fromEntries(["title", "company", "location", "workplace", "contract", "salary", "description", "requirements", "accessibility"].map((name) => [name, clean(body[name])]));
  if (!fields.title || !fields.company || !fields.location || !workplaces.includes(fields.workplace) ||
      !fields.contract || fields.description.length < 30) {
    fail(400, "Preencha os dados da vaga. A descrição precisa de pelo menos 30 caracteres.");
  }
  return fields;
}

export function createDemo(storage) {
  const key = "lunojob-apresentacao-v1";
  let state = structuredClone(initialState);
  const resumes = new Map();
  try {
    storage ??= globalThis.sessionStorage;
    state = JSON.parse(storage?.getItem(key) || "null") ?? state;
  } catch {}

  function save() {
    try { storage?.setItem(key, JSON.stringify(state)); } catch {}
  }

  const getUser = (id) => state.users.find((user) => user.id === id);
  const currentUser = () => getUser(state.userId);
  const views = (user) => user ? { ...user, resumeName: resumes.get(user.id)?.name || "" } : null;
  const getJob = (id) => state.jobs.find((row) => row.id === id);
  const getApplication = (id) => state.applications.find((row) => row.id === id);
  const withJob = (a) => {
    const job = getJob(a.job_id);
    return { ...a, title: job.title, company: job.company, location: job.location, workplace: job.workplace, job_status: job.status };
  };

  function signIn(id) {
    state.userId = id;
    save();
    return { user: views(currentUser()) };
  }

  function listJobs(url, user) {
    const mine = url.searchParams.get("mine") === "1";
    if (mine) requireRole(user, "recruiter");
    const q = normalize(url.searchParams.get("q"));
    const city = normalize(url.searchParams.get("location"));
    const work = clean(url.searchParams.get("workplace"));
    return state.jobs
      .filter((job) => (mine ? job.recruiter_id === user.id : job.status === "open") &&
        normalize([job.title, job.company, job.description].join(" ")).includes(q) &&
        normalize(job.location).includes(city) && (!work || job.workplace === work))
      .map((job) => ({ ...job, applicantCount: state.applications.filter((a) => a.job_id === job.id).length }));
  }

  async function api(path, options = {}) {
    const url = new URL(path, "https://lunojob.invalid");
    const method = options.method || "GET";
    const body = options.body ? JSON.parse(options.body) : {};
    const user = currentUser();
    if (path === "/login" && method === "POST") {
      const id = accounts.get(clean(body.email).toLowerCase());
      if (!id || body.password !== demoPassword) {
        fail(401, "E-mail ou senha incorretos. Confira a conta de demonstração no README.");
      }
      return signIn(id);
    }
    if (path === "/register" && method === "POST") {
      const name = clean(body.name);
      const email = clean(body.email).toLowerCase();
      const role = body.role;
      const company = clean(body.company);
      const password = String(body.password || "");
      if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          !["candidate", "recruiter"].includes(role) || (role === "recruiter" && !company) ||
          password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) ||
          !/[0-9]/.test(password) || !/(\W|_)/.test(password)) {
        fail(400, "Revise os dados do cadastro e os requisitos da senha.");
      }
      if (state.users.some((row) => row.email === email)) fail(409, "Este e-mail já está em uso. Escolha outro.");
      const id = nextId(state.users);
      state.users.push({ id, name, email, role, company: role === "recruiter" ? company : "" });
      return signIn(id);
    }
    if (path === "/logout" && method === "POST") {
      signIn(null);
      return { ok: true };
    }
    if (path === "/me") {
      if (method === "GET") return { user: views(user) };
      if (method === "PATCH") {
        requireRole(user);
        if (clean(body.name).length < 2 || (user.role === "recruiter" && !clean(body.company))) {
          fail(400, "Preencha os campos obrigatórios.");
        }
        for (const field of profileFields) {
          if (Object.hasOwn(body, field)) user[field] = clean(body[field]);
        }
        save();
        return { user: views(user) };
      }
    }
    if (path === "/me/resume" && method === "POST") {
      requireRole(user, "candidate");
      if (!/\.(pdf|docx?)$/i.test(body.name) || !resumeTypes.includes(body.type) ||
          typeof body.data !== "string" || body.data.length > Math.ceil(2 * 1024 * 1024 / 3) * 4 ||
          !/^[A-Za-z0-9+/]+={0,2}$/.test(body.data)) {
        fail(400, "Escolha um PDF, DOC ou DOCX válido de até 2 MB.");
      }
      resumes.set(user.id, { name: clean(body.name), href: `data:${body.type};base64,${body.data}` });
      return { user: views(user) };
    }
    if (url.pathname === "/jobs") {
      if (method === "GET") return { jobs: listJobs(url, user) };
      if (method === "POST") {
        requireRole(user, "recruiter");
        const job = { ...jobFields(body), id: nextId(state.jobs), recruiter_id: user.id, status: "open", created_at: now() };
        state.jobs.unshift(job);
        save();
        return { job };
      }
    }
    const jobRoute = url.pathname.match(/^\/jobs\/(\d+)(\/applications)?$/);
    if (jobRoute) {
      const job = getJob(Number(jobRoute[1]));
      if (!job) fail(404, "Vaga não encontrada.");
      const owner = user?.role === "recruiter" && job.recruiter_id === user.id;
      if (jobRoute[2]) {
        if (method !== "GET") fail(405, "Ação indisponível para esta página.");
        if (!owner) fail(403, "Candidaturas indisponíveis.");
        const applications = state.applications.filter((a) => a.job_id === job.id).map((a) => {
          const candidate = getUser(a.candidate_id);
          return { ...a, name: candidate.name, email: candidate.email, headline: candidate.headline, location: candidate.location, bio: candidate.bio, skills: candidate.skills, accessibility: candidate.accessibility, resume_name: resumes.get(candidate.id)?.name || "" };
        });
        return { job, applications };
      }
      if (method === "GET") {
        if (job.status === "closed" && !owner) fail(404, "Vaga não encontrada.");
        const application = state.applications.find((a) => a.job_id === job.id && a.candidate_id === user?.id) || null;
        return { job, application };
      }
      if (method === "PATCH") {
        if (!owner) fail(403, "Você só pode editar suas vagas.");
        if (!["open", "closed"].includes(body.status)) fail(400, "Selecione a situação da vaga.");
        Object.assign(job, jobFields(body), { status: body.status });
        save();
        return { job };
      }
    }
    if (path === "/applications") {
      requireRole(user, "candidate");
      if (method === "GET") return { applications: state.applications.filter((a) => a.candidate_id === user.id).map(withJob) };
      if (method === "POST") {
        const job = getJob(Number(body.jobId));
        if (!job || job.status !== "open") fail(404, "Esta vaga não está recebendo candidaturas.");
        if (state.applications.some((a) => a.job_id === job.id && a.candidate_id === user.id)) fail(409, "Você já se candidatou a esta vaga.");
        const application = { id: nextId(state.applications), job_id: job.id, candidate_id: user.id, status: "sent", created_at: now() };
        state.applications.unshift(application);
        save();
        return { application };
      }
    }
    const applicationRoute = url.pathname.match(/^\/applications\/(\d+)$/);
    if (applicationRoute) {
      requireRole(user);
      const application = getApplication(Number(applicationRoute[1]));
      if (!application) fail(404, "Candidatura não encontrada.");
      if (method === "DELETE" && user.role === "candidate" && application.candidate_id === user.id) {
        state.applications = state.applications.filter((a) => a !== application);
        save();
        return { ok: true };
      }
      if (method === "PATCH" && user.role === "recruiter" && getJob(application.job_id).recruiter_id === user.id) {
        if (!["sent", "reviewing", "interview", "rejected"].includes(body.status)) fail(400, "Selecione uma etapa válida.");
        application.status = body.status;
        save();
        return { ok: true };
      }
      fail(403, "Candidatura indisponível.");
    }
    fail(404, "Página não encontrada.");
  }

  function resume(applicationId) {
    const user = currentUser();
    if (applicationId === undefined && user?.role === "candidate") return resumes.get(user.id);
    const application = getApplication(applicationId);
    if (application && user?.role === "recruiter" && getJob(application.job_id).recruiter_id === user.id) {
      return resumes.get(application.candidate_id);
    }
  }

  return { api, resume };
}
