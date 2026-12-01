const app = document.querySelector("#app");
const isDemo = document.documentElement.hasAttribute("data-demo");
const route = () => new URL(isDemo ? location.hash.slice(1) || "/" : location.href, location.origin);
const href = (path) => isDemo ? `#${path}` : path;
const asset = (path) => isDemo ? `./${path}` : `/${path}`;
let user = null;
let toastTimer;
const e = (v = "") =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const date = (v) =>
  new Date(v.includes("T") ? v : `${v.replace(" ", "T")}Z`).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
const formData = (form) => {
  const fd = new FormData(form);
  const obj = {};
  for (const [k, v] of fd.entries()) {
    if (obj[k]) obj[k] += ", " + v;
    else obj[k] = v;
  }
  return obj;
};
const api = async (path, options = {}) => {
  if (isDemo) return demo.api(path, options);
  const r = await fetch(`/api${path}`, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await r.json();
  if (!r.ok) {
    const error = new Error(data.error || "Não foi possível concluir a ação.");
    error.status = r.status;
    throw error;
  }
  return data;
};
const post = (path, data, method = "POST") =>
  api(path, { method, body: JSON.stringify(data) });
const toast = (message) => {
  const el = document.querySelector("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3600);
};
const brand = () =>
  `<a class="brand" href="/" data-link aria-label="LunoJob, página inicial"><img src="${asset("logo.svg")}" alt="" width="37" height="37"><span>Luno<span>Job</span></span></a>`;
const header = () =>
  `<header class="site-header"><div class="container header-inner">${brand()}<button class="mobile-menu" type="button" aria-label="Menu principal" aria-expanded="false" aria-controls="main-nav"><span aria-hidden="true">☰</span></button><nav id="main-nav" class="nav" aria-label="Navegação principal"><a href="/vagas" data-link${route().pathname === "/vagas" ? ' aria-current="page"' : ""}>Encontrar vagas</a>${isDemo ? (user ? `<a href="/candidaturas" data-link>Minhas candidaturas</a><button class="button-quiet" type="button" data-action="logout">Reiniciar demonstração</button>` : "") : user ? `<a href="/painel" data-link>Meu painel</a><a href="/perfil" data-link>Meu perfil</a><div class="nav-actions"><button class="button-quiet" type="button" data-action="logout">Sair</button></div>` : `<div class="nav-actions"><a href="/entrar" data-link>Entrar</a><a class="button" href="/cadastro" data-link>Criar conta</a></div>`}</nav></div></header>`;
const footer = () =>
  `<footer class="site-footer"><div class="container footer-inner">${brand()}<span>© ${new Date().getFullYear()} LunoJob · Foto de <a class="text-link" href="https://unsplash.com/photos/QckxruozjRg">Annie Spratt no Unsplash</a></span></div></footer>`;
const shell = (content) =>
  `${header()}<main id="main" tabindex="-1">${isDemo ? '<p class="demo-banner">Demonstração acadêmica. As vagas são fictícias e nenhuma candidatura é enviada a empresas.</p>' : ""}${content}</main>${footer()}`;
const empty = (title, text, button = "", heading = "h3") =>
  `<div class="empty"><div class="empty-icon" aria-hidden="true">✦</div><${heading}>${e(title)}</${heading}><p>${e(text)}</p>${button}</div>`;
const statusLabel = {
  open: "Aberta",
  closed: "Encerrada",
  sent: "Enviada",
  reviewing: "Em análise",
  interview: "Entrevista",
  rejected: "Não selecionado",
};
const status = (s) =>
  `<span class="status ${e(s)}">${statusLabel[s] || e(s)}</span>`;
const jobCard = (j, mine = false, heading = "h3") =>
  `<article class="job-card"><div><div class="job-meta"><span class="tag purple">${e(j.workplace)}</span>${mine ? status(j.status) : ""}</div><${heading}><a href="/vagas/${j.id}" data-link>${e(j.title)}</a></${heading}><p class="muted">${e(j.company)}</p></div><div class="job-meta"><span class="tag"><span aria-hidden="true">⌖</span> ${e(j.location)}</span><span class="tag">${e(j.contract)}</span>${j.salary ? `<span class="tag">${e(j.salary)}</span>` : ""}</div><div class="card-foot"><span class="muted">${mine ? `${j.applicantCount} candidatura${j.applicantCount === 1 ? "" : "s"}` : isDemo ? "Vaga demonstrativa" : `Publicada em ${date(j.created_at)}`}</span><a class="text-link" href="${mine ? `/vagas/${j.id}/candidaturas` : `/vagas/${j.id}`}" data-link aria-label="${mine ? "Ver candidaturas para" : "Ver vaga:"} ${e(j.title)}">${mine ? "Ver candidaturas" : "Ver vaga"} <span aria-hidden="true">→</span></a></div></article>`;
async function landing() {
  const jobs = (await api("/jobs")).jobs.slice(0, 3);
  return shell(
    `<section class="hero">
      <div class="container hero-grid">
        <div>
          <span class="eyebrow">Bem-vindo à LunoJob</span>
          <h1>O trabalho certo pode mudar <em>tudo.</em></h1>
          <p class="hero-copy">${isDemo ? "Explore vagas de exemplo e acompanhe sua candidatura em um só lugar." : "Encontre oportunidades que fazem sentido para você. Publique vagas com clareza e acompanhe cada candidatura em um só lugar."}</p>
          <div class="hero-actions">
            <a class="button" href="/vagas" data-link>Explorar vagas <span aria-hidden="true">→</span></a>
            ${isDemo ? "" : '<a class="button-outline" href="/cadastro?perfil=recruiter" data-link>Quero contratar</a>'}
          </div>
        </div>
        <div class="orbit" aria-hidden="true">
          <div class="orbit-ring"></div>
          <div class="orbit-core"><img src="${asset("logo.svg")}" alt="" width="128" height="128"></div>
          <div class="float-card float-a">Novas conexões</div>
          <div class="float-card float-b">Remoto, híbrido ou presencial</div>
          <div class="float-card float-c">Candidaturas organizadas</div>
        </div>
      </div>
    </section>
    <section class="section jobs-preview">
      <div class="container">
        <div class="section-top">
          <div class="section-head"><h2>Vagas recentes</h2></div>
          <a class="text-link" href="/vagas" data-link>Ver todas as vagas <span aria-hidden="true">→</span></a>
        </div>
        ${jobs.length ? `<div class="job-grid">${jobs.map((j) => jobCard(j)).join("")}</div>` : empty("As primeiras vagas estão a caminho", "Enquanto isso, você já pode preparar seu perfil.", '<a class="button" href="/cadastro" data-link>Criar meu perfil</a>')}
      </div>
    </section>
    <section class="section">
      <div class="container">
        <div class="landing-split landing-process">
          <div class="section-head"><h2>Da busca à candidatura</h2><p>Veja como a LunoJob funciona para quem procura trabalho.</p></div>
          <figure class="job-photo">
          <img src="${asset("assets/equipe.webp")}" alt="Colegas reunidos em uma mesa de trabalho com notebooks." width="840" height="560" loading="lazy">
        </figure>
        </div>
        <ol class="feature-grid landing-steps">
          <li class="feature"><h3>Encontre vagas que combinam com você</h3><p>Filtre por palavra-chave, localização e formato de trabalho. Confira os requisitos antes de se candidatar.</p></li>
          <li class="feature"><h3>${isDemo ? "Revise e confirme a candidatura" : "Prepare seu perfil uma vez"}</h3><p>${isDemo ? "Confira o cargo e a empresa antes de simular o envio." : "Reúna suas habilidades e experiências e anexe seu currículo para usar nas próximas candidaturas."}</p></li>
          <li class="feature"><h3>Acompanhe cada candidatura</h3><p>Consulte as vagas às quais você se candidatou e acompanhe as atualizações da seleção.</p></li>
        </ol>
        ${isDemo ? "" : '<a class="button" href="/cadastro" data-link>Criar conta de candidato</a>'}
      </div>
    </section>
    <section class="section landing-access">
      <div class="container landing-split">
        <div class="section-head"><h2>Acessibilidade na busca e na seleção</h2><p>Use o menu de acessibilidade no topo da página para aumentar o texto ou ativar o alto contraste. O recurso VLibras também está disponível na página.</p></div>
        <div class="panel"><h3>Consulte as adaptações da vaga</h3><p>${isDemo ? "Confira as adaptações descritas em cada vaga antes de enviar sua candidatura." : "Quando a empresa descreve os recursos e as adaptações disponíveis, essas informações aparecem na vaga. Você também pode informar no seu perfil os ajustes de que precisa."}</p><a class="text-link" href="/vagas" data-link>Consultar vagas</a></div>
      </div>
    </section>
    ${isDemo ? "" : `<section class="section">
      <div class="container landing-split">
        <div class="section-head"><span class="eyebrow">Para recrutadores</span><h2>Da publicação ao acompanhamento</h2><p>Descreva o trabalho, informe as adaptações disponíveis e acompanhe as pessoas inscritas pelo painel de candidaturas.</p><a class="button" href="/cadastro?perfil=recruiter" data-link>Criar conta de recrutador</a></div>
        <ul class="landing-benefits">
          <li><strong>Publique vagas com informações claras</strong><p>Informe o formato de trabalho, as responsabilidades e os requisitos.</p></li>
          <li><strong>Revise os perfis em um só lugar</strong><p>Consulte as candidaturas recebidas e atualize a etapa de cada pessoa.</p></li>
        </ul>
      </div>
    </section>`}
    <section class="section jobs-preview">
      <div class="container landing-split">
        <div class="section-head"><h2>Dúvidas antes de começar</h2></div>
        <div class="landing-faq">
          <details><summary>Preciso de conta para ver as vagas?</summary><p>${isDemo ? "Você pode consultar as vagas e simular uma candidatura sem criar conta." : "Você pode consultar as vagas sem conta. Para enviar uma candidatura, crie uma conta de candidato."}</p></details>
          ${isDemo ? "" : `<details><summary>Quais formatos de currículo posso enviar?</summary><p>Você pode anexar um arquivo PDF, DOC ou DOCX de até 2 MB no seu perfil.</p></details>
          <details><summary>Como publico uma vaga?</summary><p>Crie uma conta de recrutador e escolha a opção de publicar uma vaga no painel.</p></details>`}
        </div>
      </div>
    </section>
    ${isDemo ? "" : `<section class="section">
      <div class="container"><div class="cta-band">
        <div><h2>Pronto para começar?</h2><p>Crie seu perfil e encontre a sua próxima oportunidade.</p></div>
        <a class="button" href="/cadastro" data-link>Criar conta</a>
      </div></div>
    </section>`}`,
  );
}
function applicationJobId() {
  const id = new URLSearchParams(route().search).get("vaga");
  return id && /^\d+$/.test(id) ? id : null;
}
function auth(kind) {
  const jobId = applicationJobId();
  const jobQuery = jobId ? `?vaga=${jobId}` : "";
  const register = kind === "cadastro",
    recruiter =
      new URLSearchParams(route().search).get("perfil") === "recruiter";

  return shell(
    `<div class="auth-layout"><aside class="auth-side"><span class="eyebrow">LunoJob</span><h2>${register ? "Uma nova conexão começa com você." : "Bom ter você de volta."}</h2><p>${register ? "Crie sua conta para descobrir oportunidades ou encontrar pessoas para a sua equipe." : "Acesse seu espaço para continuar de onde parou."}</p></aside><div class="auth-panel"><div class="auth-card"><h1>${register ? "Crie sua conta" : "Entre na sua conta"}</h1><p>${register ? "Escolha como você quer usar a LunoJob." : "Acompanhe suas oportunidades e candidaturas."}</p><form class="form" id="auth-form">${register ? `<fieldset class="field" style="border:0;padding:0;margin:0"><legend style="font-weight:700;font-size:.88rem;margin-bottom:7px">Quero usar como</legend><div class="radio-row"><label class="role-option"><input type="radio" name="role" value="candidate" ${recruiter ? "" : "checked"}> Candidato</label><label class="role-option"><input type="radio" name="role" value="recruiter" ${recruiter ? "checked" : ""}> Recrutador</label></div></fieldset><div class="field"><label for="name">Nome completo</label><input id="name" name="name" autocomplete="name" required minlength="2"></div><div class="field" id="company-field" ${recruiter ? "" : "hidden"}><label for="company">Nome da empresa</label><input id="company" name="company" autocomplete="organization" ${recruiter ? "required" : ""}></div>` : ""}<div class="field"><label for="email">E-mail</label><input id="email" name="email" type="email" autocomplete="email" spellcheck="false" required></div><div class="field"><label for="password">Senha</label><div class="password-control"><input id="password" name="password" type="password" autocomplete="${register ? "new-password" : "current-password"}" required ${register ? 'minlength="8" aria-describedby="password-help"' : ""}><button type="button" class="toggle-password" aria-label="Mostrar senha" aria-pressed="false"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.75"/><path class="eye-slash" d="M4 4l16 16"/></svg></button></div>${register ? '<p id="password-help" class="muted">Use pelo menos 8 caracteres, incluindo uma letra maiúscula, uma minúscula, um número e um símbolo.</p>' : ""}</div><p class="form-error" id="form-error" tabindex="-1" role="alert"></p><button class="button" type="submit">${register ? "Cadastre-se" : "Entrar"}</button></form><p class="auth-switch">${register ? `Já tem conta? <a class="text-link" href="/entrar${jobQuery}" data-link>Entrar</a>` : `Ainda não tem conta? <a class="text-link" href="/cadastro${jobQuery}" data-link>Criar conta</a>`}</p></div></div></div>`,
  );
}
async function jobsPage() {
  const u = route(),
    q = u.searchParams.get("q") || "",
    loc = u.searchParams.get("location") || "",
    requestedWork = u.searchParams.get("workplace") || "";
  const workplaceOptions = ["Remoto", "Híbrido", "Presencial"];
  const work = workplaceOptions.includes(requestedWork) ? requestedWork : "";
  const hasFilters = Boolean(q || loc || work);
  const jobs = (
    await api(
      `/jobs?${new URLSearchParams({ q, location: loc, workplace: work })}`,
    )
  ).jobs;
  return shell(
    `<div class="page-shell"><div class="container"><div class="page-heading"><div><span class="eyebrow">Oportunidades abertas</span><h1>Encontre sua próxima vaga.</h1><p class="muted">Explore posições publicadas pelas empresas na LunoJob.</p></div></div><form class="search-bar" id="search-form" role="search"><div class="field"><label for="search-q">Palavra-chave</label><input id="search-q" name="q" placeholder="Cargo, empresa ou palavra-chave" value="${e(q)}"></div><div class="field"><label for="search-location">Localização</label><input id="search-location" name="location" placeholder="Cidade ou região" value="${e(loc)}"></div><div class="field"><label for="search-workplace">Formato de trabalho</label><select id="search-workplace" name="workplace"><option value="">Todos os formatos</option>${workplaceOptions.map((x) => `<option ${work === x ? "selected" : ""}>${x}</option>`).join("")}</select></div><button class="button" type="submit">Buscar</button></form><div class="search-summary"><p class="muted" id="search-results" tabindex="-1">${jobs.length} vaga${jobs.length === 1 ? "" : "s"} encontrada${jobs.length === 1 ? "" : "s"}</p>${hasFilters ? '<a class="text-link" href="/vagas" data-link data-focus="#search-q">Limpar filtros</a>' : ""}</div>${jobs.length ? `<div class="job-grid">${jobs.map((j) => jobCard(j, false, "h2")).join("")}</div>` : empty("Nenhuma vaga encontrada", "Tente outra palavra-chave ou amplie os filtros.", "", "h2")}</div></div>`,
  );
}
async function jobDetail(id) {
  const { job: j, application: a } = await api(`/jobs/${id}`),
    owner = user?.role === "recruiter" && user.id === j.recruiter_id;

  if (
    user?.role === "candidate" &&
    j.status === "open" &&
    !a &&
    new URLSearchParams(route().search).get("apply") === "1"
  ) {
    return shell(`<div class="page-shell"><div class="container application-shell">
      <div class="panel">
        <h1 class="detail-title">Revisar candidatura</h1>
        <p>Você está se candidatando à vaga <strong>${e(j.title)}</strong> na empresa <strong>${e(j.company)}</strong>.</p>
        ${isDemo ? "<p>Você vai simular o envio. A demonstração dispensa currículo e dados pessoais.</p>" : `<div class="field">
          <label for="resume">Currículo (opcional)</label>
          <small id="resume-help">PDF, DOC ou DOCX de até 2 MB.</small>
          <input id="resume" type="file" aria-describedby="resume-help resume-status resume-error" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
          <p id="resume-status" class="muted" role="status">${user.resumeName ? `Currículo anexado: ${e(user.resumeName)}` : "Nenhum currículo anexado."}</p>
          <p id="resume-error" class="form-error" role="alert"></p>
        </div>`}
        <form class="form" id="apply-form" data-id="${id}">
          <p class="form-error" id="form-error" tabindex="-1" role="alert"></p>
          <div class="form-actions">
            <a class="button-outline" href="/vagas/${id}" data-link>Voltar para a vaga</a>
            <button class="button" type="submit">Enviar candidatura</button>
          </div>
        </form>
      </div>
    </div></div>`);
  }

  return shell(
    `<div class="page-shell"><div class="container"><nav class="crumb" aria-label="Localização nesta página"><a href="/vagas" data-link>Vagas</a> <span aria-hidden="true">/</span> <span aria-current="page">${e(j.title)}</span></nav><div class="content-grid"><article class="panel"><div class="job-meta"><span class="tag purple">${e(j.workplace)}</span>${status(j.status)}</div><h1 class="detail-title">${e(j.title)}</h1><p class="muted">${e(j.company)} · ${e(j.location)} · ${e(j.contract)}${j.salary ? ` · ${e(j.salary)}` : ""}</p><div class="detail-section"><h2>Sobre a vaga</h2><p class="detail-body">${e(j.description)}</p></div>${j.requirements ? `<div class="detail-section"><h2 class="accordion-header" style="margin-bottom:0;"><button type="button" aria-expanded="false" aria-controls="req-content" id="req-btn" style="width:100%; text-align:left; background:var(--brand); color:#fff; border:none; padding:15px; font-size:1.1rem; border-radius:5px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:.5em;">Requisitos da vaga <span aria-hidden="true">▼</span></button></h2><div id="req-content" role="region" aria-labelledby="req-btn" hidden style="padding:15px; border:1px solid #ddd; border-top:none; border-radius:0 0 5px 5px;"><p class="detail-body">${e(j.requirements)}</p></div></div>` : ""}${j.accessibility ? `<div class="detail-section"><h2>Acessibilidade e adaptações</h2><p class="detail-body">${e(j.accessibility)}</p></div>` : ""}</article><aside class="side-stack"><div class="panel"><h2>${owner ? "Gerencie esta vaga" : a ? "Sua candidatura" : "Gostou da oportunidade?"}</h2>${owner ? `<p class="muted">Edite a publicação ou acompanhe as candidaturas recebidas.</p><div class="form" style="gap:10px"><a class="button" href="/vagas/${id}/candidaturas" data-link>Ver candidaturas</a><a class="button-outline" href="/vagas/${id}/editar" data-link>Editar vaga</a></div>` : a ? `<p>Você enviou a candidatura para <strong>${e(j.title)}</strong> em ${date(a.created_at)}.</p>${status(a.status)}<div style="margin-top:18px"><a class="text-link" href="/candidaturas" data-link>Ver minhas candidaturas →</a></div>` : user?.role === "candidate" ? (j.status === "open" ? `<p class="muted">Confira os detalhes antes de confirmar sua candidatura.</p><a class="button" href="/vagas/${id}?apply=1" data-link>Candidatar-se</a>` : "<p>Esta vaga não recebe mais candidaturas.</p>") : j.status !== "open" ? "<p>Esta vaga não recebe mais candidaturas.</p>" : user?.role === "recruiter" ? "<p>Entre com uma conta de candidato para se candidatar.</p>" : isDemo ? `<p>Simule a candidatura sem criar conta.</p><button class="button" type="button" data-action="demo-start" data-id="${id}">Continuar na demonstração</button>` : `<p class="muted">Use uma conta de candidato para enviar sua candidatura.</p><div class="form-actions"><a class="button" href="/cadastro?vaga=${id}" data-link>Criar conta de candidato</a><a class="button-outline" href="/entrar?vaga=${id}" data-link>Já tenho conta</a></div>`}</div>${isDemo ? "" : '<div class="notice">Informe no seu perfil as adaptações de que precisa durante o processo seletivo.</div>'}</aside></div></div></div>`,
  );
}
async function dashboard() {
  if (!user) return navigate("/entrar");
  if (user.role === "candidate") {
    const apps = (await api("/applications")).applications;
    return shell(
      `<div class="page-shell"><div class="container"><div class="page-heading"><div><span class="eyebrow">Área do candidato</span><h1>Olá, ${e(user.name.split(" ")[0])}.</h1><p class="muted">Seu próximo passo está por aqui.</p></div><a class="button" href="/vagas" data-link>Explorar vagas</a></div><div class="stat-grid"><div class="stat"><strong>${apps.length}</strong><span>Candidaturas enviadas</span></div><div class="stat"><strong>${apps.filter((a) => a.status === "reviewing").length}</strong><span>Em análise</span></div><div class="stat"><strong>${apps.filter((a) => a.status === "interview").length}</strong><span>Em entrevista</span></div></div><div class="content-grid"><section><h2>Minhas candidaturas</h2>${
        apps.length
          ? `<div class="dashboard-list">${apps
              .slice(0, 5)
              .map(
                (a) =>
                  `<div class="dashboard-row"><div><h3><a href="/vagas/${a.job_id}" data-link>${e(a.title)}</a></h3><p>${e(a.company)} · Enviada em ${date(a.created_at)}</p></div>${status(a.status)}</div>`,
              )
              .join(
                "",
              )}</div><p><a class="text-link" href="/candidaturas" data-link>Ver todas →</a></p>`
          : empty(
              "Seu caminho começa com uma vaga",
              "Explore as oportunidades e envie sua primeira candidatura.",
              '<a class="button" href="/vagas" data-link>Encontrar vagas</a>',
            )
      }</section><aside class="panel profile-preview"><span class="initial">${e(user.name.slice(0, 2).toUpperCase())}</span><div><h2 style="margin:0">${e(user.name)}</h2><p class="muted">${e(user.headline || "Complete seu perfil para se apresentar melhor.")}</p></div><a class="button-outline" href="/perfil" data-link>Editar perfil</a></aside></div></div></div>`,
    );
  }
  const jobs = (await api("/jobs?mine=1")).jobs;
  return shell(
    `<div class="page-shell"><div class="container"><div class="page-heading"><div><span class="eyebrow">Área do recrutador</span><h1>Olá, ${e(user.name.split(" ")[0])}.</h1><p class="muted">Acompanhe as vagas da ${e(user.company)}.</p></div><a class="button" href="/vagas/nova" data-link>+ Criar vaga</a></div><div class="stat-grid"><div class="stat"><strong>${jobs.length}</strong><span>Vagas criadas</span></div><div class="stat"><strong>${jobs.filter((j) => j.status === "open").length}</strong><span>Vagas abertas</span></div><div class="stat"><strong>${jobs.reduce((n, j) => n + j.applicantCount, 0)}</strong><span>Candidaturas recebidas</span></div></div><h2>Suas vagas</h2>${jobs.length ? `<div class="job-grid">${jobs.map((j) => jobCard(j, true)).join("")}</div>` : empty("Sua primeira vaga começa aqui", "Publique uma oportunidade para começar a receber candidaturas.", '<a class="button" href="/vagas/nova" data-link>Criar vaga</a>')}</div></div>`,
  );
}
async function applicationsPage() {
  if (!user || user.role !== "candidate") return navigate(isDemo ? "/vagas" : "/painel");
  const rows = (await api("/applications")).applications;
  return shell(
    `<div class="page-shell"><div class="container"><div class="page-heading"><div><span class="eyebrow">Seu percurso</span><h1>Minhas candidaturas</h1><p class="muted">Acompanhe o andamento das oportunidades que você escolheu.</p></div><a class="button-outline" href="/vagas" data-link>Explorar vagas</a></div>${rows.length ? `<div class="dashboard-list">${rows.map((a) => `<div class="dashboard-row"><div><h2><a href="/vagas/${a.job_id}" data-link>${e(a.title)}</a></h2><p>${e(a.company)} · ${e(a.location)} · Enviada em ${date(a.created_at)}</p></div><div class="inline-actions">${status(a.status)}<button class="button-quiet" type="button" data-action="withdraw" data-id="${a.id}">Retirar candidatura</button></div></div>`).join("")}</div>` : empty("Você ainda não se candidatou", "Explore as vagas disponíveis e encontre uma oportunidade.", '<a class="button" href="/vagas" data-link>Ver vagas</a>')}</div></div>`,
  );
}
function field(
  label,
  name,
  value = "",
  type = "text",
  required = false,
  extra = "",
) {
  return `<div class="field"><label for="${name}">${label}${required ? " *" : ""}</label><input id="${name}" name="${name}" type="${type}" value="${e(value)}" ${required ? "required" : ""} ${extra}></div>`;
}
async function profile() {
  if (!user) return navigate("/entrar");

  if (user.role === "recruiter") {
    return shell(
      `<div class="page-shell"><div class="container"><div class="page-heading"><div><span class="eyebrow">Minha conta</span><h1>Meu perfil</h1><p class="muted">Mantenha suas informações atualizadas.</p></div></div><div class="content-grid"><div class="panel"><form id="profile-form" class="form"><div class="field-row">${field("Nome completo", "name", user.name, "text", true, 'autocomplete="name"')}${field("Localização", "location", user.location, "text", false, 'placeholder="Cidade, estado"')}</div>${field("Empresa", "company", user.company, "text", true, 'autocomplete="organization"')}${field("Cargo na empresa", "headline", user.headline, "text", false, 'placeholder="Ex.: Designer de produto"')}<div class="field"><label for="bio">Sobre a empresa</label><textarea id="bio" name="bio" maxlength="2000" placeholder="Conte um pouco mais">${e(user.bio)}</textarea></div><p class="form-error" id="form-error" tabindex="-1" role="alert"></p><div class="form-actions"><button class="button" type="submit">Salvar perfil</button></div></form></div><aside class="side-stack"><div class="panel profile-preview"><span class="initial">${e(user.name.slice(0, 2).toUpperCase())}</span><h2>${e(user.name)}</h2><p class="muted">${e(user.headline || "Seu título profissional aparecerá aqui.")}</p><p>${e(user.location)}</p></div></aside></div></div></div>`,
    );
  }

  // Candidate wizard
  const stepTitles = ["Informações pessoais", "Experiência", "Formação", "Informações adicionais"];
  const socials = (user.socialNetworks || "").split(", ").filter(Boolean);
  const socialInputs = (socials.length ? socials : [""]).map((value, index) => socialField(index + 1, value)).join("");

  return shell(
    `<div class="page-shell">
      <div class="container">
        <div class="page-heading">
          <div><h1>Meu perfil</h1><p class="muted">Revise seu currículo em quatro etapas. Seus dados são salvos ao avançar ou concluir.</p></div>
        </div>
        <ol class="wizard-tabs" aria-label="Etapas do perfil">
          ${stepTitles.map((title, index) => `<li${index === 0 ? ' aria-current="step"' : ""}>${title}</li>`).join("")}
        </ol>

        <div class="content-grid">
          <div class="panel">
            <form id="profile-form" class="form" data-step="1">

              <div id="step-1" class="wizard-step">
                <h2 tabindex="-1">Informações pessoais</h2>
                <div class="field-row">
                  ${field("Nome completo", "name", user.name, "text", true, 'autocomplete="name" minlength="2" maxlength="100"')}
                </div>
                <div class="field-row">
                  ${field("CPF (opcional)", "cpf", user.cpf || "", "text", false, 'inputmode="numeric" placeholder="000.000.000-00" aria-describedby="personal-format"')}
                  ${field("Telefone (opcional)", "phone", user.phone || "", "tel", false, 'autocomplete="tel-national" placeholder="(00) 00000-0000" aria-describedby="personal-format"')}
                </div>
                <p id="personal-format" class="muted">Se preencher, use 11 dígitos no CPF, inclua o DDD no telefone e informe a data no formato DD/MM/AAAA.</p>
                <div class="field-row">
                  ${field("Data de nascimento (opcional)", "birthdate", user.birthdate || "", "text", false, 'inputmode="numeric" placeholder="DD/MM/AAAA" aria-describedby="personal-format"')}
                  <div class="field"><label for="civilStatus">Estado civil (opcional)</label><select id="civilStatus" name="civilStatus" class="input"><option value="">Selecione</option><option value="Solteiro(a)" ${user.civilStatus === "Solteiro(a)" ? "selected" : ""}>Solteiro(a)</option><option value="Casado(a)" ${user.civilStatus === "Casado(a)" ? "selected" : ""}>Casado(a)</option><option value="Viúvo(a)" ${user.civilStatus === "Viúvo(a)" ? "selected" : ""}>Viúvo(a)</option></select></div>
                </div>

                <div class="field">
                  <h3>Redes sociais (opcional)</h3>
                  <div id="social-networks-container" class="form">
                    ${socialInputs}
                  </div>
                  <button type="button" class="button-outline" id="btn-add-social" style="width:auto">+ Adicionar rede social</button>
                </div>
              </div>

              <div id="step-2" class="wizard-step" hidden>
                <h2 tabindex="-1">Experiência</h2>
                <div class="field">
                  <label for="experience">Experiência Profissional</label>
                  <textarea id="experience" name="experience" maxlength="2000" placeholder="Onde você já trabalhou? Descreva suas atividades principais." style="min-height:200px;">${e(user.experience || "")}</textarea>
                </div>
              </div>

              <div id="step-3" class="wizard-step" hidden>
                <h2 tabindex="-1">Formação</h2>
                <div class="field">
                  <label for="education">Formação Acadêmica e Cursos</label>
                  <textarea id="education" name="education" maxlength="2000" placeholder="Cursos, escolaridade, treinamentos que você fez." style="min-height:200px;">${e(user.education || "")}</textarea>
                </div>
              </div>

              <div id="step-4" class="wizard-step" hidden>
                <h2 tabindex="-1">Informações adicionais</h2>
                <div class="field">
                  <label for="bio">Sobre você</label>
                  <textarea id="bio" name="bio" maxlength="2000" placeholder="Conte um pouco sobre sua história e o que busca na próxima vaga.">${e(user.bio || "")}</textarea>
                </div>
                <div class="field">
                  <label for="skills">Habilidades</label>
                  <input id="skills" name="skills" value="${e(user.skills)}" placeholder="Ex.: atendimento, pacote office, vendas">
                  <small>Separe por vírgulas.</small>
                </div>
                <div class="field">
                  <label for="accessibility">Acessibilidade no processo seletivo</label>
                  <textarea id="accessibility" name="accessibility" maxlength="1000" placeholder="Opcional: descreva adaptações que podem ajudar no processo (ex.: provas sem limite de tempo, ambiente acessível)">${e(user.accessibility)}</textarea>
                  <small>Esta informação será visível ao recrutador somente quando você se candidatar.</small>
                </div>
              </div>

              <p id="profile-status" class="muted" role="status"></p>
              <p class="form-error" id="form-error" tabindex="-1" role="alert"></p>
              <div class="form-actions wizard-actions">
                <button type="button" class="button-outline" id="btn-wizard-prev" hidden>Voltar uma etapa</button>
                <button class="button" type="submit" id="btn-wizard-next">Salvar e continuar</button>
              </div>
            </form>
          </div>

          <aside class="side-stack">
            <div class="panel">
              <h2>Meu currículo em arquivo</h2>
              <p class="muted">Você também pode enviar um PDF, DOC ou DOCX (até 2 MB).</p>
              <div class="field">
                <label for="resume">Escolher currículo (opcional)</label>
                <input id="resume" type="file" aria-describedby="resume-status resume-error" accept=".pdf,.doc,.docx">
                <p id="resume-status" class="muted" role="status">${user.resumeName ? `Currículo anexado: ${e(user.resumeName)}` : "Nenhum currículo anexado."}</p>
                <p id="resume-error" class="form-error" role="alert"></p>
                <a id="resume-download" class="text-link" href="/api/me/resume" ${user.resumeName ? "" : "hidden"}>Baixar currículo salvo</a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>`,
  );
}
const jobForm = (j = {}) =>
  `<form id="job-form" class="form" data-id="${j.id || ""}"><div class="field-row">${field("Título da vaga", "title", j.title, "text", true)}${field("Empresa", "company", j.company || user.company, "text", true)}</div><div class="field-row">${field("Localização", "location", j.location, "text", true, 'placeholder="Ex.: São Paulo, SP"')}<div class="field"><label for="workplace">Formato de trabalho *</label><select id="workplace" name="workplace" required><option value="">Selecione</option>${["Remoto", "Híbrido", "Presencial"].map((x) => `<option ${j.workplace === x ? "selected" : ""}>${x}</option>`).join("")}</select></div></div><div class="field-row">${field("Tipo de contrato", "contract", j.contract, "text", true, 'placeholder="Ex.: CLT, PJ, estágio"')}${field("Faixa salarial (opcional)", "salary", j.salary)}</div><div class="field"><label for="description">Descrição da vaga *</label><textarea id="description" name="description" required minlength="30" maxlength="5000" placeholder="Conte sobre as atividades, a equipe e o contexto da vaga">${e(j.description)}</textarea><small>Mínimo de 30 caracteres.</small></div><div class="field"><label for="requirements">Requisitos</label><textarea id="requirements" name="requirements" maxlength="2500" placeholder="Quais habilidades e experiências são importantes?">${e(j.requirements)}</textarea></div><div class="field"><label for="accessibility">Acessibilidade e adaptações</label><textarea id="accessibility" name="accessibility" maxlength="1500" placeholder="Descreva recursos, ajustes e abertura para adaptações no processo e no trabalho">${e(j.accessibility)}</textarea></div>${j.id ? `<div class="field"><label for="status">Situação da vaga</label><select id="status" name="status"><option value="open" ${j.status === "open" ? "selected" : ""}>Aberta</option><option value="closed" ${j.status === "closed" ? "selected" : ""}>Encerrada</option></select></div>` : ""}<p class="form-error" id="form-error" tabindex="-1" role="alert"></p><div class="form-actions"><a class="button-outline" href="/painel" data-link>Cancelar</a><button class="button" type="submit">${j.id ? "Salvar alterações" : "Publicar vaga"}</button></div></form>`;
async function editJob(id) {
  if (!user || user.role !== "recruiter") return navigate("/painel");
  const j = id ? (await api(`/jobs/${id}`)).job : null;
  if (j && j.recruiter_id !== user.id) return notFound();
  return shell(
    `<div class="page-shell"><div class="container"><div class="crumb"><a href="/painel" data-link>Meu painel</a> / ${j ? "Editar vaga" : "Nova vaga"}</div><div class="page-heading"><div><span class="eyebrow">${j ? "Atualizar oportunidade" : "Publicar oportunidade"}</span><h1>${j ? "Editar vaga" : "Crie uma nova vaga"}</h1><p class="muted">Informações claras ajudam candidatos a decidir se a vaga combina com eles.</p></div></div><div class="content-grid"><div class="panel">${jobForm(j || {})}</div><aside class="panel"><h2>Dica para sua vaga</h2><p class="muted">Descreva responsabilidades, requisitos e formato de trabalho de maneira objetiva. Use o campo de acessibilidade para informar recursos e adaptações disponíveis.</p></aside></div></div></div>`,
  );
}
async function recruiterApplications(id) {
  if (!user || user.role !== "recruiter") return navigate("/painel");
  const { job, applications: rows } = await api(`/jobs/${id}/applications`);
  return shell(
    `<div class="page-shell"><div class="container"><div class="crumb"><a href="/painel" data-link>Meu painel</a> / Candidaturas</div><div class="page-heading"><div><span class="eyebrow">${e(job.company)}</span><h1>Candidaturas para ${e(job.title)}</h1><p class="muted">${rows.length} pessoa${rows.length === 1 ? "" : "s"} se candidatou${rows.length === 1 ? "" : "ram"}.</p></div><a class="button-outline" href="/vagas/${id}/editar" data-link>Editar vaga</a></div>${rows.length ? `<div class="content-grid"><div class="panel"><h2>Candidatos</h2>${rows.map((a) => `<article class="applicant"><div class="applicant-head"><div><h3>${e(a.name)}</h3><span class="muted">${e(a.headline || a.location || "Perfil de candidato")}</span></div>${status(a.status)}</div><p><strong>E-mail:</strong> <a class="text-link" href="mailto:${e(a.email)}">${e(a.email)}</a></p>${a.skills ? `<p><strong>Habilidades:</strong> ${e(a.skills)}</p>` : ""}${a.bio ? `<p><strong>Sobre:</strong> ${e(a.bio)}</p>` : ""}${a.accessibility ? `<p><strong>Acessibilidade:</strong> ${e(a.accessibility)}</p>` : ""}${a.message ? `<p><strong>Mensagem:</strong> ${e(a.message)}</p>` : ""}<div class="applicant-actions">${a.resume_name ? `<a class="text-link" href="/api/applications/${a.id}/resume">Baixar currículo ↓</a>` : ""}<label for="status-${a.id}">Etapa</label><select id="status-${a.id}" data-action="application-status" data-id="${a.id}">${["sent", "reviewing", "interview", "rejected"].map((s) => `<option value="${s}" ${a.status === s ? "selected" : ""}>${statusLabel[s]}</option>`).join("")}</select></div></article>`).join("")}</div><aside class="panel"><h2>Sobre esta vaga</h2><p>${e(job.location)} · ${e(job.workplace)}</p><p>${status(job.status)}</p><a class="text-link" href="/vagas/${id}" data-link>Ver publicação →</a></aside></div>` : empty("Nenhuma candidatura por enquanto", "Quando alguém se candidatar, o perfil aparecerá aqui.")}</div></div>`,
  );
}
const notFound = () =>
  shell(
    `<div class="page-shell"><div class="container">${empty("Página não encontrada", "O endereço pode ter mudado. Volte para a página inicial.", '<a class="button" href="/" data-link>Ir para o início</a>', "h1")}</div></div>`,
  );
function adaptDemoLinks() {
  if (!isDemo) return;
  app.querySelectorAll('a[data-link][href^="/"]').forEach((link) => {
    link.setAttribute("href", href(link.getAttribute("href")));
  });
}

let renderVersion = 0;
async function render(focusTarget) {
  const version = ++renderVersion;
  const p = route().pathname;
  const publicJobDetail = /^\/vagas\/\d+$/.test(p);
  let mainHadFocus;
  const finish = () => {
    const main = app.querySelector("main");
    if (main) main.tabIndex = -1;
    if (focusTarget) {
      window.scrollTo({ top: 0, behavior: "instant" });
      const target = app.querySelector(focusTarget) || main;
      if (target && target.tabIndex < 0) target.tabIndex = -1;
      target?.focus({ preventScroll: target === main });
    } else if (mainHadFocus) {
      main?.focus({ preventScroll: true });
    }
  };
  try {
    let html;
    if (p === "/") html = await landing();
    else if (isDemo && !publicJobDetail && p !== "/vagas" && p !== "/candidaturas") html = notFound();
    else if (p === "/entrar" || p === "/cadastro") html = auth(p.slice(1));
    else if (p === "/vagas") html = await jobsPage();
    else if (p === "/painel") html = await dashboard();
    else if (p === "/perfil") html = await profile();
    else if (p === "/candidaturas") html = await applicationsPage();
    else if (p === "/vagas/nova") html = await editJob();
    else if (/^\/vagas\/\d+\/editar$/.test(p))
      html = await editJob(p.split("/")[2]);
    else if (/^\/vagas\/\d+\/candidaturas$/.test(p))
      html = await recruiterApplications(p.split("/")[2]);
    else if (/^\/vagas\/\d+$/.test(p)) html = await jobDetail(p.split("/")[2]);
    else html = notFound();
    if (version !== renderVersion || typeof html !== "string") return;
    mainHadFocus = document.activeElement === app.querySelector("main");
    app.innerHTML = html;
    adaptDemoLinks();
    const label =
      {
        "/": "Seu próximo passo começa aqui",
        "/vagas": "Encontrar vagas",
        "/entrar": "Entrar",
        "/cadastro": "Criar conta",
        "/painel": "Meu painel",
        "/perfil": "Meu perfil",
        "/candidaturas": "Minhas candidaturas",
        "/vagas/nova": "Criar vaga",
      }[p] ||
      (p.endsWith("/editar")
        ? "Editar vaga"
        : p.endsWith("/candidaturas")
          ? "Candidaturas"
          : /^\/vagas\/\d+$/.test(p)
            ? app.querySelector(".detail-title")?.textContent || "Detalhes da vaga"
            : "Página não encontrada");
    document.title = `${label} | LunoJob`;
    finish();
  } catch (err) {
    if (version !== renderVersion) return;
    mainHadFocus = document.activeElement === app.querySelector("main");
    const jobMissing = publicJobDetail && err.status === 404;
    if (p === "/vagas" || publicJobDetail) {
      const title = jobMissing ? "Vaga não encontrada" : "Não foi possível carregar as vagas";
      const message = jobMissing
        ? "A vaga pode ter sido removida. Veja outras oportunidades disponíveis."
        : "Tente novamente em instantes.";
      const action = jobMissing
        ? '<a class="button" href="/vagas" data-link>Ver vagas</a>'
        : '<button class="button" type="button" data-retry-jobs>Tentar novamente</button>';
      app.innerHTML = shell(`<div class="page-shell"><div class="container">${empty(title, message, action, "h1")}</div></div>`);
      adaptDemoLinks();
      document.title = `${title} | LunoJob`;
      finish();
      return;
    }
    app.innerHTML = notFound();
    adaptDemoLinks();
    document.title = "Página não encontrada | LunoJob";
    finish();
    toast(err.message);
  }
}
function navigate(path, focusTarget = "#main h1") {
  history.pushState({}, "", href(path));
  render(focusTarget);
}
document.querySelector(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  app.querySelector("main")?.focus();
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !event.target.closest(".header-inner")) return;
  const menu = app.querySelector('.mobile-menu[aria-expanded="true"]');
  if (!menu) return;
  app.querySelector("#main-nav").classList.remove("open");
  menu.setAttribute("aria-expanded", "false");
  menu.focus();
});
document.addEventListener("click", async (ev) => {
  const toggle = ev.target.closest(".toggle-password");
  if (toggle) {
    const input = toggle.previousElementSibling;
    const show = toggle.getAttribute("aria-pressed") !== "true";
    input.type = show ? "text" : "password";
    toggle.setAttribute("aria-pressed", String(show));
    return;
  }
  const link = ev.target.closest("a[data-link]");
  if (link && !ev.defaultPrevented && ev.button === 0 &&
      !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey) {
    ev.preventDefault();
    if (unsaved() && !confirm("Sair sem salvar as alterações?")) return;
    navigate(link.getAttribute("href").replace(/^#/, ""), link.dataset.focus);
    return;
  }
  if (ev.target.closest("[data-retry-jobs]")) {
    render("#main");
    return;
  }
  const menu = ev.target.closest(".mobile-menu");
  if (menu) {
    const nav = document.getElementById("main-nav");
    nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(nav.classList.contains("open")));
    return;
  }
  const action = ev.target.closest("[data-action]");
  if (!action) return;
  try {
    if (action.dataset.action === "demo-start") {
      ({ user } = await post("/demo-start", {}));
      navigate(`/vagas/${action.dataset.id}?apply=1`);
      return;
    }
    if (action.dataset.action === "logout") {
      if (unsaved() && !confirm("Sair sem salvar as alterações?")) return;
      if (isDemo && !confirm("Reiniciar e apagar as candidaturas simuladas desta aba?")) return;
      await post("/logout", {});
      user = null;
      navigate("/");
      toast(isDemo ? "Demonstração reiniciada." : "Você saiu da sua conta.");
    }
    if (action.dataset.action === "withdraw") {
      if (!confirm("Retirar esta candidatura?")) return;
      await api(`/applications/${action.dataset.id}`, { method: "DELETE" });
      toast("Candidatura retirada.");
      render("#main h1");
    }
  } catch (err) {
    toast(err.message);
  }
});
document.addEventListener("change", async (ev) => {
  if (ev.target.name === "role") {
    const recruiter = ev.target.value === "recruiter",
      f = document.querySelector("#company-field"),
      input = document.querySelector("#company");
    f.hidden = !recruiter;
    input.required = recruiter;
  }
  if (ev.target.dataset.action === "application-status") {
    const select = ev.target;
    if (select.dataset.pendingStatus) {
      select.value = select.dataset.pendingStatus;
      return;
    }
    const next = select.value;
    const previous = [...select.options].find((option) => option.defaultSelected).value;
    select.dataset.pendingStatus = next;
    select.setAttribute("aria-busy", "true");
    try {
      await post(`/applications/${select.dataset.id}`, { status: next }, "PATCH");
      const badge = select.closest(".applicant").querySelector(".status");
      badge.classList.replace(previous, next);
      badge.textContent = statusLabel[next];
      for (const option of select.options) option.defaultSelected = option.value === next;
      select.value = next;
      toast("Etapa da candidatura atualizada.");
    } catch (err) {
      select.value = previous;
      toast(err.message);
    } finally {
      delete select.dataset.pendingStatus;
      select.removeAttribute("aria-busy");
    }
  }
  if (ev.target.id === "resume") {
    if (ev.target.dataset.uploading) return;
    const file = ev.target.files[0];
    if (!file) return;
    const errorBox = document.getElementById("resume-error");
    const resumeStatus = document.getElementById("resume-status");
    const submit = document.querySelector('#apply-form button[type="submit"]');
    if (file.size > 2 * 1024 * 1024 || !/\.(pdf|doc|docx)$/i.test(file.name)) {
      if (errorBox) {
        errorBox.textContent = "Escolha um arquivo PDF, DOC ou DOCX de até 2 MB.";
        ev.target.setAttribute("aria-invalid", "true");
        ev.target.value = "";
      } else {
        toast("O currículo deve estar em PDF, DOC ou DOCX e ter até 2 MB.");
      }
      return;
    }
    if (errorBox) errorBox.textContent = "";
    ev.target.removeAttribute("aria-invalid");
    if (resumeStatus) resumeStatus.textContent = "Enviando currículo…";
    const input = ev.target;
    input.dataset.uploading = "true";
    input.disabled = true;
    if (submit) {
      submit.form.dataset.uploading = "true";
      submit.setAttribute("aria-disabled", "true");
    }
    const enableUpload = () => {
      input.disabled = false;
      delete input.dataset.uploading;
      if (!submit) return;
      delete submit.form.dataset.uploading;
      if (!submit.form.dataset.submitting) submit.removeAttribute("aria-disabled");
    };
    const reader = new FileReader();
    const uploadFailed = (message) => {
      if (errorBox) {
        errorBox.textContent = message;
        ev.target.setAttribute("aria-invalid", "true");
        ev.target.value = "";
        if (resumeStatus) resumeStatus.textContent = user.resumeName ? `Currículo salvo: ${user.resumeName}` : "Nenhum currículo anexado.";
      } else toast(message);
    };
    reader.onerror = () => {
      uploadFailed("Não foi possível ler o arquivo. Escolha o currículo novamente.");
      enableUpload();
    };
    reader.onload = async () => {
      try {
        const { user: u } = await post("/me/resume", {
          name: file.name,
          type:
            file.type ||
            {
              pdf: "application/pdf",
              doc: "application/msword",
              docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            }[file.name.split(".").pop().toLowerCase()],
          data: String(reader.result).split(",")[1],
        });
        user = u;
        const download = document.getElementById("resume-download");
        if (download) download.hidden = false;
        if (resumeStatus) resumeStatus.textContent = `Currículo anexado: ${u.resumeName}`;
        else {
          toast("Currículo enviado.");
          render();
        }
      } catch (err) {
        uploadFailed(err.message);
      } finally {
        enableUpload();
      }
    };
    reader.readAsDataURL(file);
  }
});
document.addEventListener("submit", async (ev) => {
  const form = ev.target;
  if (
    ![
      "auth-form",
      "search-form",
      "apply-form",
      "profile-form",
      "job-form",
    ].includes(form.id)
  )
    return;
  ev.preventDefault();
  if (form.id === "search-form") {
    const q = new URLSearchParams(formData(form));
    navigate(`/vagas?${q}`, "#search-results");
    return;
  }
  const error = form.querySelector("#form-error");
  if (error) error.textContent = "";
  const button = form.querySelector("button[type=submit]");
  if (form.dataset.submitting || form.dataset.uploading) return;
  form.dataset.submitting = "true";
  if (button) button.setAttribute("aria-disabled", "true");
  form.setAttribute("aria-busy", "true");
  try {
    const b = formData(form);
    if (form.id === "auth-form") {
      const register = route().pathname === "/cadastro";
      const data = await post(register ? "/register" : "/login", b);
      user = data.user;
      const jobId = applicationJobId();
      navigate(jobId && user.role === "candidate" ? `/vagas/${jobId}?apply=1` : "/painel");
      toast(register ? "Conta criada com sucesso." : "Bem-vindo de volta!");
    }
    if (form.id === "apply-form") {
      await post("/applications", {
        jobId: Number(form.dataset.id),
      });
      navigate(`/vagas/${form.dataset.id}`);
      toast("Candidatura enviada.");
    }
    if (form.id === "profile-form") {
      if (form.dataset.step) {
        b.socialNetworks = [...form.querySelectorAll("[data-social]")].map((field) => field.value.trim()).filter(Boolean).join(", ");
        for (const field of form.querySelectorAll("[data-social]")) delete b[field.name];
      }
      const data = await post("/me", b, "PATCH");
      user = data.user;
      delete form.dataset.dirty;
      const step = Number(form.dataset.step);
      if (step && step < 4) {
        form.querySelector("#profile-status").textContent = "Progresso salvo.";
        changeProfileStep(form, step + 1);
      } else if (step === 4) {
        form.querySelector("#profile-status").textContent = "Perfil salvo.";
      } else {
        toast("Perfil atualizado.");
        render("#main h1");
      }
    }
    if (form.id === "job-form") {
      const id = form.dataset.id;
      const data = await post(
        id ? `/jobs/${id}` : "/jobs",
        b,
        id ? "PATCH" : "POST",
      );
      delete form.dataset.dirty;
      toast(id ? "Vaga atualizada." : "Vaga publicada.");
      navigate(`/vagas/${data.job.id}`);
    }
  } catch (err) {
    if (error) {
      error.textContent = err.message;
      error.focus();
    } else toast(err.message);
  } finally {
    delete form.dataset.submitting;
    form.removeAttribute("aria-busy");
    if (button && !form.dataset.uploading) button.removeAttribute("aria-disabled");
  }
});
window.addEventListener("popstate", () => render("#main h1"));
api("/me")
  .then((data) => {
    user = data.user;
    render();
  })
  .catch(() => render());

function socialField(number, value = "") {
  return field(`Link da rede social ${number}`, `social-${number}`, value, "text", false, 'inputmode="url" data-social');
}

function changeProfileStep(form, step) {
  form.querySelector(`#step-${form.dataset.step}`).hidden = true;
  form.dataset.step = step;
  const next = form.querySelector(`#step-${step}`);
  next.hidden = false;
  app.querySelector(".wizard-tabs [aria-current]").removeAttribute("aria-current");
  app.querySelector(`.wizard-tabs li:nth-child(${step})`).setAttribute("aria-current", "step");
  form.querySelector("#btn-wizard-prev").hidden = step === 1;
  form.querySelector("#btn-wizard-next").textContent = step === 4 ? "Salvar perfil" : "Salvar e continuar";
  next.querySelector("h2").focus();
}

// Acessibilidade e Máscaras
let fontScale = 1;
const root = document.documentElement;
const contrastButton = document.getElementById("btn-contrast");
function applyFontScale() {
  root.style.setProperty("--font-scale", fontScale);
  document.getElementById("btn-font-decrease").setAttribute("aria-disabled", String(fontScale === 1));
  document.getElementById("btn-font-increase").setAttribute("aria-disabled", String(fontScale === 2));
}

function applyContrast(enabled) {
  document.body.classList.toggle("high-contrast", enabled);
  contrastButton.setAttribute("aria-pressed", String(enabled));
}
try {
  const savedScale = Number(localStorage.getItem("lunojob-font-scale"));
  if (savedScale >= 1 && savedScale <= 2) fontScale = savedScale;
  applyContrast(localStorage.getItem("lunojob-contrast") === "true");
} catch {}
applyFontScale();

document.getElementById("vlibras-script").addEventListener("error", () => {
  document.getElementById("vlibras-fallback").hidden = false;
});
document.addEventListener("click", (ev) => {
  const fontButton = ev.target.closest("#btn-font-increase, #btn-font-decrease");
  if (fontButton && fontButton.getAttribute("aria-disabled") !== "true") {
    const step = fontButton.id === "btn-font-increase" ? 1 : -1;
    fontScale = (Math.round(fontScale * 10) + step) / 10;
    applyFontScale();
    try { localStorage.setItem("lunojob-font-scale", String(fontScale)); } catch {}
    document.querySelector("#font-status").textContent = `Tamanho do texto: ${Math.round(fontScale * 100)}%.`;
  }
  if (ev.target.id === "btn-contrast") {
    const enabled = contrastButton.getAttribute("aria-pressed") !== "true";
    applyContrast(enabled);
    try { localStorage.setItem("lunojob-contrast", String(enabled)); } catch {}
  }

  if (ev.target.id === "btn-wizard-prev") {
    const form = ev.target.form;
    changeProfileStep(form, Number(form.dataset.step) - 1);
  }
  if (ev.target.id === "btn-add-social") {
    const container = document.getElementById("social-networks-container");
    container.insertAdjacentHTML("beforeend", socialField(container.children.length + 1));
    container.lastElementChild.querySelector("input").focus();
  }

  if (ev.target.closest("#req-btn")) {
    const btn = ev.target.closest("#req-btn");
    const content = document.getElementById("req-content");
    const expanded = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", !expanded);
    if (expanded) {
      content.setAttribute("hidden", "");
    } else {
      content.removeAttribute("hidden");
    }
  }
});

const profileFormats = {
  cpf: [/^\d{3}\.\d{3}\.\d{3}-\d{2}$/, "Informe os 11 dígitos do CPF no formato 000.000.000-00."],
  phone: [/^(?:\(\d{2}\) ?|\d{2} ?)(?:\d{4,5}-?\d{4})$/, "Informe o número e o DDD, por exemplo (11) 99999-9999."],
  birthdate: [/^(?:0[1-9]|[12]\d|3[01])\/(?:0[1-9]|1[0-2])\/\d{4}$/, "Informe a data no formato DD/MM/AAAA."],
};

document.addEventListener("invalid", ({ target }) => {
  const form = target.form;
  if (!form?.matches("#auth-form, #profile-form, #job-form")) return;
  const id = `${target.id}-error`;
  if (!target.id) return;
  let error = document.getElementById(id);
  if (!error) {
    target.closest(".field").insertAdjacentHTML("beforeend", `<p id="${id}" class="form-error"></p>`);
    error = document.getElementById(id);
    target.setAttribute("aria-describedby", [target.getAttribute("aria-describedby"), id].filter(Boolean).join(" "));
  }
  target.setAttribute("aria-invalid", "true");
  error.textContent = target.validationMessage;
}, true);

document.addEventListener("input", ({ target }) => {
  const form = target.form;
  if (!form) return;
  if (form.id === "profile-form" || form.id === "job-form") form.dataset.dirty = "true";
  if (target.id in profileFormats) {
    const [format, message] = profileFormats[target.id];
    const value = target.value.trim();
    let valid = !value || format.test(value);
    if (valid && value && target.id === "birthdate") {
      const [day, month, year] = value.split("/").map(Number);
      const parsed = new Date(0);
      parsed.setUTCFullYear(year, month - 1, day);
      valid = year >= 1900 && parsed.getUTCDate() === day && parsed <= new Date();
    }
    target.setCustomValidity(valid ? "" : message);
  }
  if (form.id === "auth-form" && target.id === "password" && route().pathname === "/cadastro") {
    const value = target.value;
    const valid = value.length >= 8 && /[A-Z]/.test(value) && /[a-z]/.test(value) &&
      /[0-9]/.test(value) && /(\W|_)/.test(value);
    target.setCustomValidity(!value || valid ? "" : "Use os quatro requisitos de senha indicados abaixo do campo.");
  }
  if (target.validity?.valid && target.getAttribute("aria-invalid") === "true") {
    target.removeAttribute("aria-invalid");
    const error = document.getElementById(`${target.id}-error`);
    if (error) error.textContent = "";
  }
});

const unsaved = () => app.querySelector('form[data-dirty="true"]');
window.addEventListener("beforeunload", (event) => {
  if (unsaved()) event.preventDefault();
});
