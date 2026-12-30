import {useState,useRef,useEffect} from 'react'
import {Sparkles,ArrowUpRight,ArrowUp,X,RotateCcw,ChartNoAxesColumn} from 'lucide-react'
import {retrieve,demand,synthesis} from './retrieval.mjs'
import './copilot.css'

async function loadWriter(){
 const {env,pipeline}=await import('@huggingface/transformers')
 env.allowLocalModels=false
 return pipeline('text2text-generation','Xenova/flan-t5-small',{dtype:'q8',device:'wasm'})
}
let writer:ReturnType<typeof loadWriter>
function facts(j,pay){
 return [j.title,j.company.name,j.location,j.remoteType,j.employmentType,pay(j),
  j.minExperienceYears==null?'Experience unspecified':j.minExperienceYears+'+ years',j.requiredSkills.join(', ')].filter(Boolean).join(' · ')
}
function Draft({rows,q,pay}){
 const [note,set]=useState(''),[busy,wait]=useState(false)
 async function write(){
  wait(true)
  try{
   writer??=loadWriter()
   const generate=await writer
   const context=rows.slice(0,3).map((j,i)=>'['+(i+1)+'] '+facts(j,pay).slice(0,295)).join('\n')
   const result:any=await generate('Answer the question using only these job listings.\n'+context+'\nQuestion: '+q+'\nAnswer:',{max_new_tokens:64,do_sample:false})
   const answer=result[0]?.generated_text?.trim()
   set(answer?'Local AI draft · Check against sources below — '+answer:'No draft available. Use the verified matches below.')
  }catch{
   writer=undefined
   set('Local model unavailable on this device. Your cited matches still work.')
  }finally{wait(false)}
 }
 return <>{note&&<p>{note}</p>}<button className="chip" disabled={busy} onClick={write}><Sparkles size={15}/>{busy?'Loading or writing…':'Generate AI answer'}</button>
 <small>Optional Flan‑T5 download on first use. Runs on your device. May make mistakes.</small></>
}
export default function Copilot({jobs,openJob,pay}){
 const ref=useRef<HTMLDialogElement>(null),stream=useRef<HTMLDivElement>(null)
 const [history,update]=useState<any[]>([]),[query,type]=useState(''),[plan,view]=useState(false)
 const [known,check]=useState<string[]>([])
 const skills=demand(jobs)
 const previous=history.at(-1)?.rows||[]
 function ask(s){
  const q=s.trim()
  if(!q)return
  const rows=retrieve(jobs,q,previous.map(j=>j.id))
  update(h=>[...h.slice(-11),{q,rows,id:crypto.randomUUID()}]);type('');view(false)
 }
 useEffect(()=>{if(stream.current)stream.current.scrollTop=plan?0:Math.max(0,((stream.current.lastElementChild as HTMLElement)?.offsetTop||0)-10)},[history,plan])
 function visit(id){ref.current.close();openJob(id)}
 const roadmap=jobs.filter(j=>j.status==='PUBLISHED'&&j.requiredSkills.length).map(j=>({j,missing:j.requiredSkills.filter(s=>!known.includes(s))})).sort((a,b)=>a.missing.length-b.missing.length)
 const prompts=previous.length?['Skills for the first one','Which of these pays most?','All jobs']:['Remote jobs','Highest paying jobs','Entry level roles','Top skills']
 return <>
 <button className="launchAI" onClick={()=>ref.current.showModal()}><Sparkles size={18}/> Ask HireAI</button>
 <dialog className="coach" ref={ref} aria-label="HireAI assistant">
 <div className="coachTop row"><Sparkles/>HireAI <span style={{flex:1}}>· Career copilot</span>
 <button aria-label="Reset conversation" onClick={()=>{update([]);type('');check([]);view(false)}}><RotateCcw size={17}/></button>
 <button aria-label="Close assistant" onClick={()=>ref.current.close()}><X size={20}/></button></div>
 <div className="row coachTabs"><button aria-pressed={!plan} onClick={()=>view(false)}>Job chat</button><button aria-pressed={plan} onClick={()=>view(true)}><ChartNoAxesColumn size={17}/>Skill planner</button></div>
 <div ref={stream} className="coachBody" aria-live="polite">
 {!jobs.length?<p>No published listings loaded yet.</p>:plan?<>
 <h2>What could you apply for next?</h2>
 <p>Select skills you know. Each number counts published roles that mention the skill. Selections last until reset or reload.</p>
 <div className="row chips">{skills.map(([s,n])=><button className="chip" key={s} aria-pressed={known.includes(s)} onClick={()=>check(known.includes(s)?known.filter(x=>x!==s):[...known,s])}>{s} · {n}</button>)}</div>
 <h3>Closest by missing skills</h3>
 {roadmap.map(({j,missing})=><button className="evidence" key={j.id} onClick={()=>visit(j.id)}><b>{j.title} ↗</b>
 <small>{j.company.name} · {j.requiredSkills.length-missing.length}/{j.requiredSkills.length} skills {j.id.startsWith('50000000-')?'· Sample':''}</small>
 <progress value={j.requiredSkills.length-missing.length} max={j.requiredSkills.length}/>{missing.length?'To learn — '+missing.join(', '):'All listed skills covered'}</button>)}
 </>:<>
 {!history.length&&<><h2>Where do you want to work?</h2><p>Ask about pay, skills or work modes across {jobs.length} public listings. Try “Remote Java jobs”. I’ll link each result to its source.</p><small>Only listing summaries are searched. Chats stay in this tab.</small></>}
 {history.map(({q,rows,id})=><div key={id}><div className="question">{q}</div>
 <p>{synthesis(rows,q)}</p>
 {!!rows.length&&<><Draft rows={rows} q={q} pay={pay}/><small>Sources · {rows.length} matches · AI draft uses up to three</small></>}
 {rows.map((j,i)=><button className="evidence" key={j.id} onClick={()=>visit(j.id)}><b>[{i+1}] {j.title} <ArrowUpRight size={14}/></b>
 <small>{j.company.name} · {j.location} · {j.remoteType} {j.id.startsWith('50000000-')?'· Sample':''}</small>
 {pay(j)} {j.minExperienceYears!=null?' · '+j.minExperienceYears+'+ years':''}
 <small>{j.requiredSkills.join(' · ')}</small></button>)}</div>)}
 </>}
 </div>
 {!plan&&<div className="composer"><div className="row chips">{prompts.map(s=><button key={s} className="chip" onClick={()=>ask(s)}>{s}</button>)}</div>
 <form className="row" onSubmit={e=>{e.preventDefault();ask(query)}}><input maxLength={200} aria-label="Ask about jobs" placeholder="Ask about jobs…" value={query} onChange={e=>type(e.target.value)}/><button aria-label="Send question" disabled={!query.trim()||!jobs.length}><ArrowUp/></button></form></div>}
 </dialog></>
}
