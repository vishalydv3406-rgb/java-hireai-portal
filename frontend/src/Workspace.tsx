import {useState} from 'react'
import {CalendarPlus,Download,Search,ArrowUpRight,Scale,X,Timer,RotateCcw} from 'lucide-react'

function saveFile(name:string,type:string,text:string){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([text],{type}))
 link.download=name
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}

export function Calendar({app}){
 const stamp=(t:number)=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z')
 function download(){
  const start=Date.parse(app.meeting.scheduled_at)
  const safe=(s:string)=>s.replace(/[\r\n]/g,' ').replace(/([,;\\])/g,'\\$1')
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//HireAI//Interview//EN','BEGIN:VEVENT',
   'UID:'+app.id+'@hireai','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(start),'DTEND:'+stamp(start+3600000),
   'SUMMARY:Interview - '+safe(app.job.title),'DESCRIPTION:'+safe(app.meeting.meeting_link),'END:VEVENT','END:VCALENDAR','']
  saveFile('interview.ics','text/calendar',lines.join('\r\n'))
 }
 return <button type="button" className="soft" onClick={download}><CalendarPlus/>Add to calendar</button>
}

const phases=['APPLIED','UNDER_REVIEW','SHORTLISTED','INTERVIEW_SCHEDULED','OFFERED','REJECTED','WITHDRAWN']
const names=['Applied','In review','Shortlisted','Interview','Offered','Rejected','Withdrawn']
export function Pipeline({apps,hr,open}){
 const [stage,filter]=useState(''),[q,query]=useState(''),[job,pick]=useState('')
 const titles=new Map<string,string>(apps.map(a=>[a.jobId,a.jobTitle]))
 const pool=apps.filter(a=>(!job||a.jobId===job)&&[a.jobTitle,a.companyName,hr?a.candidateName:''].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 const rows=pool.filter(a=>!stage||stage===a.status)
 function exportRows(){
  const values=[['Role',hr?'Applicant':'Company','Stage','Submitted','Updated'],...rows.map(a=>[a.jobTitle,hr?a.candidateName:a.companyName,a.status,a.createdAt,a.updatedAt])]
  const escape=(s:string)=>'"'+String(s||'').replace(/^[\s]*[=+@-]/,m=>"'"+m).replaceAll('"','""')+'"'
  saveFile('hireai-applications.csv','text/csv',values.map(r=>r.map(escape).join(',')).join('\r\n'))
 }
 return <section><div className="filters">
 <input className="lookup" aria-label="Search applications" type="search" placeholder={hr?'Search applicants or roles':'Search roles or companies'} value={q} onChange={e=>query(e.target.value)}/>
 {hr&&<select aria-label="Role" value={job} onChange={e=>pick(e.target.value)}><option value="">All roles</option>{[...titles].map(([id,title])=><option value={id} key={id}>{title}</option>)}</select>}
 <button className="soft" onClick={exportRows} disabled={!rows.length}><Download/>Export {rows.length} rows</button></div>
 <div className="pipeline">{phases.map((p,i)=>{
  const n=pool.filter(a=>a.status===p).length
  return <button key={p} aria-pressed={stage===p} onClick={()=>filter(stage===p?'':p)}>
    <small>{names[i]}</small><strong>{n}</strong>
    <div><span style={{width:(100*n/(pool.length||1))+'%',background:['#7456ef','#4e87ff','#19ac99','#ed9b41','#13a05b','#dd5675','#9694a7'][i]}}/></div>
  </button>
 })}</div>
 {stage&&<button className="soft" onClick={()=>filter('')}>All stages <X/></button>}
 {!rows.length&&<p>No matching applications</p>}
 {rows.map(a=><button key={a.id} className="panel between entry" onClick={()=>open(a.id)}><div>{hr?a.candidateName:a.jobTitle}<small>{hr?a.jobTitle:a.companyName} · {new Date(a.createdAt).toLocaleDateString()}</small></div><div className="row">{names[phases.indexOf(a.status)]} <ArrowUpRight/></div></button>)}</section>
}

export function Compare({jobs,toggle,pay,label,open}){
 const [expanded,show]=useState(false)
 if(!jobs.length)return null
 const features=[
  ['Company',j=>j.company.name],['Location',j=>j.location||'Flexible'],['Mode',j=>label(j.remoteType)],
  ['Type',j=>label(j.employmentType)],['Minimum experience',j=>j.minExperienceYears==null?'Unspecified':j.minExperienceYears+' yrs'],
  ['Annual pay',pay],['Skills',j=>j.requiredSkills.join(', ')||'Unspecified']
 ] as const
 return <section className="compare panel">
 <div className="between wraprow"><b><Scale/> Compare {jobs.length} / 3</b><button className="primary" onClick={()=>show(!expanded)}>{expanded?'Collapse':'Side by side'}</button></div>
 <div className="row wraprow">{jobs.map(j=><button className="soft" key={j.id} onClick={()=>toggle(j.id)}>{j.title}<X/></button>)}</div>
 {expanded&&<div style={{overflowX:'auto'}}><table><thead><tr><th>Role</th>{jobs.map(j=><th key={j.id}><button onClick={()=>open(j.id)}>{j.title}<ArrowUpRight/></button></th>)}</tr></thead><tbody>{features.map(([name,get])=><tr key={name}><th>{name}</th>{jobs.map(j=><td key={j.id}>{get(j)}</td>)}</tr>)}</tbody></table></div>}
 </section>
}

export function Practice({questions,index,step}){
 const [notes,setNotes]=useState<Record<number,string>>({})
 const [done,mark]=useState<number[]>([])
 const [start,setStart]=useState(0)
 const current=questions[index]
 function next(i:number){step(i);setStart(0)}
 return <div className="practice">
 <small>Practice {index+1} / {questions.length} · {current.category}</small>
 <h3>{current.question}</h3>
 <details key={index}><summary>Show hint</summary><p>{current.tips}</p></details>
 <textarea aria-label="Practice answer" placeholder="Draft your answer here. Notes stay in this session." value={notes[index]||''} onChange={e=>setNotes({...notes,[index]:e.target.value})}/>
 <div className="between wraprow"><button className="soft" onClick={()=>setStart(start?0:Date.now())}>{start?<><RotateCcw/>Reset</>:<><Timer/>90 sec</>}</button>
 {start>0&&<Countdown start={start}/>}
 <label className="row"><input type="checkbox" checked={done.includes(index)} onChange={e=>mark(e.target.checked?[...done,index]:done.filter(i=>i!==index))}/>Practised · {done.length}/{questions.length}</label></div>
 <div className="between wraprow"><button disabled={index===0} onClick={()=>next(index-1)}>Previous</button><button className="primary" onClick={()=>next((index+1)%questions.length)}>Next question</button></div>
 <button onClick={()=>saveFile('interview-notes.txt','text/plain',questions.map((q,i)=>q.question+'\n'+(notes[i]||'')+'\nHint: '+q.tips).join('\n\n'))}><Download/>Save practice notes</button>
 </div>
}
import {useEffect} from 'react'
function Countdown({start}){
 const [time,update]=useState(90)
 useEffect(()=>{
  const id=setInterval(()=>{const remaining=Math.max(0,90-Math.floor((Date.now()-start)/1000));update(remaining);if(!remaining)clearInterval(id)},300)
  return ()=>clearInterval(id)
 },[start])
 return <b role="timer">{time?time+'s':'Time up'}</b>
}
