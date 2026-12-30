const words = s => String(s).toLowerCase().replace(/on[- ]site/g,'onsite').replace(/full[- ]time/g,'fulltime').replace(/part[- ]time/g,'parttime').match(/[a-z0-9]+[+#]*/g)||[]
const aliases = {rupees:'inr',dollars:'usd',interns:'internship',internships:'internship',intern:'internship',wfh:'remote',js:'javascript',ts:'typescript',developers:'developer',engineers:'engineer',bangalore:'bengaluru'}
const tokens = s => words(s).map(w=>aliases[w]||w)
const stop = new Set(words('that match matches recommend suggest there looking want from has requires does do apply should could would offer offers offering much know get me tell ones also needed opportunity position which what where who how are is am i my me do does the a an can you we for of and or to at in with as by have need require required list show find tell give about available hiring all jobs job roles role positions openings open opportunities work only any please best top paying pay paid highest salary salaries compensation more earn pays most money compare these those them their it its this that one ones first second third skills skill learn should experience years level entry beginner freshers fresher new graduate no zero minimum companies company location locations mode'))
export function demand(jobs){
 const counts=new Map()
 for(const j of jobs) if(j.status==='PUBLISHED')
  for(const skill of new Set(j.requiredSkills))counts.set(skill,1+(counts.get(skill)||0))
 return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
}

export function retrieve(jobs, question, previous=[]){
 const q=tokens(question), has=(...keys)=>keys.some(k=>q.includes(k))
 const order=['first','second','third'].findIndex(w=>q.includes(w))
 const follow=order>=0||has('these','those','them','their','it','its','this')||/^(that |what about|and |how about)/i.test(question)
 const base=jobs.filter(j=>j.status==='PUBLISHED'&&(!follow|| (order>=0?previous[order]===j.id:previous.includes(j.id))))
 const filters=['remote','onsite','hybrid','internship','contract','parttime','fulltime','freelance'].filter(w=>q.includes(w))
 const entry=has('entry','freshers','fresher','beginner','graduate')||/\b(no|zero|0) experience\b/i.test(question)
 const terms=[...new Set(q.filter(w=>!stop.has(w)&&!filters.includes(w)&&!(entry&&w==='0')))]
 const salary=has('salary','salaries','pay','pays','earn','compensation','paying','paid','highest','money')
 const skills=has('skills','skill','learn')
 if(!terms.length&&!filters.length&&!entry&&!salary&&!skills&&!follow&&!has('jobs','roles','openings','compare','companies','locations'))return []
 const docs=base.filter(j=>filters.every(w=>tokens(j.remoteType+' '+j.employmentType.replaceAll('_','')).includes(w))&&(!entry||j.minExperienceYears===0))
  .map(j=>({j,t:tokens([j.title,j.title,j.company.name,j.location,j.salaryCurrency,...j.requiredSkills].join(' '))}))
 const avg=docs.reduce((n,d)=>n+d.t.length,0)/docs.length||1
 // BM25 with explicit constraints, so an unrelated listing cannot fill a missing skill.
 const weights=terms.map(w=>{
  const df=docs.filter(d=>d.t.includes(w)).length
  return Math.log(1+(docs.length-df+.5)/(df+.5))
 })
 const ranked=docs.filter(d=>terms.every(w=>d.t.includes(w))).map(({j,t})=>({j,score:terms.reduce((sum,w,i)=>{
  const f=t.filter(x=>x===w).length
  return sum+weights[i]*2.2*f/(f+1.2*(.25+.75*t.length/avg))
 },0)})).sort((a,b)=>b.score-a.score).map(d=>d.j)
 if(salary){
  const paid=ranked.filter(j=>j.salaryMax!=null)
  if(paid.length&&new Set(paid.map(j=>j.salaryCurrency)).size===1)return paid.sort((a,b)=>b.salaryMax-a.salaryMax)
 }
 return ranked
}

export function synthesis(rows,question){
 if(!rows.length)return 'I couldn’t verify a match. Try a listed skill, city or work mode, or ask for “all jobs” without filters.'
 const q=tokens(question), has=(...keys)=>keys.some(k=>q.includes(k))
 const top=rows[0], name=top.title+' [1]'
 if(has('skills','skill','learn')){
  const topSkills=demand(rows).slice(0,4)
  return topSkills.length?'Skills across the matches by number of listings — '+topSkills.map(([s,n])=>s+' ('+n+')').join(', ')+'.':'These listings don’t specify skills.'
 }
 if(has('salary','salaries','pay','pays','paying','paid','highest','earn','compensation','money')){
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
  const lead=j.company.name+' is hiring a '+j.title+'. '
  if(skill)return lead+'The required skills are '+(j.requiredSkills.join(', ')||'unspecified')+'.'
  if(salary)return lead+'The annual salary is '+pay(j)+'.'
  return lead+'Work mode is '+j.remoteType+' in '+(j.location||'an unspecified location')+'. Skills include '+j.requiredSkills.join(', ')+'.'
 }).map(s=>s.slice(0,330)).join(' ')
 const question=skill?'What skills are required for '+rows[0].title+'?':salary?'What are the listed annual salaries?':q
 return 'Read the following passage and answer the question.\n'+context+'\nQuestion: '+question+'\nAnswer:'
}

export function checkedDraft(rows,q,pay,answer){
 const skills=/\b(skills?|learn)\b/i.test(q)
 const salary=/\b(pay\w*|salar\w*|compensation|earn)\b/i.test(q)
 const first=rows[0]
 const facts=rows.slice(0,3).map(j=>[j.title,j.company.name,j.location,j.remoteType,pay(j),...j.requiredSkills].join(' ')).join(' ')
 const allowed=new Set(words(facts+' the is a are for and in of at with or an to required skills include annual salary work mode hiring'))
 const clean=answer?.trim()||''
 const supported=clean.length>2&&words(clean).every(w=>allowed.has(w))
 const contains=s=>clean.toLowerCase().includes(s.toLowerCase())
 if(supported&&(skills?first.requiredSkills.length&&first.requiredSkills.every(contains):
    salary?rows.length===1&&contains(pay(first)):rows.slice(0,3).some(j=>contains(j.title))))
  return 'Local AI draft · Check against sources below — '+clean
 if(skills&&first.requiredSkills.length)return 'From source [1] — '+first.title+' lists '+first.requiredSkills.join(', ')+'.'
 return 'From the listings — '+rows.slice(0,3).map((j,i)=>j.title+' ['+(i+1)+'] · '+(salary?pay(j):j.company.name+' · '+j.remoteType)).join(' / ')
}
