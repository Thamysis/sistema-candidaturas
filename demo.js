// A demonstração usa apenas dados fictícios e o armazenamento da aba.
const demo = (() => {
  const jobs = [
    {
      id: 1,
      title: "Assistente de atendimento",
      company: "Biblioteca Horizonte",
      location: "São Paulo, SP",
      workplace: "Presencial",
      contract: "CLT",
      description: "Receba visitantes, oriente o cadastro na biblioteca e organize reservas de livros. A jornada é de 30 horas, de segunda a sexta. A equipe usa um roteiro escrito para orientar os atendimentos.",
      requirements: "Ensino médio completo. Familiaridade com e-mail e planilhas simples. Experiência em biblioteca é opcional.",
      accessibility: "Há entrada sem degraus e banheiro acessível. A seleção pode ser feita por entrevista remota ou presencial. As etapas e a duração da entrevista são informadas antes do encontro.",
    },
    {
      id: 2,
      title: "Auxiliar de catalogação digital",
      company: "Acervo Vereda",
      location: "Campinas, SP",
      workplace: "Remoto",
      contract: "CLT",
      description: "Revise títulos e descrições de documentos em uma coleção digital. A equipe divide o trabalho em lotes semanais e oferece treinamento inicial com exemplos preenchidos.",
      requirements: "Ensino médio completo. Leitura atenta e experiência básica com edição de textos.",
      accessibility: "As instruções são enviadas por escrito. A conversa inicial pode ser feita por texto e o teste prático pode ser realizado com tempo adicional.",
    },
  ].map((job) => ({ status: "open", ...job }));

  const candidate = { id: 1, role: "candidate", name: "Pessoa avaliadora" };
  let active = false;
  let applications = [];
  const key = "lunojob-demo";
  try {
    ({ active, applications } = JSON.parse(sessionStorage.getItem(key)) || { active, applications });
  } catch {}

  function save() {
    try {
      sessionStorage.setItem(key, JSON.stringify({ active, applications }));
    } catch {}
  }

  function fail(status, message) {
    throw Object.assign(new Error(message), { status });
  }

  return {
    async api(path, options) {
      const url = new URL(path, location.origin);
      const method = options.method || "GET";
      const match = url.pathname.match(/^\/jobs\/(\d+)$/);
      if (path === "/me") return { user: active ? candidate : null };
      if (path === "/demo-start" || path === "/logout") {
        active = path === "/demo-start";
        if (!active) applications = [];
        save();
        return { user: active ? candidate : null };
      }
      if (url.pathname === "/jobs") {
        const normalize = (value) => value.trim().toLocaleLowerCase("pt-BR")
          .normalize("NFD").replace(/\p{Diacritic}/gu, "");
        const q = normalize(url.searchParams.get("q") || "");
        const city = normalize(url.searchParams.get("location") || "");
        const work = url.searchParams.get("workplace") || "";
        return { jobs: jobs.filter((job) =>
          normalize([job.title, job.company, job.description].join(" ")).includes(q) &&
          normalize(job.location).includes(city) && (!work || job.workplace === work)) };
      }
      if (match) {
        const job = jobs.find(({ id }) => id === Number(match[1]));
        if (!job) fail(404, "Vaga não encontrada.");
        return { job, application: active && applications.find((row) => row.job_id === job.id) };
      }
      if (!active) fail(401, "Inicie a demonstração para continuar.");
      if (path === "/applications" && method === "GET") return { applications };
      if (path === "/applications" && method === "POST") {
        const job = jobs.find(({ id }) => id === JSON.parse(options.body).jobId);
        if (!job) fail(404, "Vaga não encontrada.");
        if (applications.some((row) => row.job_id === job.id)) fail(409, "Você já se candidatou a esta vaga.");
        const application = {
          id: job.id, job_id: job.id, title: job.title, company: job.company,
          location: job.location, status: "sent", created_at: new Date().toISOString(),
        };
        applications = [application, ...applications];
        save();
        return { application };
      }
      const withdrawal = path.match(/^\/applications\/(\d+)$/);
      if (withdrawal && method === "DELETE") {
        applications = applications.filter(({ id }) => id !== Number(withdrawal[1]));
        save();
        return { ok: true };
      }
      fail(404, "Esta ação está disponível apenas no sistema com conta.");
    },
  };
})();
