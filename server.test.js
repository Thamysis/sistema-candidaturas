import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

test('recrutador publica vaga e candidato se candidata', async () => {
  const dir=await mkdtemp(path.join(os.tmpdir(),'lunojob-test-'));
  process.env.LUNO_DB_PATH=path.join(dir,'test.sqlite');
  process.env.NODE_ENV='test';
  const {server,db}=await import('./server.js');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=`http://127.0.0.1:${server.address().port}`;
  const call=async(path,method='GET',body,cookie='')=>{
    const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined});
    return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
  };
  try {
    const recruiter=await call('/api/register','POST',{name:'Ana Recrutadora',email:'ana@example.com',password:'Senha123!',role:'recruiter',company:'Estúdio Lua'});
    assert.equal(recruiter.status,201);
    assert.equal(recruiter.data.user.role,'recruiter');
    const job=await call('/api/jobs','POST',{title:'Analista de Produto',company:'Estúdio Lua',location:'São Paulo, SP',workplace:'Híbrido',contract:'CLT',salary:'R$ 5.000',description:'Atuar na pesquisa e melhoria contínua da experiência dos usuários.',requirements:'Pesquisa e análise'},recruiter.cookie);
    assert.equal(job.status,201);
    const id=job.data.job.id;
    const candidate=await call('/api/register','POST',{name:'Bia Candidata',email:'bia@example.com',password:'Senha123!',role:'candidate'});
    assert.equal(candidate.status,201);
    const savedProfile = await call('/api/me', 'PATCH', {
      phone: '(11) 99999-9999',
      experience: 'Organização de acervo',
    }, candidate.cookie);
    assert.equal(savedProfile.status, 200);
    assert.equal(savedProfile.data.user.phone, '(11) 99999-9999');
    const updatedProfile = await call('/api/me', 'PATCH', { education: 'Ensino médio' }, candidate.cookie);
    assert.equal(updatedProfile.status, 200);
    assert.equal(updatedProfile.data.user.education, 'Ensino médio');
    assert.equal(updatedProfile.data.user.experience, 'Organização de acervo');
    assert.equal(updatedProfile.data.user.phone, '(11) 99999-9999');
    assert.equal((await call('/api/jobs','POST',{title:'Outra'},candidate.cookie)).status,403);
    assert.equal((await call('/api/jobs/'+id,'PATCH',{status:'closed'},candidate.cookie)).status,403);
    const apply=await call('/api/applications','POST',{jobId:id,message:'Tenho experiência em pesquisa.'},candidate.cookie);
    assert.equal(apply.status,201);
    assert.equal((await call('/api/applications','POST',{jobId:id},candidate.cookie)).status,409);
    const applicants=await call(`/api/jobs/${id}/applications`,'GET',null,recruiter.cookie);
    assert.equal(applicants.data.applications.length,1);
    assert.equal(applicants.data.applications[0].name,'Bia Candidata');
    assert.equal((await call(`/api/jobs/${id}/applications`,'GET',null,candidate.cookie)).status,403);
    const applicationId=apply.data.application.id;
    assert.equal((await call(`/api/applications/${applicationId}`,'PATCH',{status:'interview'},recruiter.cookie)).status,200);
    const mine=await call('/api/applications','GET',null,candidate.cookie);
    assert.equal(mine.data.applications[0].status,'interview');
    assert.equal((await call(`/api/applications/${applicationId}`,'DELETE',null,candidate.cookie)).status,200);
    assert.equal((await call('/api/applications','GET',null,candidate.cookie)).data.applications.length,0);
    assert.equal((await call('/api/login','POST',{email:'bia@example.com',password:'Senha123!'})).status,200);
    assert.equal((await call('/api/login','POST',{email:'bia@example.com',password:'wrong'})).status,401);
  } finally {
    await new Promise(resolve=>server.close(resolve));
    db.close();
    await rm(dir,{recursive:true,force:true});
  }
});
