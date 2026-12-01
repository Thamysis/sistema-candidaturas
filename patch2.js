const fs = require('fs');

let appJs = fs.readFileSync('app.js', 'utf8');

const newProfile = `
async function profile() {
  if (!user) return navigate("/entrar");

  if (user.role === "recruiter") {
    // Keep original recruiter profile
    return shell(
      \`<div class="page-shell"><div class="container"><div class="page-heading"><div><span class="eyebrow">Minha conta</span><h1>Meu perfil</h1><p class="muted">Mantenha suas informações atualizadas.</p></div></div><div class="content-grid"><div class="panel"><form id="profile-form" class="form"><div class="field-row">\${field("Nome completo", "name", user.name, "text", true, 'autocomplete="name"')}\${field("Localização", "location", user.location, "text", false, 'placeholder="Cidade, estado"')}</div>\${field("Empresa", "company", user.company, "text", true, 'autocomplete="organization"')}\${field("Cargo na empresa", "headline", user.headline, "text", false, 'placeholder="Ex.: Designer de produto"')}<div class="field"><label for="bio">Sobre a empresa</label><textarea id="bio" name="bio" maxlength="2000" placeholder="Conte um pouco mais">\${e(user.bio)}</textarea></div><p class="form-error" id="form-error" role="alert"></p><div class="form-actions"><button class="button" type="submit">Salvar perfil</button></div></form></div><aside class="side-stack"><div class="panel profile-preview"><span class="initial">\${e(user.name.slice(0, 2).toUpperCase())}</span><h2>\${e(user.name)}</h2><p class="muted">\${e(user.headline || "Seu título profissional aparecerá aqui.")}</p><p>\${e(user.location)}</p></div></aside></div></div></div>\`
    );
  }

  // Candidate wizard
  return shell(
    \`<div class="page-shell">
      <div class="container">
        <div class="page-heading">
          <div><span class="eyebrow">Etapa 2 de 3 — Dados do currículo</span><h1>Informações pessoais</h1></div>
        </div>
        
        <div class="wizard-tabs" style="display:flex;gap:20px;border-bottom:3px solid #eee;margin-bottom:30px;padding-bottom:10px;">
          <strong style="color:var(--brand);border-bottom:3px solid var(--brand);padding-bottom:10px;margin-bottom:-13px;">2.1 Informações pessoais</strong>
          <span style="color:#777">2.2 Experiência</span>
          <span style="color:#777">2.3 Formação</span>
          <span style="color:#777">2.4 Informações adicionais</span>
        </div>

        <div class="content-grid">
          <div class="panel">
            <form id="profile-form" class="form">
              <div class="field-row">
                \${field("Nome completo", "name", user.name, "text", true)}
              </div>
              <div class="field-row">
                \${field("CPF", "cpf", user.cpf || "", "text", true, 'placeholder="000.000.000-00"')}
                \${field("Telefone", "phone", user.phone || "", "text", true, 'placeholder="(00) 00000-0000"')}
              </div>
              <div class="field-row">
                \${field("Data de nascimento", "birthdate", user.birthdate || "", "text", true, 'placeholder="DD/MM/AAAA"')}
                <div class="field"><label for="civilStatus">Estado civil</label><select id="civilStatus" name="civilStatus"><option value="">Selecione</option><option value="Solteiro(a)" \${user.civilStatus==='Solteiro(a)'?'selected':''}>Solteiro(a)</option><option value="Casado(a)" \${user.civilStatus==='Casado(a)'?'selected':''}>Casado(a)</option></select></div>
              </div>
              
              <div style="background:#eefdf4; color:#0b6b36; padding:15px; border-radius:5px; margin: 20px 0;">
                <strong>✓ Seu progresso é salvo automaticamente</strong><br>
                <small>Você pode voltar e continuar o preenchimento depois.</small>
              </div>

              <div class="field">
                <label>Redes sociais (opcional)</label>
                <button type="button" class="button-outline" style="width:auto">+ Adicionar rede social</button>
              </div>

              <p class="form-error" id="form-error" role="alert"></p>
              <div class="form-actions" style="display:flex; justify-content:space-between; align-items:center;">
                <a href="/painel" data-link style="color:#555;text-decoration:none;">← Voltar</a>
                <button class="button" type="submit">Salvar e continuar</button>
              </div>
            </form>
          </div>
          
          <aside class="side-stack">
            <div class="panel">
              <h2>Meu currículo em arquivo</h2>
              <p class="muted">Você também pode enviar um PDF, DOC ou DOCX (até 2 MB).</p>
              \${user.resumeName ? \`<p><a class="text-link" href="/api/me/resume">\${e(user.resumeName)} ↓</a></p>\` : ""}
              <label class="button-outline" for="resume" style="cursor:pointer; display:block; text-align:center;">\${user.resumeName ? "Trocar currículo" : "Enviar currículo"}</label>
              <input class="visually-hidden" id="resume" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
            </div>
          </aside>
        </div>
      </div>
    </div>\`
  );
}
`;

appJs = appJs.replace(/async function profile\(\)\s*\{[\s\S]*?return shell\([\s\S]*?false,\s*\);\s*\}\s*catch\s*\(err\)\s*\{\s*app\.innerHTML\s*=\s*notFound\(\);\s*toast\(err\.message\);\s*\}\s*\}/, '');
// Wait, my regex might be wrong, I'll just use string replacement on the exact function definition.
