const words = s => String(s).toLowerCase().replace(/on[- ]site/g,'onsite').replace(/full[- ]time/g,'fulltime').replace(/part[- ]time/g,'parttime').match(/[a-z0-9]+[+#]*/g)||[]
const aliases = {engineering:'engineer',rupees:'inr',dollars:'usd',interns:'internship',internships:'internship',intern:'internship',wfh:'remote',js:'javascript',ts:'typescript',developers:'developer',engineers:'engineer',bangalore:'bengaluru'}
const tokens = s => words(s).map(w=>aliases[w]||w)
const stop = new Set(words('provide provides include includes mention mentions use uses contain contains describe explain details description qualifications qualification benefits benefit perks perk duties tasks responsibilities requirements requirement role tell will day typical day that match matches recommend suggest there looking want from has requires does do apply should could would offer offers offering much know get me tell ones also needed opportunity position which what where who how are is am i my me do does the a an can you we for of and or to at in with as by have need require required list show find tell give about available hiring all jobs job roles role positions openings open opportunities work only any please best top paying pay paid highest salary salaries compensation more earn pays most money compare these those them their it its this that one ones first second third skills skill learn should experience years level entry beginner freshers fresher new graduate no zero minimum companies company location locations mode'))
export function demand(jobs){
 const counts=new Map()
 for(const j of jobs) if(active(j))
  for(const skill of new Set(j.requiredSkills))counts.set(skill,1+(counts.get(skill)||0))
 return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
}

export function retrieve(jobs, question, previous=[]){
 const q=tokens(question), has=(...keys)=>keys.some(k=>q.includes(k))
 const order=['first','second','third'].findIndex(w=>q.includes(w))
 const follow=order>=0||has('these','those','them','their','it','its','this')||/^(that |what about|and |how about)/i.test(question)
 const base=jobs.filter(j=>active(j)&&(!follow|| (order>=0?previous[order]===j.id:previous.includes(j.id))))
 const places=['india','bengaluru','hyderabad','chennai','delhi','mumbai','pune','london','singapore','gurugram','noida']
 const place=places.filter(p=>q.includes(p))
 const filters=['remote','onsite','hybrid','internship','contract','parttime','fulltime','freelance'].filter(w=>q.includes(w))
 const entry=has('entry','freshers','fresher','beginner','graduate')||/\b(no|zero|0) experience\b/i.test(question)
 const terms=[...new Set(q.filter(w=>!stop.has(w)&&!filters.includes(w)&&!(entry&&w==='0')))]
 const salary=has('salary','salaries','pay','pays','earn','compensation','paying','paid','highest','money')
 const skills=has('skills','skill','learn')
 if(!terms.length&&!filters.length&&!entry&&!salary&&!skills&&!follow&&intent(question)==='description'&&!has('description','jobs','roles','openings','compare','companies','locations'))return []
 const docs=base.filter(j=>place.every(p=>tokens(j.location).includes(p))&&filters.every(w=>tokens(j.remoteType+' '+j.employmentType.replaceAll('_','')).includes(w))&&(!entry||j.minExperienceYears===0))
  .map(j=>({j,t:tokens([j.title,j.title,j.company.name,j.location,j.salaryCurrency,...j.requiredSkills,...fields.map(k=>j[k])].join(' '))}))
 const avg=docs.reduce((n,d)=>n+d.t.length,0)/docs.length||1
 // BM25 with explicit constraints, so an unrelated listing cannot fill a missing skill.
 const weights=terms.map(w=>{
  const df=docs.filter(d=>d.t.includes(w)).length
  return Math.log(1+(docs.length-df+.5)/(df+.5))
 })
 const ranked=docs.filter(d=>terms.every(w=>d.t.includes(w))&&(intent(question)==='description'||evidence(d.j,question))).map(({j,t})=>({j,score:terms.reduce((sum,w,i)=>{
  const f=t.filter(x=>x===w).length
  return sum+weights[i]*2.2*f/(f+1.2*(.25+.75*t.length/avg))
 },0)})).sort((a,b)=>b.score-a.score).map(d=>d.j)
 if(salary){
  if(ranked.some(j=>j.externalUrl))return ranked.sort((a,b)=>Number(!!b.compensation)-Number(!!a.compensation))
  const paid=ranked.filter(j=>j.salaryMax!=null)
  if(paid.length&&new Set(paid.map(j=>j.salaryCurrency)).size===1)return paid.sort((a,b)=>b.salaryMax-a.salaryMax)
 }
 return ranked
}

export function synthesis(rows,question){
 if(!rows.length&&intent(question)!=='description')return 'I couldn’t verify those details. Open the original posting for more information.'
 if(!rows.length)return 'I couldn’t verify a match. Try a listed skill, city or work mode, or ask for “all jobs” without filters.'
 const q=tokens(question), has=(...keys)=>keys.some(k=>q.includes(k))
 const top=rows[0], name=top.title+' [1]'
 if(intent(question)!=='description'||has('description','describe'))return name+' · '+evidence(top,question)
 if(has('skills','skill','learn')){
  const topSkills=demand(rows).slice(0,4)
  return topSkills.length?'Skills across the matches by number of listings — '+topSkills.map(([s,n])=>s+' ('+n+')').join(', ')+'.':'These listings don’t specify skills.'
 }
 if(has('salary','salaries','pay','pays','paying','paid','highest','earn','compensation','money')){
  if(top.externalUrl)return top.compensation?name+' · '+top.compensation+'. Employer ranges may cover different regions and are shown without ranking.':'No structured salary data for these roles. Check the employer pages for details.'
  if(!rows.some(j=>j.salaryMax!=null))return 'No upper salary was disclosed. Check the individual listings below.'
  if(new Set(rows.map(j=>j.salaryCurrency)).size>1){
   const best=new Map()
   for(const j of rows)if(j.salaryMax!=null&&(!best.has(j.salaryCurrency)||best.get(j.salaryCurrency).salaryMax<j.salaryMax))best.set(j.salaryCurrency,j)
   return 'Highest annual ceilings in different currencies — '+[...best].map(([c,j])=>c+' '+Number(j.salaryMax).toLocaleString('en')+' · '+j.title+' ['+(rows.indexOf(j)+1)+']').join(' / ')+'.'
  }
  return name+' has the highest listed ceiling among the matches, including any ties. Figures are annual.'
 }
 return rows.length===1?'I found one match — '+name+' at '+top.company.name+'.':'I found '+rows.length+' matches. '+name+' is '+top.remoteType.toLowerCase()+' at '+top.company.name+'.'
}

// Give the small local model short, field-specific passages rather than a table.
export function promptFor(rows,q,pay){
 const skill=/\b(skills?|learn)\b/i.test(q)
 const salary=/\b(pay\w*|salar\w*|compensation|earn)\b/i.test(q)
 const context=rows.slice(0,3).map(j=>{
  if(intent(q)!=='description')return j.title+' '+evidence(j,q)
  const lead=j.company.name+' is hiring a '+j.title+'. '
  if(skill)return lead+'The listed skills are '+(j.requiredSkills.join(', ')||'unspecified')+'.'
  if(salary)return lead+'The salary is '+(j.compensation||pay(j))+'.'
  return lead+'Work mode is '+j.remoteType+' in '+(j.location||'an unspecified location')+'. Skills include '+j.requiredSkills.join(', ')+'.'
 }).map(s=>s.slice(0,330)).join(' ')
 const question=skill?'What skills are required for '+rows[0].title+'?':salary?'What are the listed annual salaries?':q
 return 'Read the following passage and answer the question.\n'+context+'\nQuestion: '+question+'\nAnswer:'
}

export function checkedDraft(rows,q,pay,answer){
 const skills=/\b(skills?|learn)\b/i.test(q)
 const salary=/\b(pay\w*|salar\w*|compensation|earn)\b/i.test(q)
 const first=rows[0]
 const clean=answer?.trim()||''
 // Only accept an exact field or contiguous source excerpt. A lexical
 // allowlist alone can attach one company's salary to a different job.
 const exact=skills ? first.requiredSkills.length>0&&clean===first.requiredSkills.join(', ')
   : salary ? rows.length===1&&clean===(first.compensation||pay(first))
   : clean===first.title||clean.length>=25&&evidence(first,q).includes(clean)
 if(exact)return 'Local AI draft · Source [1] — '+clean
 if(salary)return synthesis(rows,q)
 if(intent(q)!=='description')return 'From source [1] — '+evidence(first,q)
 if(skills&&first.requiredSkills.length)return 'From source [1] — '+first.title+' lists '+first.requiredSkills.join(', ')+'.'
 return 'From the listings — '+rows.slice(0,3).map((j,i)=>j.title+' ['+(i+1)+'] · '+(salary?j.compensation||pay(j):j.company.name+' · '+j.remoteType)).join(' / ')
}

const fields=['requirements','responsibilities','benefits','description']
function intent(question){
 if(/\b(benefits?|perks?|insurance)\b/i.test(question))return 'benefits'
 if(/\b(responsibilities|duties|tasks)\b/i.test(question))return 'responsibilities'
 if(/\b(requirements?|qualifications?)\b/i.test(question))return 'requirements'
 return 'description'
}
export const active=j=>j.status==='PUBLISHED'&&(!j.closesAt||Date.parse(j.closesAt)>Date.now())
export function evidence(j,question){
 const key=intent(question)
 const terms=tokens(question).filter(t=>!stop.has(t))
 const parts=[]
 for(const k of [key,...fields.filter(f=>f!==key)]){
  if(!j[k])continue
  const lines=j[k].split(/\n+|(?<=[.!?])\s+/).map(s=>s.trim()).filter(Boolean)
  lines.forEach((s,i)=>{
   const t=new Set(tokens(s))
   const score=terms.filter(w=>t.has(w)).length+(key!=='description'&&k===key?5:0)
   if(score||key==='description')parts.push({score,k,s:s.length<55&&lines[i+1]?s+' '+lines[i+1]:s})
  })
 }
 const hit=parts.sort((a,b)=>b.score-a.score)[0]
 return hit?hit.k+' · '+hit.s.slice(0,255)+(hit.s.length>255?'…':''):''
}

export function detect(text,vocabulary){
 const doc=' '+tokens(text).join(' ')+' '
 return [...new Set(vocabulary)].filter(s=>doc.includes(' '+tokens(s).join(' ')+' '))
}
export function matchSkills(jobs,known){
 return jobs.filter(active).filter(j=>j.requiredSkills.length).map(j=>{
  const missing=j.requiredSkills.filter(s=>!known.includes(s))
  const matched=j.requiredSkills.filter(s=>known.includes(s))
  return {...j,matched,missing,coverage:Math.round(100*matched.length/j.requiredSkills.length)}
 }).filter(j=>j.matched.length).sort((a,b)=>b.coverage-a.coverage||b.matched.length-a.matched.length)
}
