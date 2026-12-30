import test from 'node:test'
import assert from 'node:assert/strict'
import {retrieve,demand,synthesis} from './src/retrieval.mjs'
const base={status:'PUBLISHED',title:'Backend developer',company:{name:'Sample'},remoteType:'REMOTE',employmentType:'FULL_TIME',location:'Bengaluru',salaryCurrency:'INR',minExperienceYears:0}
const jobs=[{...base,id:1,requiredSkills:['Java','SQL'],salaryMax:5},{...base,id:2,remoteType:'HYBRID',requiredSkills:['SQL'],salaryMax:20,minExperienceYears:3},{...base,id:3,status:'DRAFT',requiredSkills:['Rust']}]
for(const [q,ids] of [['remote Java jobs',[1]],['Bangalore full-time freshers',[1]],['highest paying jobs',[2,1]],['hybrid Java',[]],['rust',[]],['weather',[]],['all jobs',[1,2]],['skills for the second one',[2]],['what about remote?',[1]]])
 test(q,()=>assert.deepEqual(retrieve(jobs,q,[1,2]).map(j=>j.id),ids))
test('demand counts published roles',()=>assert.deepEqual(demand(jobs),[['SQL',2],['Java',1]]))
test('no exchange rate assumptions',()=>assert.match(synthesis([jobs[0],{...jobs[1],salaryCurrency:'USD'}],'pay'),/different currencies/))
test('currency groups and natural phrasing',()=>{
 const pair=[jobs[0],{...jobs[1],salaryCurrency:'USD'}]
 assert.match(synthesis(pair,'pay'),/INR 5 .*USD 20/)
 assert.equal(retrieve(pair,'Are there any jobs that pay in dollars?')[0].id,2)
})
import {detect,evidence,matchSkills} from './src/retrieval.mjs'
const complete={...jobs[0],description:'Develop the internal portal. Maintain payroll integrations.',benefits:'Flexible hours',responsibilities:'Maintain payments',requirements:'Knowledge of billing'}
test('indexes all four job sections',()=>{
 for(const word of ['payroll','flexible','payments','billing'])assert.equal(retrieve([complete],word).length,1)
 assert.match(evidence(complete,'benefits'),/Flexible hours/)
 assert.match(evidence(complete,'payroll'),/Maintain payroll/)
})
test('no invented benefits or closed roles',()=>{
 assert.deepEqual(retrieve(jobs,'benefits for the first one',[1]),[])
 assert.deepEqual(retrieve([{...complete,closesAt:'2000-01-01'}],'all jobs'),[])
})
test('personal matching uses whole skills and excludes hidden roles',()=>{
 assert.deepEqual(detect('JavaScript, C++ and Spring Boot',['Java','C++','Spring Boot','C#']),['C++','Spring Boot'])
 const hits=matchSkills(jobs,['Java','Rust'])
 assert.equal(hits.length,1)
 assert.equal(hits[0].coverage,50)
 assert.deepEqual(hits[0].missing,['SQL'])
})
test('location in prose does not override posting location',()=>{
 const other={...complete,location:'London',description:'Coordinates with India and uses SQL'}
 assert.deepEqual(retrieve([other],'SQL jobs in India'),[])
 assert.equal(retrieve([other],'SQL jobs in London').length,1)
})
import {loadBoards} from './src/boards.mjs'
import {brief} from './src/retrieval.mjs'
import {classify} from './src/passages.mjs'
test('aggregate deduplicates, preserves successful boards and reports failures',async()=>{
 const result=await loadBoards('all',async path=>{
  if(path.endsWith('ema')) throw Error('offline')
  const job={...complete,externalUrl:'https://jobs.ashbyhq.com/'+path}
  return {jobs:[job,job]}
 })
 assert.equal(result.jobs.length,2)
 assert.deepEqual(result.failed,['Ema'])
 assert.equal(retrieve(result.jobs,'Java jobs').length,2)
 assert.equal(retrieve(result.jobs,'Notion jobs')[0].company.name,'Notion')
 assert.equal(retrieve(result.jobs,'Notion jobs').length,1)
 assert.equal(retrieve(result.jobs,'compare Notion and Bolna AI').length,2)
})
test('source-specific queries avoid contacting other boards',async()=>{
 let calls=0
 await loadBoards('ema',async p=>{calls++;assert.equal(p,'jobs/board/ema');return {jobs:[]}})
 assert.equal(calls,1)
})
test('embedded model retrieves benefits inside free-form descriptions',()=>{
 const j={...jobs[0],description:'You will build APIs and maintain services. We offer family health insurance and paid vacation.'}
 assert.equal(classify('We offer family health insurance and paid vacation.').topic,'benefits')
 assert.match(evidence(j,'what benefits are offered?'),/health insurance/)
 assert.equal(retrieve([j],'benefits').length,1)
 assert.equal(evidence(j,'qualifications'),'')
})
test('brief keeps excerpts with the correct source and does not invent details',()=>{
 const rows=[complete,{...jobs[1],title:'Other',description:'Our company is hiring a developer.'}]
 const notes=brief(rows,'all jobs')
 assert.match(notes[0].lines.join(' '),/Maintain payments/)
 assert.doesNotMatch(notes[1].lines.join(' '),/payments/)
 for(const [i,note] of notes.entries())for(const line of note.lines){
  const [key,part]=line.split(' · ')
  assert.ok(rows[i][key].includes(part))
 }
})
test('India includes local city-only postings',()=>{
 assert.deepEqual(retrieve(jobs,'jobs in India').map(j=>j.id),[1,2])
 assert.deepEqual(retrieve(jobs,'jobs in Chennai'),[])
})

import {publicBoard,clearBoards} from './src/boards.mjs'
import handler from './api/openings.js'
test('renders the fast board while two others are pending',async()=>{
 let release
 const gate=new Promise(resolve=>{release=resolve})
 const progress=[]
 const result=loadBoards('all',async path=>{
  if(!path.endsWith('/ema'))await gate
  return {jobs:[{externalUrl:path}]}
 },snapshot=>progress.push(snapshot))
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(progress[0].pending,2)
 assert.equal(progress[0].jobs[0].company.name,'Ema')
 release()
 assert.equal((await result).jobs.length,3)
})
test('portal and chat share only anonymous public board requests',async t=>{
 globalThis.location={hostname:'java-hireai-portal.vercel.app'}
 t.after(()=>{delete globalThis.location;clearBoards()})
 const calls=t.mock.method(globalThis,'fetch',async(url,opts)=>{
  assert.equal(url,'/api/openings?board=ema')
  assert.equal(opts.credentials,'omit')
  return Response.json({jobs:[],fetchedAt:new Date().toISOString()})
 })
 const get=()=>publicBoard('jobs/board/ema')
 await Promise.all([get(),get()])
 await get()
 assert.equal(calls.mock.callCount(),1)
 clearBoards()
 await get()
 assert.equal(calls.mock.callCount(),2)
})
test('only allowlisted, listed Ashby jobs reach the public cache',async t=>{
 const job={title:'Java engineer',jobUrl:'https://jobs.ashbyhq.com/ema/demo',isListed:true}
 const calls=t.mock.method(globalThis,'fetch',async()=>Response.json({jobs:[job,{...job,isListed:false},{...job,jobUrl:'https://example.org'}]}))
 const res={status(code){this.code=code;return this},setHeader(k,v){this[k]=v},end(payload){this.payload=payload}}
 await handler({method:'GET',query:{board:'other'}},res)
 assert.equal(res.code,404)
 assert.equal(calls.mock.callCount(),0)
 await handler({method:'GET',query:{board:'ema'}},res)
 assert.equal(res.code,200)
 const list=JSON.parse(res.payload).jobs
 assert.equal(list.length,1)
 assert.deepEqual(list[0].requiredSkills,['Java'])
 assert.match(res['Vercel-CDN-Cache-Control'],/s-maxage=600/)
})
