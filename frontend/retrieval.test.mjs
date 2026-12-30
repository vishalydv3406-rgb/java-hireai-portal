import test from 'node:test'
import assert from 'node:assert/strict'
import {retrieve,demand,synthesis} from './src/retrieval.mjs'
const base={status:'PUBLISHED',title:'Backend developer',company:{name:'Sample'},remoteType:'REMOTE',employmentType:'FULL_TIME',location:'Bengaluru',salaryCurrency:'INR',minExperienceYears:0}
const jobs=[{...base,id:1,requiredSkills:['Java','SQL'],salaryMax:5},{...base,id:2,remoteType:'HYBRID',requiredSkills:['SQL'],salaryMax:20,minExperienceYears:3},{...base,id:3,status:'DRAFT',requiredSkills:['Rust']}]
for(const [q,ids] of [['remote Java jobs',[1]],['Bangalore full-time freshers',[1]],['highest paying jobs',[2,1]],['hybrid Java',[]],['rust',[]],['weather',[]],['all jobs',[1,2]],['skills for the second one',[2]],['what about remote?',[1]]])
 test(q,()=>assert.deepEqual(retrieve(jobs,q,[1,2]).map(j=>j.id),ids))
test('demand counts published roles',()=>assert.deepEqual(demand(jobs),[['SQL',2],['Java',1]]))
test('no exchange rate assumptions',()=>assert.match(synthesis([jobs[0],{...jobs[1],salaryCurrency:'USD'}],'pay'),/different currencies/))
import {checkedDraft,promptFor} from './src/retrieval.mjs'
test('only grounded skill drafts pass',()=>{
 const q='Skills for the first one',pay=()=>'$100'
 assert.match(promptFor(jobs,q,pay),/required skills are Java, SQL/)
 for(const bad of ['[1]','','Java','Java, SQL and Scala'])assert.match(checkedDraft(jobs,q,pay,bad),/^From source/)
 assert.match(checkedDraft(jobs,q,pay,'Java, SQL'),/^Local AI/)
})
test('currency groups and natural phrasing',()=>{
 const pair=[jobs[0],{...jobs[1],salaryCurrency:'USD'}]
 assert.match(synthesis(pair,'pay'),/INR 5 .*USD 20/)
 assert.equal(retrieve(pair,'Are there any jobs that pay in dollars?')[0].id,2)
})
