const fs = require('fs');
let css = fs.readFileSync('styles.css', 'utf8');

// 1. Darken --muted for much better contrast (AAA level)
css = css.replace(/--muted:#66758a;/g, '--muted:#475467;');

// 2. Darken --line to improve boundaries of cards/panels
css = css.replace(/--line:#dfe5ed;/g, '--line:#94a3b8;');

// 3. Darken input borders from #cbd5e1 to #64748b (WCAG 3:1 for UI elements)
css = css.replace(/border:1px solid #cbd5e1;/g, 'border:2px solid #64748b;');

// 4. Improve default text link contrast and hover states
// Make .text-link always underlined, or underline on hover for .nav a
css = css.replace(/\.nav a:hover,\.text-link:hover\{color:var\(--lilac\)\}/g, 
  '.nav a:hover, .text-link:hover { color: var(--lilac-dark); text-decoration: underline; text-underline-offset: 4px; }');
  
// Ensure .text-link has an underline by default for better affordance
css = css.replace(/\.text-link\{color:var\(--lilac-dark\);font-weight:800\}/g, 
  '.text-link { color: var(--lilac-dark); font-weight: 800; text-decoration: underline; text-underline-offset: 4px; }');

// 5. Thicker borders for inputs by default
css = css.replace(/\.feature\{padding:30px;background:white;border:1px solid var\(--line\)/g, 
  '.feature{padding:30px;background:white;border:2px solid var(--line)');
css = css.replace(/\.job-card\{background:white;border:1px solid var\(--line\)/g, 
  '.job-card{background:white;border:2px solid var(--line)');
css = css.replace(/\.panel\{background:white;border:1px solid var\(--line\)/g, 
  '.panel{background:white;border:2px solid var(--line)');

// 6. Make buttons more distinct on hover
css = css.replace(/\.button:hover\{background:var\(--lilac-dark\)/g, 
  '.button:hover{background:var(--navy); color: white;');
css = css.replace(/\.button-outline:hover\{border-color:var\(--lilac\);color:var\(--lilac\)\}/g, 
  '.button-outline:hover{border-color:var(--navy);color:var(--navy);background:#f1f5f9;}');

// 7. Adjust the a11y toolbar buttons in default mode for better hover
const hoverToolbar = `
.a11y-toolbar button:hover {
  background: var(--navy) !important;
  color: white !important;
  border-color: var(--navy) !important;
}
.a11y-toolbar button:focus-visible {
  outline: 4px solid var(--lilac-dark) !important;
}
`;
if (!css.includes('.a11y-toolbar button:hover')) {
  css += hoverToolbar;
}

// 8. Fix empty states border to have better contrast
css = css.replace(/border:1px dashed #c5d0dd;/g, 'border:2px dashed #64748b;');

fs.writeFileSync('styles.css', css);
