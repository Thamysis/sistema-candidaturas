import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { seedPresentation } from './seed/presentation.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const databasePath = process.env.LUNO_DB_PATH || path.join(root, 'data', 'lunojob.sqlite');
if (databasePath !== ':memory:') await mkdir(path.dirname(databasePath), { recursive: true });
const db = new DatabaseSync(databasePath);
db.exec('PRAGMA busy_timeout=5000');
db.exec(`PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('candidate','recruiter')), company TEXT NOT NULL DEFAULT '', headline TEXT NOT NULL DEFAULT '', location TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL DEFAULT '', skills TEXT NOT NULL DEFAULT '', accessibility TEXT NOT NULL DEFAULT '', resume_name TEXT NOT NULL DEFAULT '', resume_type TEXT NOT NULL DEFAULT '', resume_data BLOB, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS jobs (id INTEGER PRIMARY KEY, recruiter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, company TEXT NOT NULL, location TEXT NOT NULL, workplace TEXT NOT NULL, contract TEXT NOT NULL, salary TEXT NOT NULL DEFAULT '', description TEXT NOT NULL, requirements TEXT NOT NULL DEFAULT '', accessibility TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS applications (id INTEGER PRIMARY KEY, job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE, candidate_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, message TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'sent' CHECK(status IN ('sent','reviewing','interview','rejected')), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(job_id,candidate_id));
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status,created_at);
CREATE INDEX IF NOT EXISTS idx_apps_candidate ON applications(candidate_id);
CREATE INDEX IF NOT EXISTS idx_apps_job ON applications(job_id);`);

// Atualiza instalações novas e bancos anteriores antes de receber requisições.
const profileColumns = ["cpf", "phone", "birthdate", "civil_status", "social_networks", "experience", "education"];
db.exec("BEGIN IMMEDIATE");
try {
  const existingColumns = new Set(db.prepare("PRAGMA table_info(users)").all().map(({ name }) => name));
  for (const column of profileColumns) {
    if (!existingColumns.has(column)) {
      db.exec(`ALTER TABLE users ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
    }
  }
  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
}

const PORT = Number(process.env.PORT || 3000);
const maxBody = 3 * 1024 * 1024;
const publicUser = (u) => u && ({ id:u.id, name:u.name, email:u.email, role:u.role, company:u.company, headline:u.headline, location:u.location, bio:u.bio, skills:u.skills, accessibility:u.accessibility, resumeName:u.resume_name, createdAt:u.created_at, cpf:u.cpf, phone:u.phone, birthdate:u.birthdate, civilStatus:u.civil_status, socialNetworks:u.social_networks, experience:u.experience, education:u.education });
const clean = (v, max=500) => String(v ?? '').trim().slice(0,max);
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const hashPassword = (p) => { const salt=randomBytes(16).toString('hex'); return `${salt}:${scryptSync(p,salt,64).toString('hex')}`; };
const verifyPassword = (p, stored) => { const [salt,hex]=stored.split(':'); const a=scryptSync(p,salt,64), b=Buffer.from(hex,'hex'); return a.length===b.length && timingSafeEqual(a,b); };
const tokenHash = (t) => createHash('sha256').update(t).digest('hex');
const send = (res, status, value, extra={}) => { res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', ...extra }); res.end(JSON.stringify(value)); };
const fail = (status, message) => { const e=new Error(message); e.status=status; throw e; };
const bodyOf = async (req) => { let chunks=[], size=0; for await (const c of req) { size+=c.length; if(size>maxBody) fail(413,'Arquivo ou formulário muito grande.'); chunks.push(c); } try { return JSON.parse(Buffer.concat(chunks).toString()||'{}'); } catch { fail(400,'Dados inválidos.'); } };
const sessionUser = (req) => { const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('luno_session='))?.slice(13); if(!token) return null; return db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?`).get(tokenHash(token),Date.now())||null; };
const need = (user,role) => { if(!user) fail(401,'Entre na sua conta para continuar.'); if(role && user.role!==role) fail(403,'Esta ação não está disponível para seu perfil.'); };
const setSession = (res,id) => { const token=randomBytes(32).toString('hex'); db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').run(tokenHash(token),id,Date.now()+7*86400000); res.setHeader('Set-Cookie',`luno_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${process.env.NODE_ENV==='production'?'; Secure':''}`); };
const jobRow = (j) => ({...j, applicantCount:Number(j.applicantCount||0)});
const routes = async (req,res,url,user) => {
  const method=req.method, p=url.pathname;
  if(method==='GET' && p==='/api/me') return send(res,200,{user:publicUser(user)});
  if(method==='POST' && p==='/api/register') { const b=await bodyOf(req), name=clean(b.name,100), email=clean(b.email,200).toLowerCase(), password=String(b.password||''), role=b.role, company=clean(b.company,120); if(name.length<2||!emailOk(email)||password.length<8||!/[A-Z]/.test(password)||!/[a-z]/.test(password)||!/[0-9]/.test(password)||!/(\W|_)/.test(password)||!['candidate','recruiter'].includes(role)||role==='recruiter'&&!company) fail(400,'Revise os dados de cadastro e a senha.'); if(db.prepare('SELECT id FROM users WHERE email=?').get(email)) fail(409,'Este e-mail já está cadastrado.'); const r=db.prepare('INSERT INTO users(name,email,password_hash,role,company) VALUES(?,?,?,?,?)').run(name,email,hashPassword(password),role,company); setSession(res,Number(r.lastInsertRowid)); return send(res,201,{user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(r.lastInsertRowid))}); }
  if(method==='POST' && p==='/api/login') { const b=await bodyOf(req), u=db.prepare('SELECT * FROM users WHERE email=?').get(clean(b.email,200).toLowerCase()); if(!u||!verifyPassword(String(b.password||''),u.password_hash)) fail(401,'E-mail ou senha incorretos.'); setSession(res,u.id); return send(res,200,{user:publicUser(u)}); }
  if(method==='POST' && p==='/api/logout') { const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('luno_session='))?.slice(13); if(token) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(tokenHash(token)); res.setHeader('Set-Cookie','luno_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'); return send(res,200,{ok:true}); }
  if(method==='PATCH' && p==='/api/me') { need(user); const b={...publicUser(user), ...await bodyOf(req)}, name=clean(b.name,100), location=clean(b.location,100), headline=clean(b.headline,140), bio=clean(b.bio,2000), skills=clean(b.skills,500), accessibility=clean(b.accessibility,1000), company=clean(b.company,120), cpf=clean(b.cpf,20), phone=clean(b.phone,30), birthdate=clean(b.birthdate,20), civilStatus=clean(b.civilStatus,50), socialNetworks=clean(b.socialNetworks,1000), experience=clean(b.experience,2000), education=clean(b.education,2000); if(name.length<2||(user.role==='recruiter'&&!company)) fail(400,'Preencha os campos obrigatórios.'); db.prepare('UPDATE users SET name=?,location=?,headline=?,bio=?,skills=?,accessibility=?,company=?,cpf=?,phone=?,birthdate=?,civil_status=?,social_networks=?,experience=?,education=? WHERE id=?').run(name,location,headline,bio,skills,accessibility,user.role==='recruiter'?company:'',cpf,phone,birthdate,civilStatus,socialNetworks,experience,education,user.id); return send(res,200,{user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(user.id))}); }
  if(method==='POST' && p==='/api/me/resume') { need(user,'candidate'); const b=await bodyOf(req), name=clean(b.name,180), mime=clean(b.type,100), data=String(b.data||''); if(!/\.(pdf|doc|docx)$/i.test(name)||!['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(mime)||!/^[-A-Za-z0-9+/=]+$/.test(data)) fail(400,'Escolha um PDF, DOC ou DOCX válido.'); const buffer=Buffer.from(data,'base64'); if(!buffer.length||buffer.length>2*1024*1024) fail(400,'O currículo deve ter até 2 MB.'); db.prepare('UPDATE users SET resume_name=?,resume_type=?,resume_data=? WHERE id=?').run(name,mime,buffer,user.id); return send(res,200,{user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(user.id))}); }
  if(method==='GET' && p==='/api/me/resume') { need(user,'candidate'); const u=db.prepare('SELECT resume_name,resume_type,resume_data FROM users WHERE id=?').get(user.id); if(!u.resume_data) fail(404,'Currículo não encontrado.'); res.writeHead(200,{'Content-Type':u.resume_type,'Content-Disposition':`attachment; filename="${u.resume_name.replace(/["\\]/g,'')}"`,'X-Content-Type-Options':'nosniff'}); return res.end(u.resume_data); }
  if(method==='GET' && p==='/api/jobs') { const mine=url.searchParams.get('mine')==='1'; if(mine) need(user,'recruiter'); const q=clean(url.searchParams.get('q'),100), location=clean(url.searchParams.get('location'),100), workplace=clean(url.searchParams.get('workplace'),40); const rows=db.prepare(`SELECT j.*, (SELECT COUNT(*) FROM applications a WHERE a.job_id=j.id) applicantCount FROM jobs j WHERE ${mine?'j.recruiter_id=?':'j.status=\'open\''} AND (?='' OR (j.title LIKE ? OR j.company LIKE ? OR j.description LIKE ?)) AND (?='' OR j.location LIKE ?) AND (?='' OR j.workplace=?) ORDER BY j.created_at DESC,j.id DESC LIMIT 100`).all(...(mine?[user.id]:[]),q,`%${q}%`,`%${q}%`,`%${q}%`,location,`%${location}%`,workplace,workplace).map(jobRow); return send(res,200,{jobs:rows}); }
  if(method==='POST' && p==='/api/jobs') { need(user,'recruiter'); const b=await bodyOf(req), title=clean(b.title,140), company=clean(b.company,120)||user.company, location=clean(b.location,100), workplace=clean(b.workplace,40), contract=clean(b.contract,50), salary=clean(b.salary,80), description=clean(b.description,5000), requirements=clean(b.requirements,2500), accessibility=clean(b.accessibility,1500); if(!title||!company||!location||!['Remoto','Híbrido','Presencial'].includes(workplace)||!contract||description.length<30) fail(400,'Preencha os campos obrigatórios da vaga. A descrição precisa de 30 caracteres.'); const r=db.prepare('INSERT INTO jobs(recruiter_id,title,company,location,workplace,contract,salary,description,requirements,accessibility) VALUES(?,?,?,?,?,?,?,?,?,?)').run(user.id,title,company,location,workplace,contract,salary,description,requirements,accessibility); return send(res,201,{job:db.prepare('SELECT * FROM jobs WHERE id=?').get(r.lastInsertRowid)}); }
  const jobMatch=p.match(/^\/api\/jobs\/(\d+)$/);
  if(jobMatch) { const id=Number(jobMatch[1]), job=db.prepare('SELECT * FROM jobs WHERE id=?').get(id); if(!job) fail(404,'Vaga não encontrada.'); if(method==='GET') { if(job.status==='closed' && (!user||user.id!==job.recruiter_id)) fail(404,'Vaga não encontrada.'); const application=user?.role==='candidate'?db.prepare('SELECT id,status,created_at FROM applications WHERE job_id=? AND candidate_id=?').get(id,user.id):null; return send(res,200,{job,application}); } if(method==='PATCH') { need(user,'recruiter'); if(job.recruiter_id!==user.id) fail(403,'Você só pode editar suas vagas.'); const b=await bodyOf(req), title=clean(b.title,140), company=clean(b.company,120), location=clean(b.location,100), workplace=clean(b.workplace,40), contract=clean(b.contract,50), salary=clean(b.salary,80), description=clean(b.description,5000), requirements=clean(b.requirements,2500), accessibility=clean(b.accessibility,1500), status=clean(b.status,20); if(!title||!company||!location||!['Remoto','Híbrido','Presencial'].includes(workplace)||!contract||description.length<30||!['open','closed'].includes(status)) fail(400,'Revise os dados da vaga.'); db.prepare('UPDATE jobs SET title=?,company=?,location=?,workplace=?,contract=?,salary=?,description=?,requirements=?,accessibility=?,status=? WHERE id=?').run(title,company,location,workplace,contract,salary,description,requirements,accessibility,status,id); return send(res,200,{job:db.prepare('SELECT * FROM jobs WHERE id=?').get(id)}); } }
  if(method==='POST' && p==='/api/applications') { need(user,'candidate'); const b=await bodyOf(req), id=Number(b.jobId), job=db.prepare('SELECT id,status FROM jobs WHERE id=?').get(id); if(!job||job.status!=='open') fail(404,'Esta vaga não está recebendo candidaturas.'); if(db.prepare('SELECT id FROM applications WHERE job_id=? AND candidate_id=?').get(id,user.id)) fail(409,'Você já se candidatou a esta vaga.'); const message=clean(b.message,1500); const r=db.prepare('INSERT INTO applications(job_id,candidate_id,message) VALUES(?,?,?)').run(id,user.id,message); return send(res,201,{application:db.prepare('SELECT * FROM applications WHERE id=?').get(r.lastInsertRowid)}); }
  if(method==='GET' && p==='/api/applications') { need(user,'candidate'); const rows=db.prepare('SELECT a.*,j.title,j.company,j.location,j.workplace,j.status job_status FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.candidate_id=? ORDER BY a.created_at DESC,a.id DESC').all(user.id); return send(res,200,{applications:rows}); }
  const appMatch=p.match(/^\/api\/applications\/(\d+)$/);
  if(appMatch) { const id=Number(appMatch[1]), a=db.prepare('SELECT a.*,j.recruiter_id FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.id=?').get(id); if(!a) fail(404,'Candidatura não encontrada.'); if(method==='DELETE') { need(user,'candidate'); if(a.candidate_id!==user.id) fail(403,'Candidatura indisponível.'); db.prepare('DELETE FROM applications WHERE id=?').run(id); return send(res,200,{ok:true}); } if(method==='PATCH') { need(user,'recruiter'); if(a.recruiter_id!==user.id) fail(403,'Candidatura indisponível.'); const b=await bodyOf(req), status=clean(b.status,20); if(!['sent','reviewing','interview','rejected'].includes(status)) fail(400,'Status inválido.'); db.prepare('UPDATE applications SET status=? WHERE id=?').run(status,id); return send(res,200,{ok:true}); } }
  const jobApps=p.match(/^\/api\/jobs\/(\d+)\/applications$/);
  if(method==='GET' && jobApps) { need(user,'recruiter'); const id=Number(jobApps[1]), job=db.prepare('SELECT * FROM jobs WHERE id=?').get(id); if(!job) fail(404,'Vaga não encontrada.'); if(job.recruiter_id!==user.id) fail(403,'Candidaturas indisponíveis.'); const rows=db.prepare('SELECT a.*,u.name,u.email,u.headline,u.location,u.bio,u.skills,u.accessibility,u.resume_name FROM applications a JOIN users u ON u.id=a.candidate_id WHERE a.job_id=? ORDER BY a.created_at DESC,a.id DESC').all(id); return send(res,200,{job,applications:rows}); }
  const resumeMatch=p.match(/^\/api\/applications\/(\d+)\/resume$/);
  if(method==='GET' && resumeMatch) { need(user,'recruiter'); const a=db.prepare('SELECT j.recruiter_id,u.resume_name,u.resume_type,u.resume_data FROM applications a JOIN jobs j ON j.id=a.job_id JOIN users u ON u.id=a.candidate_id WHERE a.id=?').get(Number(resumeMatch[1])); if(!a||a.recruiter_id!==user.id||!a.resume_data) fail(404,'Currículo não encontrado.'); res.writeHead(200,{'Content-Type':a.resume_type,'Content-Disposition':`attachment; filename="${a.resume_name.replace(/["\\]/g,'')}"`,'X-Content-Type-Options':'nosniff'}); return res.end(a.resume_data); }
  fail(404,'Página não encontrada.');
};
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon'};
const server=http.createServer(async(req,res)=>{ try { const url=new URL(req.url,`http://${req.headers.host||'localhost'}`); if(url.pathname.startsWith('/api/')) { if(!['GET','HEAD','OPTIONS'].includes(req.method)) { const origin=req.headers.origin; if(origin && new URL(origin).host!==req.headers.host) fail(403,'Origem não permitida.'); } return await routes(req,res,url,sessionUser(req)); } if(req.method!=='GET'&&req.method!=='HEAD') fail(405,'Método não permitido.'); const file=['/styles.css','/app.js','/logo.svg','/assets/equipe.webp'].includes(url.pathname)?url.pathname.slice(1):'index.html'; const full=path.join(root,file); if(!existsSync(full)) fail(404,'Arquivo não encontrado.'); const data=await readFile(full); res.writeHead(200,{'Content-Type':mime[path.extname(full)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}); res.end(req.method==='HEAD'?undefined:data); } catch(e) { if(!res.headersSent) send(res,e.status||500,{error:e.status?e.message:'Erro interno do servidor.'}); else res.end(); if(!e.status) console.error(e); } });
if (process.argv.includes('--seed')) {
  try {
    seedPresentation(db, databasePath, hashPassword);
  } finally {
    db.close();
  }
} else if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => console.log(`LunoJob em http://localhost:${PORT}`));
}
export { server, db };
