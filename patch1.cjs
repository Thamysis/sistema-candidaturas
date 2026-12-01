const fs = require('fs');

let appJs = fs.readFileSync('app.js', 'utf8');

// 1. Patch auth function
const newAuth = `
function auth(kind) {
  const register = kind === "cadastro",
    recruiter = new URLSearchParams(location.search).get("perfil") === "recruiter";
  
  const checklist = register ? \`
  <div class="password-checklist" style="margin-top:10px; color:#555;">
    <small style="display:block;margin-bottom:5px">Sua senha deve conter:</small>
    <ul style="list-style:none;padding:0;margin:0;font-size:0.85rem;line-height:1.5;">
      <li id="chk-len" style="color:inherit">✓ Pelo menos 8 caracteres</li>
      <li id="chk-case" style="color:inherit">✓ Uma letra maiúscula e uma minúscula</li>
      <li id="chk-num" style="color:inherit">✓ Pelo menos um número</li>
      <li id="chk-spec" style="color:inherit">✓ Pelo menos um caractere especial</li>
    </ul>
  </div>\` : "";

  return shell(
    \`<div class="auth-layout"><aside class="auth-side"><span class="eyebrow">LunoJob</span><h2>\${register ? "Uma nova conexão começa com você." : "Bom ter você de volta."}</h2><p>\${register ? "Crie sua conta para descobrir oportunidades ou encontrar pessoas para a sua equipe." : "Acesse seu espaço para continuar de onde parou."}</p></aside><div class="auth-panel"><div class="auth-card"><h1>\${register ? "Crie sua conta" : "Entre na sua conta"}</h1><p>\${register ? "Escolha como você quer usar a LunoJob." : "Acompanhe suas oportunidades e candidaturas."}</p><form class="form" id="auth-form">\${register ? \`<fieldset class="field" style="border:0;padding:0;margin:0"><legend style="font-weight:700;font-size:.88rem;margin-bottom:7px">Quero usar como</legend><div class="radio-row"><label class="role-option"><input type="radio" name="role" value="candidate" \${recruiter ? "" : "checked"}> Candidato</label><label class="role-option"><input type="radio" name="role" value="recruiter" \${recruiter ? "checked" : ""}> Recrutador</label></div></fieldset><div class="field"><label for="name">Nome completo</label><input id="name" name="name" autocomplete="name" required minlength="2"></div><div class="field" id="company-field" \${recruiter ? "" : "hidden"}><label for="company">Nome da empresa</label><input id="company" name="company" autocomplete="organization" \${recruiter ? "required" : ""}></div>\` : ""}<div class="field"><label for="email">E-mail</label><input id="email" name="email" type="email" autocomplete="email" required></div><div class="field" style="position:relative"><label for="password">Senha</label><input id="password" name="password" type="password" autocomplete="\${register ? "new-password" : "current-password"}" required \${register ? 'minlength="8"' : ""} style="padding-right:40px"><button type="button" class="toggle-password" style="position:absolute;right:10px;top:28px;background:none;border:none;cursor:pointer;font-size:1rem;" aria-label="Mostrar/ocultar senha">👁️</button>\${checklist}</div><p class="form-error" id="form-error" role="alert"></p><button class="button" type="submit">\${register ? "Cadastre-se" : "Entrar"}</button></form><p class="auth-switch">\${register ? 'Já tem conta? <a class="text-link" href="/entrar" data-link>Entrar</a>' : 'Ainda não tem conta? <a class="text-link" href="/cadastro" data-link>Criar conta</a>'}</p></div></div></div>\`,
    false,
  );
}
`;

appJs = appJs.replace(/function auth\(kind\)\s*\{[\s\S]*?return shell\([\s\S]*?false,\s*\);\s*\}/, newAuth.trim());


// 2. Add event listeners for password toggle and checklist
const newEvents = `
document.addEventListener("click", async (ev) => {
  if (ev.target.closest('.toggle-password')) {
    const btn = ev.target.closest('.toggle-password');
    const input = btn.previousElementSibling;
    if (input.type === 'password') {
      input.type = 'text';
      btn.style.opacity = '0.5';
    } else {
      input.type = 'password';
      btn.style.opacity = '1';
    }
    return;
  }
`;
appJs = appJs.replace(/document\.addEventListener\("click",\s*async\s*\(ev\)\s*=>\s*\{/, newEvents.trim());

const newInputEvent = `
document.addEventListener("input", (ev) => {
  if (ev.target.id === 'password' && location.pathname === '/cadastro') {
    const val = ev.target.value;
    const len = document.getElementById('chk-len');
    const caseChk = document.getElementById('chk-case');
    const num = document.getElementById('chk-num');
    const spec = document.getElementById('chk-spec');
    
    if (len) len.style.color = val.length >= 8 ? 'green' : 'inherit';
    if (caseChk) caseChk.style.color = (/[a-z]/.test(val) && /[A-Z]/.test(val)) ? 'green' : 'inherit';
    if (num) num.style.color = /[0-9]/.test(val) ? 'green' : 'inherit';
    if (spec) spec.style.color = /[!@#$%^&*(),.?":{}|<>]/.test(val) ? 'green' : 'inherit';
  }
});
`;
appJs = appJs + '\n' + newInputEvent;


// Write changes
fs.writeFileSync('app.js', appJs);
