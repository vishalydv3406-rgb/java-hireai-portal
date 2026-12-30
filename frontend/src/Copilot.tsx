import {boards,loadBoards,publicBoard,clearBoards} from './boards.mjs'
import {api} from './services/api'
import {useState,useRef,useEffect,useMemo} from 'react'
import {Sparkles,ArrowUpRight,ArrowUp,X,RotateCcw,ChartNoAxesColumn} from 'lucide-react'
import {retrieve,demand,synthesis,brief,evidence,active,detect,matchSkills} from './retrieval.mjs'
import './copilot.css'

function Brief({rows,q}){
 const top=rows.slice(0,3)
 const shared=demand(top).filter(([,count])=>count===top.length).map(([skill])=>skill)
 const [expanded,show]=useState(false)
 return <>
 <button className="chip" aria-expanded={expanded} onClick={()=>show(!expanded)}><Sparkles size={15}/>{expanded?'Hide brief':'Create job brief'}</button>
 {expanded&&<div className="aiBrief">
 <small>AI-selected excerpts · Original wording from the first {Math.min(3,rows.length)} {rows.length===1?'listing':'listings'}</small>
 {top.length>1&&<p>{shared.length?'Shared keywords across these roles — '+shared.join(', '):'No skill keyword appears across all these roles.'}</p>}
 {brief(rows,q).map(({label,lines})=><div key={label}><b>{label}</b>
 {lines.length?lines.map(line=><p key={line}>{line}</p>):<p>No supporting passage found.</p>}</div>)}
 </div>}
 </>
}

function Personalize({resumes,skills,apply}){
 const [id,select]=useState(''),[text,type]=useState(''),[msg,say]=useState(''),[busy,wait]=useState(false)
 const alive=useRef(true)
 useEffect(()=>{alive.current=true;return ()=>{alive.current=false}},[])
 async function read(){
  wait(true)
  try{
   const input=id?(await api('candidate/resumes/'+id)).extractedText:text
   if(!alive.current)return
   if(!input?.trim())return say('No readable text. Try pasting your skills.')
   const found=detect(input,skills)
   if(!found.length)return say('No matching skills found in this source. Try another board or select skills manually.')
   type('');apply(found)
  }catch{say('Could not read this résumé. Check your sign-in or paste text.')}
  finally{if(alive.current)wait(false)}
 }
 return <div className="privateFit">
 <b>Private résumé match</b>
 <small>Only skill names found in these jobs are kept in this tab. No résumé text goes to an employer or AI model. Closing the assistant clears your match.</small>
 {!!resumes.length&&<select aria-label="Choose résumé" value={id} disabled={busy} onChange={e=>{select(e.target.value);type('');say('')}}>
 <option value="">Paste text</option>{resumes.map(r=><option key={r.id} value={r.id}>{r.originalFilename}</option>)}</select>}
 {!id&&<textarea aria-label="Résumé or skill list" placeholder="Paste a résumé or skills, e.g. Java, Spring Boot, AWS" value={text} maxLength={60000} onChange={e=>type(e.target.value)}/>}
 <button className="primary" onClick={read} disabled={busy||(!id&&!text.trim())}>{busy?'Reading…':'Use skills for this session'}</button>
 {msg&&<small>{msg}</small>}</div>
}

function Results({turn,pay,visit}){
 const {q,rows,personal}=turn
 const [limit,more]=useState(5)
 return <div><div className="question">{q}</div>
 <p>{personal?(rows.length?'Ranked by the share of listed skill names found in your selection. This measures keyword overlap only.':'No overlapping skills. Try editing your skills in the planner.'):synthesis(rows,q)}</p>
 {!!rows.length&&<>{!personal&&<Brief rows={rows} q={q}/>}<small>Sources · {rows.length} {rows.length===1?'match':'matches'}</small></>}
 {rows.slice(0,limit).map((j,i)=><button className="evidence" key={j.id} onClick={()=>visit(j)}><b>[{i+1}] {j.title} <ArrowUpRight size={14}/></b>
 <small>{j.company.name} · {j.location} · {j.remoteType} {tag(j)}</small>
 {j.compensation||(!j.externalUrl?pay(j):'See employer page')} {j.minExperienceYears!=null?' · '+j.minExperienceYears+'+ years':''}
 {personal?<><small>{j.coverage}% overlap · {j.matched.join(', ')}</small><progress value={j.coverage} max={100}/><small>{j.missing.length?'Missing keywords — '+j.missing.join(', '):'All detected keywords covered'}</small></>:<>
 <small>{j.requiredSkills.join(' · ')}</small><span className="snippet">{evidence(j,q)}</span></>}
 </button>)}
 {rows.length>limit&&<button className="chip" onClick={()=>more(limit+5)}>Show more sources</button>}</div>
}
const tag=j=>j.externalUrl?'· Employer site ↗':j.id.startsWith('50000000-')?'· Sample':''
export default function Copilot({jobs:local,openJob,pay,resumes}){
 const ref=useRef<HTMLDialogElement>(null),stream=useRef<HTMLDivElement>(null)
 const [history,update]=useState<any[]>([]),[query,type]=useState(''),[plan,view]=useState(false)
 const [known,check]=useState<string[]>([]),[privateMode,personalize]=useState(false)
 const [board,choose]=useState(''),[feed,load]=useState<any>(null),[error,fail]=useState(false),[version,retry]=useState(0)
 useEffect(()=>{
  if(!board)return
  let valid=true
  loadBoards(board,publicBoard,data=>{if(valid)load(data)}).then(data=>{
   if(valid){load(data);fail(!data.counts.length)}
  }).catch(()=>{if(valid)fail(true)})
  return ()=>{valid=false}
 },[board,version])
 function source(next){reset();load(null);fail(false);choose(next)}
 const jobs=useMemo(()=>(board?feed?.jobs||[]:local).filter(active),[board,feed,local])
 const skills=useMemo(()=>demand(jobs),[jobs])
 const previous=[...history].reverse().find(h=>h.rows.length)?.rows||[]
 function reset(){update([]);type('');check([]);view(false);personalize(false)}
 function ask(s){
  if(!jobs.length)return
  const q=s.trim()
  if(!q)return
  const personal=/\b(my (?:résumé|resume|skills|matches)|match me|fit me|best fits?)\b/i.test(q)
  if(personal&&!known.length){view(true);type('');return}
  const rows=personal?matchSkills(jobs,known):retrieve(jobs,q,previous.map(j=>j.id))
  update(h=>[...h.slice(-7),{q,rows,personal,id:crypto.randomUUID()}]);type('');view(false)
 }
 useEffect(()=>{if(stream.current)stream.current.scrollTop=plan?0:Math.max(0,((stream.current.lastElementChild as HTMLElement)?.offsetTop||0)-10)},[history,plan])
 function visit(j){
  if(j.externalUrl){window.open(j.externalUrl,'_blank','noopener,noreferrer');return}
  ref.current.close();openJob(j.id)
 }
 const roadmap=useMemo(()=>jobs.filter(j=>j.requiredSkills.length).map(j=>({j,missing:j.requiredSkills.filter(s=>!known.includes(s))})).sort((a,b)=>a.missing.length-b.missing.length),[jobs,known])
 const prompts=previous.length?['Skills for the first one','Benefits for the first one','All jobs']:board?['All jobs','Top skills','Remote jobs','Jobs in India']:['Remote jobs','Highest paying jobs','Entry level roles','Top skills']
 return <>
 <button className="launchAI" onClick={()=>ref.current.showModal()}><Sparkles size={18}/> Ask HireAI</button>
 <dialog className="coach" ref={ref} aria-label="HireAI assistant" onClose={()=>{if(privateMode||plan||known.length||history.some(h=>h.personal))reset()}}>
 <div className="coachTop row"><Sparkles/>HireAI <span style={{flex:1}}>· Career copilot</span>
 <button aria-label="Reset conversation" onClick={reset}><RotateCcw size={17}/></button>
 <button aria-label="Close assistant" onClick={()=>ref.current.close()}><X size={20}/></button></div>
 <div className="row coachTabs"><button aria-pressed={!plan} onClick={()=>view(false)}>Job chat</button><button aria-pressed={plan} onClick={()=>view(true)}><ChartNoAxesColumn size={17}/>Résumé & skills</button></div>
 <div className="boardChoice row"><select aria-label="Listing source" value={board} onChange={e=>source(e.target.value)}>
 <option value="">HireAI portal</option><option value="all">All employers</option>{Object.entries(boards as Record<string,string>).map(([key,name])=><option key={key} value={key}>{name} · Ashby</option>)}</select>
 <small>{jobs.length} roles{feed?.pending>0?" · Loading more…":""}{feed?.fetchedAt&&board?' · '+new Date(feed.fetchedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):''}</small>
 {board&&<button aria-label="Refresh employer listings" onClick={()=>{clearBoards();reset();load(null);fail(false);retry(version+1)}}><RotateCcw size={16}/></button>}</div>
 <div ref={stream} className="coachBody" aria-live="polite">
 {board!=='all'&&!plan&&!history.length&&<button className="allBoards" onClick={()=>source('all')}><span>Search all employers<small>Notion · Ema · Bolna AI</small></span><ArrowUpRight size={18}/></button>}
 {feed&&board==='all'&&<div className="feedList">{feed.counts.map(label=><span key={label}>{label}</span>)}</div>}
 {!!feed?.failed.length&&<p>Unavailable — {feed.failed.join(', ')}. Refresh to retry.</p>}
 {!jobs.length?<p>{error?'Employer feed unavailable. Retry or choose another source.':board&&(!feed||feed.pending)?'Loading listings from '+(board==='all'?'three employers':boards[board])+'… The first request may take a minute.':'No openings loaded. Select another listing source above.'}</p>:plan?<>
 <h2>Find your closest roles</h2>
 {!privateMode?<Personalize resumes={resumes} skills={skills.map(([s])=>s)} apply={found=>{check(found);personalize(true);update([])}}/>:<button className="soft" onClick={()=>{reset();view(true)}}>Clear résumé match</button>}
 <p>Review selected skills. Numbers count listings that mention each keyword.</p>
 <div className="row chips">{skills.map(([s,n])=><button className="chip" key={s} aria-pressed={known.includes(s)} onClick={()=>check(known.includes(s)?known.filter(x=>x!==s):[...known,s])}>{s} · {n}</button>)}</div>
 <button className="primary rankBtn" disabled={!known.length} onClick={()=>ask('Match my skills')}>Rank roles with {known.length} skills</button>
 <h3>Fewest missing keywords</h3>
 {roadmap.slice(0,12).map(({j,missing})=><button className="evidence" key={j.id} onClick={()=>visit(j)}><b>{j.title} ↗</b>
 <small>{j.company.name} · {j.requiredSkills.length-missing.length}/{j.requiredSkills.length} skills {tag(j)}</small>
 <progress value={j.requiredSkills.length-missing.length} max={j.requiredSkills.length}/>{missing.length?'To learn — '+missing.join(', '):'All listed skills covered'}</button>)}
 </>:<>
 {!history.length&&<><h2>Search beyond the job title</h2><p>Ask about skills, duties or benefits. Try “{board?'Engineering jobs':'Java jobs'}”.</p>
 <small>{board?'Employer listings refresh on request after 15 minutes. Verify details on the employer site.':'Switch sources above to explore employer listings.'} AI briefs use a built-in model to select supporting passages.</small>
 <button className="soft rankBtn" onClick={()=>view(true)}>Match my résumé ↗</button></>}
 {history.map(turn=><Results key={turn.id} turn={turn} pay={pay} visit={visit}/>)}
 </>}
 </div>
 {!plan&&<div className="composer"><div className="row chips">{prompts.map(s=><button key={s} disabled={!jobs.length} className="chip" onClick={()=>ask(s)}>{s}</button>)}</div>
 <form className="row" onSubmit={e=>{e.preventDefault();ask(query)}}><input maxLength={200} aria-label="Ask about jobs" placeholder="Ask about jobs…" value={query} onChange={e=>type(e.target.value)}/><button aria-label="Send question" disabled={!query.trim()||!jobs.length}><ArrowUp/></button></form></div>}
 </dialog></>
}
