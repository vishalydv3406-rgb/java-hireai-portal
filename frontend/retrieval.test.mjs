import test from 'node:test'
import assert from 'node:assert/strict'
import {retrieve,demand,synthesis} from './src/retrieval.mjs'
const base={status:'PUBLISHED',title:'Backend developer',company:{name:'Sample'},remoteType:'REMOTE',employmentType:'FULL_TIME',location:'Bengaluru',salaryCurrency:'INR',minExperienceYears:0}
const jobs=[{...base,id:1,requiredSkills:['Java','SQL'],salaryMax:5},{...base,id:2,remoteType:'HYBRID',requiredSkills:['SQL'],salaryMax:20,minExperienceYears:3},{...base,id:3,status:'DRAFT',requiredSkills:['Rust']}]
for(const [q,ids] of [['remote Java jobs',[1]],['Bangalore full-time freshers',[1]],['highest paying jobs',[2,1]],['hybrid Java',[]],['rust',[]],['weather',[]],['all jobs',[1,2]],['skills for the second one',[2]],['what about remote?',[1]]])
 test(q,()=>assert.deepEqual(retrieve(jobs,q,[1,2]).map(j=>j.id),ids))
test('demand counts published roles',()=>assert.deepEqual(demand(jobs),[['SQL',2],['Java',1]]))
test('no exchange rate assumptions',()=>assert.match(synthesis([jobs[0],{...jobs[1],salaryCurrency:'USD'}],'pay'),/different currencies/))
