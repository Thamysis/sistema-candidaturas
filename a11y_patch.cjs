const fs = require('fs');

// 1. INDEX.HTML
let html = fs.readFileSync('index.html', 'utf8');
if (!html.includes('a11y-toolbar')) {
  html = html.replace('<body>', '<body>\n<nav aria-label="Ferramentas de acessibilidade" class="a11y-toolbar" style="display:flex; gap:10px; padding:10px; background:#eee; justify-content:flex-end; align-items:center;">\n  <button id="btn-contrast" aria-pressed="false" style="padding:8px 12px; font-weight:bold; cursor:pointer; min-height:44px; min-width:44px; border:1px solid #ccc; border-radius:4px; background:#fff; color:#333;">Alto Contraste</button>\n  <button id="btn-font-decrease" aria-label="Diminuir texto" style="padding:8px 12px; font-weight:bold; cursor:pointer; min-height:44px; min-width:44px; border:1px solid #ccc; border-radius:4px; background:#fff; color:#333;">A-</button>\n  <button id="btn-font-increase" aria-label="Aumentar texto" style="padding:8px 12px; font-weight:bold; cursor:pointer; min-height:44px; min-width:44px; border:1px solid #ccc; border-radius:4px; background:#fff; color:#333;">A+</button>\n</nav>\n');
  html = html.replace('</body>', '\n<div vw class="enabled"><div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div></div>\n<script src="https://vlibras.gov.br/app/vlibras-plugin.js"></script>\n<script>new window.VLibras.Widget("https://vlibras.gov.br/app");</script>\n</body>');
  fs.writeFileSync('index.html', html);
}

// 2. STYLES.CSS
let css = fs.readFileSync('styles.css', 'utf8');
if (!css.includes('--font-scale')) {
  const cssAdditions = `
/* Acessibilidade WCAG 2.2 - Pessoa Idosa */
:root { --font-scale: 1; }
body { font-size: calc(1rem * var(--font-scale)); transition: background-color 0.3s, color 0.3s; }
body.high-contrast {
  --brand: #ffff00;
  --brand-hover: #e6e600;
  --text-color: #ffffff;
  --bg-color: #000000;
  --card-bg: #111111;
  --border-color: #444444;
  background-color: var(--bg-color);
  color: var(--text-color);
}
body.high-contrast * {
  background-color: transparent !important;
  color: #ffffff !important;
  border-color: #ffff00 !important;
}
body.high-contrast .a11y-toolbar { background: #000 !important; border-bottom: 2px solid #ff0 !important; }
body.high-contrast button { background: #000 !important; color: #ff0 !important; border: 2px solid #ff0 !important; }
body.high-contrast .button { background: #ff0 !important; color: #000 !important; font-weight: bold; }
body.high-contrast input, body.high-contrast select, body.high-contrast textarea { background: #000 !important; color: #fff !important; border: 2px solid #fff !important; }

:focus-visible { outline: 4px solid var(--brand) !important; outline-offset: 4px; }
input, select, textarea, button, .button, .button-outline, .role-option { min-height: 44px; } /* WCAG Target Size */
@media (max-width: 768px) { 
  .field-row { flex-direction: column; gap: 15px; } 
}
`;
  fs.writeFileSync('styles.css', css + cssAdditions);
}

// 3. APP.JS
let appJs = fs.readFileSync('app.js', 'utf8');

if (!appJs.includes('btn-font-increase')) {
  const a11yLogic = `\n
// Acessibilidade e Máscaras
let fontScale = 1;
document.addEventListener('click', (ev) => {
  if (ev.target.id === 'btn-font-increase') {
    if (fontScale < 1.5) fontScale += 0.1;
    document.documentElement.style.setProperty('--font-scale', fontScale);
  }
  if (ev.target.id === 'btn-font-decrease') {
    if (fontScale > 0.9) fontScale -= 0.1;
    document.documentElement.style.setProperty('--font-scale', fontScale);
  }
  if (ev.target.id === 'btn-contrast') {
    const isHighContrast = document.body.classList.toggle('high-contrast');
    ev.target.setAttribute('aria-pressed', isHighContrast);
  }
  
  if (ev.target.closest('#req-btn')) {
    const btn = ev.target.closest('#req-btn');
    const content = document.getElementById('req-content');
    const expanded = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', !expanded);
    if (expanded) {
      content.setAttribute('hidden', '');
    } else {
      content.removeAttribute('hidden');
    }
  }
});

document.addEventListener('input', (ev) => {
  if (ev.target.id === 'cpf') {
    let v = ev.target.value.replace(/\\D/g, '');
    if (v.length > 11) v = v.slice(0, 11);
    ev.target.value = v.replace(/(\\d{3})(\\d{3})?(\\d{3})?(\\d{2})?/, (m, p1, p2, p3, p4) => p1 + (p2 ? '.'+p2 : '') + (p3 ? '.'+p3 : '') + (p4 ? '-'+p4 : ''));
    
    const errorDiv = document.getElementById('cpf-error-region');
    if (errorDiv) {
       if (v.length > 0 && v.length < 11) errorDiv.textContent = 'CPF incompleto. Digite os 11 n\\u00FAmeros.';
       else errorDiv.textContent = '';
    }
  }
  if (ev.target.id === 'phone') {
    let v = ev.target.value.replace(/\\D/g, '');
    if (v.length > 11) v = v.slice(0, 11);
    ev.target.value = v.replace(/(\\d{2})(\\d{4,5})?(\\d{4})?/, (m, p1, p2, p3) => '(' + p1 + (p2 ? ') '+p2 : '') + (p3 ? '-'+p3 : ''));
  }
});\n`;
  appJs += a11yLogic;
}

// Replace requirements block with WAI-ARIA Accordion
const reqRegex = /\$\{j\.requirements \? `<div class="detail-section"><h2>O que buscamos<\/h2><p class="detail-body">\$\{e\(j\.requirements\)\}<\/p><\/div>` : ""\}/;
const accessibleReq = `\${j.requirements ? \`<div class="detail-section"><h2 class="accordion-header" style="margin-bottom:0;"><button type="button" aria-expanded="false" aria-controls="req-content" id="req-btn" style="width:100%; text-align:left; background:var(--brand); color:#fff; border:none; padding:15px; font-size:1.1rem; border-radius:5px; cursor:pointer; display:flex; justify-content:space-between; align-items:center;">Ver requisitos da vaga <span aria-hidden="true">\u25BC</span></button></h2><div id="req-content" role="region" aria-labelledby="req-btn" hidden style="padding:15px; border:1px solid #ddd; border-top:none; border-radius:0 0 5px 5px;"><p class="detail-body">\${e(j.requirements)}</p></div></div>\` : ""}`;
appJs = appJs.replace(reqRegex, accessibleReq);

// Add real placeholder image with ALT text to job detail
const titleRegex = /<h1 class="detail-title">\$\{e\(j\.title\)\}<\/h1>/;
const titleWithImage = `<img src="https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=800&q=80" alt="Equipe de trabalho em ambiente acolhedor e iluminado" style="width:100%; height:200px; object-fit:cover; border-radius:8px; margin-bottom:20px;"><p style="font-size:0.8rem; text-align:right; margin-top:-15px; margin-bottom:20px; color:#666;">(Imagem ilustrativa via Unsplash)</p><h1 class="detail-title">\${e(j.title)}</h1>`;
appJs = appJs.replace(titleRegex, titleWithImage);

// Add aria-live region to CPF field
const cpfFieldRegex = /\$\{field\("CPF \*", "cpf", user\.cpf \|\| "", "text", true, 'placeholder="000\.000\.000-00"'\)\}/;
const cpfFieldWithAriaLive = `\${field("CPF *", "cpf", user.cpf || "", "text", true, 'placeholder="000.000.000-00"')}<div aria-live="polite" aria-atomic="true" id="cpf-error-region" class="error-text" style="color:#d32f2f; font-weight:bold; font-size:0.9rem; margin-top:-10px; margin-bottom:15px; min-height:20px;"></div>`;
appJs = appJs.replace(cpfFieldRegex, cpfFieldWithAriaLive);

// Change vague labels to direct, actionable phrasing
appJs = appJs.replace(/>Enviar curr\\u00EDculo</g, ">Clique aqui para escolher seu curr\\u00EDculo no computador<");
appJs = appJs.replace(/>Carregar curr\\u00EDculo</g, ">Clique aqui para escolher seu curr\\u00EDculo no computador<");

fs.writeFileSync('app.js', appJs);
