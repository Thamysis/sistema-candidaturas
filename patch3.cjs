const fs = require('fs');

let appJs = fs.readFileSync('app.js', 'utf8');

const regexJobDetail = /async function jobDetail\(id\)\s*\{[\s\S]*?return shell\([\s\S]*?\);\s*\}/;

const newJobDetail = `
async function jobDetail(id) {
  const { job: j, application: a } = await api(\`/jobs/\${id}\`),
    owner = user?.role === "recruiter" && user.id === j.recruiter_id;
    
  if (user?.role === 'candidate' && j.status === 'open' && !a && new URLSearchParams(location.search).get('apply')) {
    return shell(\`<div class="page-shell"><div class="container" style="max-width: 600px;">
      <div class="panel">
        <h2>Candidate-se \u00E0 empresa \${e(j.company)}</h2>
        <p class="muted">P\u00E1gina 2 de 3</p>
        <div style="background:#ddd; height:8px; border-radius:4px; margin-bottom: 30px;">
          <div style="background:var(--brand); width:66%; height:100%; border-radius:4px;"></div>
        </div>
        
        <h3>Curr\u00EDculo</h3>
        <p>Envie um curr\u00EDculo recente.</p>
        <p class="muted"><small>Formatos aceitos: DOC, DOCX ou PDF \u2022 Tamanho m\u00E1ximo: 2 MB</small></p>
        
        <div style="margin: 20px 0;">
          \${user.resumeName ? \`<div style="border:1px solid #ddd; padding:15px; border-radius:5px; display:flex; justify-content:space-between; align-items:center;">
            <div><strong>\${e(user.resumeName)}</strong><br><small class="muted">PDF</small></div>
            <label for="resume" class="text-link" style="cursor:pointer">Selecionar</label>
          </div>\` : \`<label class="button-outline" for="resume" style="cursor:pointer; display:inline-block">Carregar curr\u00EDculo</label>\`}
          
          <div id="resume-error" style="display:none; border: 1px solid #d32f2f; padding: 15px; border-radius: 5px; margin-top: 15px; background: #fffafaa0;">
            <strong style="color: #d32f2f;">N\u00E3o foi poss\u00EDvel enviar seu curr\u00EDculo</strong>
            <p style="font-size:0.9rem; margin:10px 0;">Verifique se o arquivo est\u00E1 em PDF, DOC ou DOCX e possui menos de 2 MB.<br>Se o arquivo estiver correto, tente novamente.</p>
            <div style="display:flex; gap:15px;">
              <label for="resume" class="text-link" style="color:#0056b3; cursor:pointer; font-weight:600">Escolher outro arquivo</label>
              <button type="button" class="text-link" style="color:#0056b3; cursor:pointer; font-weight:600; border:none; background:none; padding:0" onclick="document.getElementById('resume-error').style.display='none'">Tentar novamente</button>
            </div>
          </div>
          <input class="visually-hidden" id="resume" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
        </div>
        
        <form class="form" id="apply-form" data-id="\${id}">
           <div class="field" style="display:none"><textarea id="message" name="message" maxlength="1500"></textarea></div>
           <div style="display:flex; justify-content:space-between; align-items:center; margin-top:40px;">
             <a href="/vagas/\${id}" data-link style="color:#0056b3; font-weight:600; text-decoration:none;">Voltar</a>
             <button class="button" type="submit">Avan\u00E7ar</button>
           </div>
        </form>
      </div>
    </div></div>\`);
  }

  return shell(
    \`<div class="page-shell"><div class="container"><div class="crumb"><a href="/vagas" data-link>Vagas</a> / \${e(j.title)}</div><div class="content-grid"><article class="panel"><div class="job-meta"><span class="tag purple">\${e(j.workplace)}</span>\${status(j.status)}</div><h1 class="detail-title">\${e(j.title)}</h1><p class="muted">\${e(j.company)} \u00B7 \${e(j.location)} \u00B7 \${e(j.contract)}\${j.salary ? \` \u00B7 \${e(j.salary)}\` : ""}</p><div class="detail-section"><h2>Sobre a vaga</h2><p class="detail-body">\${e(j.description)}</p></div>\${j.requirements ? \`<div class="detail-section"><h2>O que buscamos</h2><p class="detail-body">\${e(j.requirements)}</p></div>\` : ""}\${j.accessibility ? \`<div class="detail-section"><h2>Acessibilidade e adapta\u00E7\u00F5es</h2><p class="detail-body">\${e(j.accessibility)}</p></div>\` : ""}</article><aside class="side-stack"><div class="panel"><h2>\${owner ? "Gerencie esta vaga" : a ? "Sua candidatura" : "Gostou da oportunidade?"}</h2>\${owner ? \`<p class="muted">Edite a publica\u00E7\u00E3o ou acompanhe as candidaturas recebidas.</p><div class="form" style="gap:10px"><a class="button" href="/vagas/\${id}/candidaturas" data-link>Ver candidaturas</a><a class="button-outline" href="/vagas/\${id}/editar" data-link>Editar vaga</a></div>\` : a ? \`<p>Voc\u00EA se candidatou em \${date(a.created_at)}.</p>\${status(a.status)}<div style="margin-top:18px"><a class="text-link" href="/candidaturas" data-link>Ver minhas candidaturas \u2192</a></div>\` : user?.role === "candidate" ? (j.status === "open" ? \`<p class="muted">Apresente-se \u00E0 empresa. Sua mensagem \u00E9 opcional.</p><a class="button" href="/vagas/\${id}?apply=1" data-link>Candidatar-se</a>\` : "<p>Esta vaga n\u00E3o recebe mais candidaturas.</p>") : user?.role === "recruiter" ? "<p>Entre com uma conta de candidato para se candidatar.</p>" : \`<p class="muted">Crie uma conta de candidato para enviar sua candidatura.</p><a class="button" href="/cadastro" data-link>Criar conta</a>\`}</div><div class="notice">Na LunoJob, voc\u00EA pode informar necessidades de acessibilidade no seu perfil para ajudar a tornar o processo seletivo mais claro.</div></aside></div></div></div>\`
  );
}
`;

appJs = appJs.replace(regexJobDetail, newJobDetail.trim());

// Also update the resume file event listener in app.js to show the error box instead of toast.
const regexResumeEvent = /if \(ev\.target\.id === "resume"\) \{[\s\S]*?reader\.readAsDataURL\(file\);\s*\}/;
const newResumeEvent = `if (ev.target.id === "resume") {
    const file = ev.target.files[0];
    if (!file) return;
    const errorBox = document.getElementById('resume-error');
    if (file.size > 2 * 1024 * 1024 || !/\\.(pdf|doc|docx)$/i.test(file.name)) {
      if (errorBox) {
         errorBox.style.display = 'block';
         ev.target.value = ''; // Reset
      } else {
         toast("O curr\u00EDculo deve estar em PDF, DOC ou DOCX e ter at\u00E9 2 MB.");
      }
      return;
    }
    if (errorBox) errorBox.style.display = 'none';
    const reader = new FileReader();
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
        toast("Curr\u00EDculo enviado.");
        render();
      } catch (err) {
        if (errorBox) { errorBox.style.display = 'block'; } else toast(err.message);
      }
    };
    reader.readAsDataURL(file);
  }`;
  
appJs = appJs.replace(regexResumeEvent, newResumeEvent);

fs.writeFileSync('app.js', appJs);
