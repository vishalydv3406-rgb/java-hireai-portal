import assert from 'node:assert/strict'
import {setTimeout as pause} from 'node:timers/promises'
import {readFileSync} from 'node:fs'
import {PDFDocument} from 'pdf-lib'
import {JSDOM} from 'jsdom'

const host='http://127.0.0.1:8080'
const api=host+'/api/v1/'
for(let i=0;i<100;i++){
 if(await fetch(api+'jobs').then(r=>r.ok).catch(()=>false))break
 await pause(750)
}
async function request(path,token,body,method=body?'POST':'GET'){
 const headers={}
 if(token)headers.Authorization='Bearer '+token
 if(body&&!(body instanceof FormData)){headers['Content-Type']='application/json';body=JSON.stringify(body)}
 const r=await fetch(api+path,{method,headers,body})
 assert.ok(r.ok,method+' '+path+' returned '+r.status)
 const raw=await r.text();return raw?JSON.parse(raw):null
}
const account=()=>({email:crypto.randomUUID()+'@example.invalid',password:crypto.randomUUID()+'Aa9!',role:'CANDIDATE',fullName:'Demo Engineer'})
const owner=account()
const session=await request('auth/register',null,owner)
const pdf=await PDFDocument.create()
pdf.addPage().drawText('Java, Spring Boot, AWS',{x:40,y:500,size:12})
const form=new FormData()
form.set('file',new Blob([await pdf.save()],{type:'application/pdf'}),'test-cv.pdf')
const path='candidate/resumes'
const saved=await request(path,session.accessToken,form)
assert.equal(saved.processingStatus,'COMPLETED')
await request('auth/logout',session.accessToken,{refreshToken:session.refreshToken})
const login=await request('auth/login',null,{email:owner.email,password:owner.password})
const resumes=await request(path,login.accessToken)
assert.equal(resumes[0].id,saved.id)
const outsider=await request('auth/register',null,account())
const denied=await fetch(api+path+'/'+saved.id,{headers:{Authorization:'Bearer '+outsider.accessToken}})
assert.ok([400,403,404,422].includes(denied.status),'Expected a cross-account denial, got '+denied.status)
assert.ok(!(await denied.text()).includes('Spring Boot'))
console.log('Verified PDF extraction, re-login and cross-account denial')
const jobs=(await request('jobs')).content
const {window:w}=new JSDOM('<div id="root"></div>',{url:host,runScripts:'outside-only'})
let reads=0
w.fetch=(url,opts)=>{
 assert.equal(url,'/api/v1/'+path+'/'+saved.id)
 reads++
 return fetch(host+url,opts)
}
w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))}
w.sessionStorage.setItem('hire',JSON.stringify({...login,expires:Date.now()+60000}))
w.fixture={jobs,resumes}
w.eval(readFileSync('component.js','utf8'))
const button=text=>[...w.document.querySelectorAll('button')].find(b=>b.textContent.includes(text))
async function until(fn,name){
 for(let i=0;i<200;i++){const found=fn();if(found)return found;await pause(30)}
 throw Error('Missing '+name)
}
async function click(name){(await until(()=>button(name),name)).click();await pause(50)}
await click('Ask HireAI')
await click('Résumé & skills')
const select=w.document.querySelector('[aria-label="Choose résumé"]')
select.value=saved.id
select.dispatchEvent(new w.Event('change',{bubbles:true}))
await pause(50)
assert.equal(reads,0)
await click('Use skills for this session')
await click('Rank roles with 3 skills')
const match=await until(()=>w.document.querySelector('.evidence'),'matched role')
assert.match(match.textContent,/Senior Java Backend Engineer/)
assert.match(match.textContent,/75% overlap/)
assert.equal(reads,1)
w.document.querySelector('[aria-label="Close assistant"]').click()
await pause(80)
assert.ok(!w.document.body.textContent.includes('75% overlap'))
await request(path+'/'+saved.id,login.accessToken,null,'DELETE')
assert.equal((await request(path,login.accessToken)).length,0)
console.log('PASS saved resume UI: consent, retrieval, 75% overlap, privacy reset, deletion')
w.close()
