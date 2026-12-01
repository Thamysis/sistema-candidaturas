const fs = require('fs');

let appJs = fs.readFileSync('app.js', 'utf8');

// The tricky part is replacing the entire async function profile() { ... } block
// We can use a regex to match it.
const regex = /async function profile\(\)\s*\{[\s\S]*?return shell\([\s\S]*?false,\s*\);\s*\}\s*catch[^{]*\{[^}]*\}[^}]*\}/;
// Oh wait, profile doesn't have a try-catch inside it. Let's look at it again.

const regexProfile = /async function profile\(\)\s*\{[\s\S]*?return shell\([\s\S]*?\);\s*\}/;

const newProfile = `async function profile() {
  if (!user) return navigate("/entrar");

  if (user.role === "recruiter") {
    return shell(
      \`<div class="page-shell"><div class="container"><div class="page-heading"><div><span class="eyebrow">Minha conta</span><h1>Meu perfil</h1><p class="muted">Mantenha suas informa\u00E7\u00F5es atualizadas.</p></div></div><div class="content-grid"><div class="panel"><form id="profile-form" class="form"><div class="field-row">\${field("Nome completo", "name", user.name, "text", true, 'autocomplete="name"')}\${field("Localiza\u00E7\u00E3o", "location", user.location, "text", false, 'placeholder="Cidade, estado"')}</div>\${field("Empresa", "company", user.company, "text", true, 'autocomplete="organization"')}\${field("Cargo na empresa", "headline", user.headline, "text", false, 'placeholder="Ex.: Designer de produto"')}<div class="field"><label for="bio">Sobre a empresa</label><textarea id="bio" name="bio" maxlength="2000" placeholder="Conte um pouco mais">\${e(user.bio)}</textarea></div><p class="form-error" id="form-error" role="alert"></p><div class="form-actions"><button class="button" type="submit">Salvar perfil</button></div></form></div><aside class="side-stack"><div class="panel profile-preview"><span class="initial">\${e(user.name.slice(0, 2).toUpperCase())}</span><h2>\${e(user.name)}</h2><p class="muted">\${e(user.headline || "Seu t\u00EDtulo profissional aparecer\u00E1 aqui.")}</p><p>\${e(user.location)}</p></div></aside></div></div></div>\`
    );
  }

  // Candidate wizard
  return shell(
    \`<div class="page-shell">
      <div class="container">
        <div class="page-heading">
          <div><span class="eyebrow">Etapa 2 de 3 \u2014 Dados do curr\u00EDculo</span><h1>Informa\u00E7\u00F5es pessoais</h1></div>
        </div>
        
        <div class="wizard-tabs" style="display:flex;gap:20px;border-bottom:3px solid #eee;margin-bottom:30px;padding-bottom:10px;">
          <strong style="color:var(--brand);border-bottom:3px solid var(--brand);padding-bottom:10px;margin-bottom:-13px;">2.1 Informa\u00E7\u00F5es pessoais</strong>
          <span style="color:#777">2.2 Experi\u00EAncia</span>
          <span style="color:#777">2.3 Forma\u00E7\u00E3o</span>
          <span style="color:#777">2.4 Informa\u00E7\u00F5es adicionais</span>
        </div>

        <div class="content-grid">
          <div class="panel">
            <form id="profile-form" class="form">
              <div class="field-row">
                \${field("Nome completo *", "name", user.name, "text", true)}
              </div>
              <div class="field-row">
                \${field("CPF *", "cpf", user.cpf || "", "text", true, 'placeholder="000.000.000-00"')}
                \${field("Telefone *", "phone", user.phone || "", "text", true, 'placeholder="(00) 00000-0000"')}
              </div>
              <div class="field-row">
                \${field("Data de nascimento *", "birthdate", user.birthdate || "", "text", true, 'placeholder="DD/MM/AAAA"')}
                <div class="field"><label for="civilStatus">Estado civil</label><select id="civilStatus" name="civilStatus" class="input"><option value="">Selecione</option><option value="Solteiro(a)" \${user.civilStatus==='Solteiro(a)'?'selected':''}>Solteiro(a)</option><option value="Casado(a)" \${user.civilStatus==='Casado(a)'?'selected':''}>Casado(a)</option></select></div>
              </div>
              
              <div style="background:#eefdf4; color:#0b6b36; padding:15px; border-radius:5px; margin: 20px 0;">
                <strong>\u2713 Seu progresso \u00E9 salvo automaticamente</strong><br>
                <small>Voc\u00EA pode voltar e continuar o preenchimento depois.</small>
              </div>

              <div class="field">
                <label>Redes sociais (opcional)</label>
                <button type="button" class="button-outline" style="width:auto">+ Adicionar rede social</button>
              </div>

              <p class="form-error" id="form-error" role="alert"></p>
              <div class="form-actions" style="display:flex; justify-content:space-between; align-items:center;">
                <a href="/painel" data-link style="color:#555;text-decoration:none;">\u2190 Voltar</a>
                <button class="button" type="submit">Salvar e continuar</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>\`
  );
}`;

appJs = appJs.replace(regexProfile, newProfile);

const newAutoSave = `
// Auto save
document.addEventListener("input", (ev) => {
  if (ev.target.closest('#profile-form')) {
    clearTimeout(window.profileSaveTimer);
    window.profileSaveTimer = setTimeout(() => {
      const form = document.querySelector('#profile-form');
      if (form) {
        const b = formData(form);
        post("/me", b, "PATCH").then(data => {
          user = data.user;
        }).catch(console.error);
      }
    }, 1000);
  }
});
`;

appJs = appJs + '\\n' + newAutoSave;
fs.writeFileSync('app.js', appJs);
