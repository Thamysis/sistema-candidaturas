const fs = require('fs');

let appJs = fs.readFileSync('app.js', 'utf8');

// 1. Update formData to handle multiple identical names (for dynamic social networks)
appJs = appJs.replace(
  /const formData = \(form\) => Object\.fromEntries\(new FormData\(form\)\);/,
  `const formData = (form) => { const fd = new FormData(form); const obj = {}; for (const [k, v] of fd.entries()) { if (obj[k]) obj[k] += ', ' + v; else obj[k] = v; } return obj; };`
);

// 2. Add birthdate mask
const inputEventRegex = /if \(ev\.target\.id === 'phone'\) \{/;
appJs = appJs.replace(inputEventRegex, `if (ev.target.id === 'birthdate') {
    let v = ev.target.value.replace(/\\D/g, '');
    if (v.length > 8) v = v.slice(0, 8);
    ev.target.value = v.replace(/(\\d{2})(\\d{2})?(\\d{4})?/, (m, p1, p2, p3) => p1 + (p2 ? '/' + p2 : '') + (p3 ? '/' + p3 : ''));
  }
  if (ev.target.id === 'phone') {`);

// 3. Add wizard logic and social network add button logic
const clickEventAppends = `
  if (ev.target.id === 'btn-wizard-next') {
     if (window.currentWizardStep < 4) {
        document.getElementById(\`step-\${window.currentWizardStep}\`).setAttribute('hidden', '');
        document.getElementById(\`tab-\${window.currentWizardStep}\`).style.color = '#777';
        document.getElementById(\`tab-\${window.currentWizardStep}\`).style.borderBottom = 'none';
        document.getElementById(\`tab-\${window.currentWizardStep}\`).style.fontWeight = 'normal';
        
        window.currentWizardStep++;
        
        document.getElementById(\`step-\${window.currentWizardStep}\`).removeAttribute('hidden');
        document.getElementById(\`tab-\${window.currentWizardStep}\`).style.color = 'var(--brand)';
        document.getElementById(\`tab-\${window.currentWizardStep}\`).style.borderBottom = '3px solid var(--brand)';
        document.getElementById(\`tab-\${window.currentWizardStep}\`).style.fontWeight = 'bold';
        
        const titles = ["Informa\u00E7\u00F5es pessoais", "Experi\u00EAncia", "Forma\u00E7\u00E3o", "Informa\u00E7\u00F5es adicionais"];
        document.getElementById('wizard-title').textContent = titles[window.currentWizardStep - 1];
        
        if (window.currentWizardStep === 4) {
           ev.target.textContent = 'Concluir \u2713';
        }
     } else {
        // Finish wizard
        navigate('/painel');
        toast('Perfil conclu\u00EDdo com sucesso!');
     }
  }
  
  if (ev.target.id === 'btn-wizard-prev') {
     if (window.currentWizardStep > 1) {
        if (window.currentWizardStep === 4) {
           document.getElementById('btn-wizard-next').textContent = 'Avan\u00E7ar \u2192';
        }
        
        document.getElementById(\`step-\${window.currentWizardStep}\`).setAttribute('hidden', '');
        document.getElementById(\`tab-\${window.currentWizardStep}\`).style.color = '#777';
        document.getElementById(\`tab-\${window.currentWizardStep}\`).style.borderBottom = 'none';
        document.getElementById(\`tab-\${window.currentWizardStep}\`).style.fontWeight = 'normal';
        
        window.currentWizardStep--;
        
        document.getElementById(\`step-\${window.currentWizardStep}\`).removeAttribute('hidden');
        document.getElementById(\`tab-\${window.currentWizardStep}\`).style.color = 'var(--brand)';
        document.getElementById(\`tab-\${window.currentWizardStep}\`).style.borderBottom = '3px solid var(--brand)';
        document.getElementById(\`tab-\${window.currentWizardStep}\`).style.fontWeight = 'bold';
        
        const titles = ["Informa\u00E7\u00F5es pessoais", "Experi\u00EAncia", "Forma\u00E7\u00E3o", "Informa\u00E7\u00F5es adicionais"];
        document.getElementById('wizard-title').textContent = titles[window.currentWizardStep - 1];
     } else {
        navigate('/painel');
     }
  }

  if (ev.target.id === 'btn-add-social') {
     const container = document.getElementById('social-networks-container');
     const input = document.createElement('input');
     input.type = 'text';
     input.name = 'socialNetworks';
     input.placeholder = 'Link do LinkedIn, Facebook, etc.';
     container.appendChild(input);
     input.focus();
  }
`;
appJs = appJs.replace(/if \(ev\.target\.closest\('#req-btn'\)\) \{/, clickEventAppends + "\n  if (ev.target.closest('#req-btn')) {");

// 4. Fully replace async function profile() with the functional 4-step wizard
const profileRegex = /async function profile\(\)\s*\{[\s\S]*?\/\/ Candidate wizard[\s\S]*?return shell\([\s\S]*?\);\s*\}/;

const newProfileCode = `async function profile() {
  if (!user) return navigate("/entrar");

  if (user.role === "recruiter") {
    return shell(
      \`<div class="page-shell"><div class="container"><div class="page-heading"><div><span class="eyebrow">Minha conta</span><h1>Meu perfil</h1><p class="muted">Mantenha suas informa\u00E7\u00F5es atualizadas.</p></div></div><div class="content-grid"><div class="panel"><form id="profile-form" class="form"><div class="field-row">\${field("Nome completo", "name", user.name, "text", true, 'autocomplete="name"')}\${field("Localiza\u00E7\u00E3o", "location", user.location, "text", false, 'placeholder="Cidade, estado"')}</div>\${field("Empresa", "company", user.company, "text", true, 'autocomplete="organization"')}\${field("Cargo na empresa", "headline", user.headline, "text", false, 'placeholder="Ex.: Designer de produto"')}<div class="field"><label for="bio">Sobre a empresa</label><textarea id="bio" name="bio" maxlength="2000" placeholder="Conte um pouco mais">\${e(user.bio)}</textarea></div><p class="form-error" id="form-error" role="alert"></p><div class="form-actions"><button class="button" type="submit">Salvar perfil</button></div></form></div><aside class="side-stack"><div class="panel profile-preview"><span class="initial">\${e(user.name.slice(0, 2).toUpperCase())}</span><h2>\${e(user.name)}</h2><p class="muted">\${e(user.headline || "Seu t\u00EDtulo profissional aparecer\u00E1 aqui.")}</p><p>\${e(user.location)}</p></div></aside></div></div></div>\`
    );
  }

  // Candidate wizard
  window.currentWizardStep = 1;
  const socials = (user.socialNetworks || "").split(', ').filter(Boolean);
  const socialInputs = socials.length > 0 
    ? socials.map(s => \`<input type="text" name="socialNetworks" value="\${e(s)}">\`).join('')
    : \`<input type="text" name="socialNetworks" placeholder="Link do LinkedIn, Facebook, etc." value="">\`;

  return shell(
    \`<div class="page-shell">
      <div class="container">
        <div class="page-heading">
          <div><span class="eyebrow">Etapa 2 de 3 \u2014 Dados do curr\u00EDculo</span><h1 id="wizard-title">Informa\u00E7\u00F5es pessoais</h1></div>
        </div>
        
        <div class="wizard-tabs" style="display:flex;gap:20px;border-bottom:3px solid #eee;margin-bottom:30px;padding-bottom:10px;overflow-x:auto;">
          <strong id="tab-1" style="color:var(--brand);border-bottom:3px solid var(--brand);padding-bottom:10px;margin-bottom:-13px;white-space:nowrap;">2.1 Informa\u00E7\u00F5es pessoais</strong>
          <span id="tab-2" style="color:#777;white-space:nowrap;">2.2 Experi\u00EAncia</span>
          <span id="tab-3" style="color:#777;white-space:nowrap;">2.3 Forma\u00E7\u00E3o</span>
          <span id="tab-4" style="color:#777;white-space:nowrap;">2.4 Informa\u00E7\u00F5es adicionais</span>
        </div>

        <div class="content-grid">
          <div class="panel">
            <form id="profile-form" class="form">
              
              <div id="step-1" class="wizard-step">
                <div class="field-row">
                  \${field("Nome completo *", "name", user.name, "text", true)}
                </div>
                <div class="field-row">
                  \${field("CPF *", "cpf", user.cpf || "", "text", true, 'placeholder="000.000.000-00"')}
                  \${field("Telefone *", "phone", user.phone || "", "text", true, 'placeholder="(00) 00000-0000"')}
                </div>
                <div aria-live="polite" aria-atomic="true" id="cpf-error-region" class="error-text" style="color:#d32f2f; font-weight:bold; font-size:0.9rem; margin-top:-10px; margin-bottom:15px; min-height:20px;"></div>
                <div class="field-row">
                  \${field("Data de nascimento *", "birthdate", user.birthdate || "", "text", true, 'placeholder="DD/MM/AAAA"')}
                  <div class="field"><label for="civilStatus">Estado civil</label><select id="civilStatus" name="civilStatus" class="input"><option value="">Selecione</option><option value="Solteiro(a)" \${user.civilStatus==='Solteiro(a)'?'selected':''}>Solteiro(a)</option><option value="Casado(a)" \${user.civilStatus==='Casado(a)'?'selected':''}>Casado(a)</option><option value="Vi\u00FAvo(a)" \${user.civilStatus==='Vi\u00FAvo(a)'?'selected':''}>Vi\u00FAvo(a)</option></select></div>
                </div>
                
                <div class="field">
                  <label>Redes sociais (opcional)</label>
                  <div id="social-networks-container" style="display:flex;flex-direction:column;gap:10px;margin-bottom:10px;">
                    \${socialInputs}
                  </div>
                  <button type="button" class="button-outline" id="btn-add-social" style="width:auto">+ Adicionar rede social</button>
                </div>
              </div>

              <div id="step-2" class="wizard-step" hidden>
                <div class="field">
                  <label for="experience">Experi\u00EAncia Profissional</label>
                  <textarea id="experience" name="experience" maxlength="2000" placeholder="Onde voc\u00EA j\u00E1 trabalhou? Descreva suas atividades principais." style="min-height:200px;">\${e(user.experience || '')}</textarea>
                </div>
              </div>

              <div id="step-3" class="wizard-step" hidden>
                <div class="field">
                  <label for="education">Forma\u00E7\u00E3o Acad\u00EAmica e Cursos</label>
                  <textarea id="education" name="education" maxlength="2000" placeholder="Cursos, escolaridade, treinamentos que voc\u00EA fez." style="min-height:200px;">\${e(user.education || '')}</textarea>
                </div>
              </div>

              <div id="step-4" class="wizard-step" hidden>
                <div class="field">
                  <label for="bio">Sobre voc\u00EA</label>
                  <textarea id="bio" name="bio" maxlength="2000" placeholder="Conte um pouco sobre sua hist\u00F3ria e o que busca na pr\u00F3xima vaga.">\${e(user.bio || '')}</textarea>
                </div>
                <div class="field">
                  <label for="skills">Habilidades</label>
                  <input id="skills" name="skills" value="\${e(user.skills)}" placeholder="Ex.: atendimento, pacote office, vendas">
                  <small>Separe por v\u00EDrgulas.</small>
                </div>
                <div class="field">
                  <label for="accessibility">Acessibilidade no processo seletivo</label>
                  <textarea id="accessibility" name="accessibility" maxlength="1000" placeholder="Opcional: descreva adapta\u00E7\u00F5es que podem ajudar no processo (ex.: provas sem limite de tempo, ambiente acess\u00EDvel)">\${e(user.accessibility)}</textarea>
                  <small>Esta informa\u00E7\u00E3o ser\u00E1 vis\u00EDvel ao recrutador somente quando voc\u00EA se candidatar.</small>
                </div>
              </div>

              <div style="background:#eefdf4; color:#0b6b36; padding:15px; border-radius:5px; margin: 20px 0; border: 1px solid #b3e6c9;">
                <strong>\u2713 Seu progresso \u00E9 salvo automaticamente</strong><br>
                <small>Voc\u00EA pode voltar e continuar o preenchimento depois.</small>
              </div>

              <p class="form-error" id="form-error" role="alert"></p>
              <div class="form-actions" style="display:flex; justify-content:space-between; align-items:center; border-top: 1px solid #eee; padding-top: 20px; margin-top: 10px;">
                <button type="button" class="button-quiet" id="btn-wizard-prev" style="color:#555; font-weight:bold; min-height:44px;">\u2190 Voltar</button>
                <button class="button" type="button" id="btn-wizard-next" style="min-height:44px; padding-left: 30px; padding-right: 30px;">Avan\u00E7ar \u2192</button>
              </div>
            </form>
          </div>
          
          <aside class="side-stack">
            <div class="panel">
              <h2>Meu curr\u00EDculo em arquivo</h2>
              <p class="muted">Voc\u00EA tamb\u00E9m pode enviar um PDF, DOC ou DOCX (at\u00E9 2 MB).</p>
              \${user.resumeName ? \`<p><a class="text-link" href="/api/me/resume">\${e(user.resumeName)} \u2193</a></p>\` : ""}
              <label class="button-outline" for="resume" style="cursor:pointer; display:block; text-align:center;">\${user.resumeName ? "Trocar curr\u00EDculo" : "Clique aqui para escolher seu curr\u00EDculo no computador"}</label>
              <input class="visually-hidden" id="resume" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
            </div>
          </aside>
        </div>
      </div>
    </div>\`
  );
}`;

appJs = appJs.replace(profileRegex, newProfileCode);

fs.writeFileSync('app.js', appJs);
