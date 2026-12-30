import {Desk} from './Desk'
import practice from './practice.json'
import {loadBoards,clearBoards,publicBoard} from './boards.mjs'
import {Globe2,Briefcase,House,PanelsTopLeft,Building,RotateCw} from 'lucide-react'
import Copilot from './Copilot'
import {Pipeline,Calendar,Compare,Practice} from './Workspace'
import {Scale} from 'lucide-react'
import Semantic from "./Semantic"
import {useState as state,useEffect,useRef} from 'react'
import {Bell,Bookmark,Search,MapPin,ArrowUpRight,ArrowRight,Sun,Moon,SlidersHorizontal,Sparkles,BriefcaseBusiness,UserRound,FileText,X,Check,Send,Building2,Layers,Compass,Clock,Plus,Copy,LogOut,ChevronRight,LayoutGrid,Rows3} from 'lucide-react'
import {api,login,session,all} from './services/api'
import {memo} from 'react'
import Illustration from './Sky'
const Sky=memo(Illustration)
const label=(s='')=>s.toLowerCase().replaceAll('_',' ').replace(/^./,c=>c.toUpperCase())
const options=(a:string[])=>a.map(x=><option key={x} value={x}>{label(x)}</option>)
const modes=['REMOTE','HYBRID','ONSITE'],types=['FULL_TIME','INTERNSHIP','CONTRACT','PART_TIME','FREELANCE']
const stages=['APPLIED','UNDER_REVIEW','SHORTLISTED','INTERVIEW_SCHEDULED','OFFERED']
function field(name:string,title:string,value:any='',type='text',required=false){
 return <label>{title}{type==='area'?<textarea name={name} defaultValue={value} required={required}/>:<input name={name} type={type} min={type==='number'?0:undefined} defaultValue={value} required={required}/>}</label>
}
function pay(j){
 if(j.externalUrl)return j.compensation||'See employer listing'
 const fmt=n=>new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(n)
 return j.salaryMin||j.salaryMax?({USD:'$',INR:'₹',EUR:'€',GBP:'£'}[j.salaryCurrency]||j.salaryCurrency+' ')+[j.salaryMin,j.salaryMax].filter(n=>n!=null).map(fmt).join(' – '):'Salary undisclosed'
}
function Logo({job:j}){
 if(j.externalUrl)return <span className={'logo employerLogo '+j.company.name.split(' ')[0]}>{j.company.name[0]}</span>
 const n=j.company.name,i=[...n].reduce((a,x)=>a+x.charCodeAt(0),0)%6
 const Icon=[Layers,Compass,Sparkles,Building2,Send,BriefcaseBusiness][i]
 return <span className={'logo tint'+i}><Icon size={24}/></span>
}
const sample=j=>j.id.startsWith('50000000-0000-0000-0000-')
export default function App(){
 const user=session()?.user,hr=user?.role==='RECRUITER',role=hr?'recruiter/':'candidate/'
 const [route,setRoute]=state(location.hash)
 const preview=!user&&['#recruiter-preview','#candidate-preview'].includes(route)
 const [page,go]=state(user||preview?'Dashboard':'Explore'),[pop,modal]=state(''),[dark,theme]=state(localStorage.theme==='dark')
 const [jobs,setJobs]=state<any[]>(practice),[saved,save]=state([]),[resumes,files]=state([]),[apps,track]=state([]),[mine,posts]=state([]),[profile,profileSet]=state<any>({})
 const [compare,choose]=state<string[]>([])
 const [skills,preferences]=state('')
 function toggle(id:string){
  if(compare.includes(id))choose(compare.filter(k=>k!==id))
  else if(compare.length<3)choose([...compare,id])
  else toast('Remove a job before adding a fourth.')
 }
 const skillSet=skills.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean)
 function coverage(j){
  const terms:string[]=j.requiredSkills
  return terms.length?Math.round(100*terms.filter(t=>skillSet.includes(t.toLowerCase())).length/terms.length):-1
 }
 const [real,onlyReal]=state(false)
 const [outside,external]=state(false),[directory,receive]=state<any>(null),[sync,syncNow]=state(0)
 const [limit,more]=state(9)
 const searchBox=useRef<HTMLInputElement>(null)
 const localKey='hireai:bookmarks:'+user?.id
 const [stars,star]=state<string[]>(()=>{try{return user?JSON.parse(localStorage.getItem(localKey)||'[]'):[]}catch{return []}})
 const needsFeed=(page==='Explore'&&outside)||(page==='Saved'&&stars.length>0)
 useEffect(()=>{
  if(!needsFeed||(directory&&!directory.pending))return
  let valid=true
  const accept=data=>{if(valid)receive(data)}
  loadBoards('all',publicBoard,accept).then(accept)
  return ()=>{valid=false}
 },[needsFeed,sync])
 const employerJobs=directory?.jobs||[]
 const combined=[...jobs,...employerJobs]
 function switchBoard(value){external(value);onlyReal(false);more(9);choose([])}
 function saveRole(j){
  if(!j.externalUrl)return bookmark(j.id)
  if(!user){pick(j);modal('Sign in');return}
  const next=stars.includes(j.id)?stars.filter(id=>id!==j.id):[...stars,j.id]
  try{localStorage.setItem(localKey,JSON.stringify(next));star(next);toast(next.includes(j.id)?'Saved on this device':'Removed from this device')}catch{toast('Could not save in this browser')}
 }
 function pinned(j){return (j.externalUrl?stars:saved).includes(j.id)}
 function showRole(id){
  const found=employerJobs.find(j=>j.id===id)
  if(found){pick(found);modal('Role details')}else openJob(id)
 }
 const [q,query]=state(''),[loc,city]=state(''),[mode,work]=state(''),[type,kind]=state(''),[sort,order]=state('Recent'),[list,layout]=state(false)
 useEffect(()=>{more(9)},[q,loc,mode,type,page,outside,sort,real])
 useEffect(()=>{
  function focus(e:KeyboardEvent){
   if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&searchBox.current&&!document.querySelector('dialog[open]')&&!/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)){
    e.preventDefault();searchBox.current.focus()
   }
  }
  window.addEventListener('keydown',focus)
  return ()=>window.removeEventListener('keydown',focus)
 },[])
 const [job,pick]=state<any>({}),[app,select]=state<any>({}),[fit,result]=state<any>(null),[index,step]=state(0)
 const [error,fail]=state(''),[loading,load]=state(true),[busy,setBusy]=state(false),[msg,toast]=state('')
 const [alerts,notify]=state([]),[stage,setStage]=state('')
 async function showApplication(id){
  const {detail,events,interviews}=await api('activity/'+id)
  select({...detail,events,meeting:interviews[0]})
  setStage(detail.status)
  modal(hr?'Review application':'Application')
 }
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{document.documentElement.dataset.theme=localStorage.theme=dark?'dark':'light'},[dark])
 useEffect(()=>{if(pop){dialog.current.showModal();dialog.current.scrollTop=0}else dialog.current.close()},[pop])
 useEffect(()=>{if(msg){let t=setTimeout(()=>toast(''),4200);return ()=>clearTimeout(t)}},[msg])
 useEffect(()=>{
  function change(){setRoute(location.hash);go(user||['#recruiter-preview','#candidate-preview'].includes(location.hash)?'Dashboard':'Explore');modal('');window.scrollTo(0,0)}
  window.addEventListener('hashchange',change)
  return ()=>window.removeEventListener('hashchange',change)
 },[user?.id])
 async function run(fn){
  if(busy)return
  setBusy(true)
  try{await fn()}catch(e){toast(e.message)}finally{setBusy(false)}
 }
 useEffect(()=>{
  if(!(user||preview)||document.getElementById('deskFonts'))return
  const link=document.createElement('link')
  link.id='deskFonts'
  link.rel='stylesheet'
  link.href='https://api.fontshare.com/v2/css?f[]=zodiak@400,500,700&f[]=switzer@400,500,600&display=swap'
  document.head.append(link)
 },[!!user,preview])
 const generation=useRef(0)
 const [checking,check]=state(true),[offline,setOffline]=state(false)
 async function refresh(){
  const token=++generation.current
  const current=()=>token===generation.current
  fail('');check(true);setOffline(false)
  all('jobs').then(data=>{if(current())setJobs(data)})
   .catch(()=>{if(current())setOffline(true)})
   .finally(()=>{if(current())check(false)})
  if(!user){load(false);return}
  async function update(request,apply){
   try{const data=await request;if(current())apply(data)}
   catch(e){if(current())fail(e.message)}
  }
  const core=[update(all(role+'applications'),track),update(api(role+'profile'),profileSet)]
  if(hr)core.push(update(all(role+'jobs'),posts))
  else{
   update(api(role+'saved'),save)
   update(api(role+'resumes'),files)
  }
  update(api('activity'),notify)
  await Promise.all(core)
  if(current())load(false)
 }
 useEffect(()=>{
  if(preview)return
  refresh()
  if(location.hash.startsWith('#job/'))openJob(location.hash.slice(5))
  return ()=>{generation.current++}
 },[preview])
 function nav(p){
  if(!user&&!preview&&!['Explore','Match lab'].includes(p)){modal('Sign in');return}
  modal('');go(p);window.scrollTo(0,0)
 }
 function openJob(id){
  const demo=practice.find(j=>j.id===id)
  if(demo){pick({...demo,...jobs.find(j=>j.id===id)});modal('Role details');return}
  run(async()=>{pick(await api('jobs/'+id));modal('Role details')})}
 async function mutate(url,method,data,message){
  await api(url,method,data);modal('');toast(message);await refresh()
 }
 function bookmark(id){
  if(!user)return modal('Sign in')
  run(async()=>{const exists=saved.includes(id);await api('candidate/saved/'+id,exists?'DELETE':'PUT');save(exists?saved.filter(x=>x!==id):[...saved,id]);toast(exists?'Removed from saved jobs':'Saved to your shortlist')})
 }
 function match(j){pick(j);result(null);step(0);nav('Match lab')}
 const menu=['Explore','Saved','Applications','Match lab']
 const onBoard=page==='Explore'&&outside
 const boardBusy=needsFeed&&(!directory||directory.pending>0)
 const waiting=page==='My listings'?loading:onBoard?boardBusy&&!employerJobs.length:page==='Saved'?loading||boardBusy:checking&&real
 const filtered=(page==='My listings'?mine:page==='Saved'?combined:onBoard?employerJobs:jobs).filter(j=>page==='My listings'||((!real||!sample(j))&&(page!=='Saved'||pinned(j))&&
 [j.title,j.company.name,...j.requiredSkills].join(' ').toLowerCase().includes(q.trim().toLowerCase())&&
 (j.location||'').toLowerCase().includes(loc.trim().toLowerCase())&&(!mode||j.remoteType===mode)&&(!type||j.employmentType===type)))
 filtered.sort((a,b)=>sort==='Skills'?coverage(b)-coverage(a):sort==='Experience'?(a.minExperienceYears||0)-(b.minExperienceYears||0):sort==='Company'?a.company.name.localeCompare(b.company.name):Date.parse(b.publishedAt)-Date.parse(a.publishedAt))
 function clear(){order('Recent');preferences('');onlyReal(false);query('');work('');kind('');city('')}
 function submit(e){
  e.preventDefault()
  const f=new FormData(e.currentTarget),d:any=Object.fromEntries(f)
  run(async()=>{
   if(pop==='Sign in'||pop==='Create account'){
    const data=await api(pop==='Sign in'?'auth/login':'auth/register','POST',d)
    if(!preview&&job.id&&!job.externalUrl&&!sample(job)&&data.user.role==='CANDIDATE')history.replaceState(null,'','#job/'+job.id)
    if(preview)history.replaceState(null,'',location.pathname)
    login(data);location.reload();return
   }
   if(pop==='Profile')return mutate(role+'profile','PUT',d,'Profile updated')
   if(pop==='New company'){await mutate('companies','POST',d,'Company linked. You can now publish a job.');pick({});modal('Post a job');return}
   if(pop==='Upload résumé'){
     await mutate('candidate/resumes','POST',f,'Résumé saved')
     if(page!=='Account'&&job.id)modal('Apply')
     return
   }
   if(pop==='Apply')return mutate('candidate/applications','POST',{...d,jobId:job.id,resumeId:d.resumeId||null},'Application submitted')
   if(d.scheduledAt)d.scheduledAt=new Date(d.scheduledAt).toISOString()
   if(pop==='Review application')return mutate(role+'applications/'+app.id+'/status','PATCH',d,'Application updated')
   if(['Post a job','Edit job'].includes(pop)){
     if(+d.salaryMin>+d.salaryMax)throw Error('Check your salary range.')
     const edit=pop==='Edit job'
     return mutate('recruiter/jobs'+(edit?'/'+job.id:''),edit?'PUT':'POST',d,edit?'Changes saved':'Job published')
   }
   if(page==='Match lab'){
    if(d.resumeId)d.resumeText=(await api('candidate/resumes/'+d.resumeId)).extractedText
    if(!d.resumeText?.trim())throw Error('Add résumé text or choose a readable document.')
    const [score,prep]=await Promise.all(['match','interview-prep'].map(p=>api('ai/'+p,'POST',d)))
    result({...score,...prep,source:d});step(0)
    requestAnimationFrame(()=>document.getElementById('score')?.scrollIntoView({behavior:'smooth',block:'nearest'}))
   }
  })
 }
 async function download(path,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(await api(path,'GET',undefined,true));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 const resumeOptions=resumes.map(r=><option key={r.id} value={r.id}>{r.originalFilename}{r.isPrimary?' · Primary':''}</option>)
 const savedButton=j=>!hr&&<button aria-label={pinned(j)?'Unsave job':'Save job'} className="icon" onClick={()=>saveRole(j)}><Bookmark fill={pinned(j)?'currentColor':'none'}/></button>
 const company=j=><div className="row"><Logo job={j}/><div><b>{j.company.name}</b><small>{j.externalUrl?'Employer listing':sample(j)?'Sample role':j.company.verificationStatus==='PENDING'?'Unverified employer':j.company.industry}</small></div></div>
 return <>
 {!user&&!preview&&<header><div className="wrap bar"><button className="brand" onClick={()=>{clear();switchBoard(false);nav('Explore')}}><img src="/favicon.svg" width="36" alt=""/>Hire<span>AI</span></button>
 <nav>{menu.map(p=><button key={p} aria-current={page===p?"page":undefined} className={page===p?'active':''} onClick={()=>{clear();nav(p)}}>{p==='Match lab'&&<Sparkles/>}{p}{p==='Saved'&&saved.length+stars.length>0?' '+(saved.length+stars.length):''}</button>)}<a className="tryDesk" href="#recruiter-preview">Dashboards</a></nav>
 <div className="row"><button className="icon" aria-label="Change theme" onClick={()=>theme(!dark)}>{dark?<Sun/>:<Moon/>}</button>
<button onClick={()=>modal('Sign in')}>Sign in</button><button className="primary" onClick={()=>modal('Create account')}>Join free <ArrowUpRight/></button></div></div></header>}
 <Desk key={preview?route:user?.id||'public'} user={user} preview={preview} hr={preview?route==='#recruiter-preview':hr} page={page} nav={p=>{clear();nav(p)}} profile={profile} apps={apps} alerts={alerts} dark={dark} theme={theme}
 create={()=>{pick({});modal(profile.company?'Post a job':'New company')}}
 notify={()=>run(async()=>{notify(await api('activity'));modal('Notifications')})}
 review={id=>run(()=>showApplication(id))} login={()=>modal('Sign in')} loading={loading} error={error} retry={refresh}
 count={hr?mine.filter(j=>j.status==='PUBLISHED').length:saved.length+stars.length} resumes={resumes}>
 <main className="wrap">
 {error&&<div className="panel" role="alert">{error} <button onClick={refresh}>Retry</button></div>}
 {page==='Explore'&&<section className="hero" onPointerMove={e=>{
  const el=e.currentTarget,r=el.getBoundingClientRect()
  el.style.setProperty('--dx',((e.clientX-r.left)/r.width-.5)*24+'px')
  el.style.setProperty('--dy',((e.clientY-r.top)/r.height-.5)*14+'px')
 }} onPointerLeave={e=>{e.currentTarget.style.setProperty('--dx','0px');e.currentTarget.style.setProperty('--dy','0px')}}><Sky/><div className="intro">
 <h1>Find your <em>next role.</em></h1><p>Explore openings, match your skills and prepare for interviews.</p></div>
 <form className="search" onSubmit={e=>{e.preventDefault();document.getElementById('results').scrollIntoView({behavior:'smooth'})}}>
 <label><Search/><input ref={searchBox} aria-label="Search jobs" type="search" placeholder="Job title, skill or company" value={q} onChange={e=>query(e.target.value)}/>{!q&&<kbd>/</kbd>}</label>
 <label><MapPin/><input aria-label="Location" type="search" placeholder="City or country" value={loc} onChange={e=>city(e.target.value)}/></label>
 <button className="primary">Search jobs <ArrowRight/></button></form>
 <div className="popular row"><b>Popular</b>{['Design','Engineer','Python','React'].map(term=><button key={term} aria-pressed={q===term} onClick={()=>query(q===term?'':term)}>{term}</button>)}</div></section>}
 {['Explore','Saved','My listings'].includes(page)&&<>
 <div className="between line" id="results"><div className="row resultTitle"><h2>{page==='Explore'?'Job openings':page} <span className="count" aria-live="polite">{waiting?'…':filtered.length}</span></h2>
 {page==='Explore'&&<div className="sourceSwitch"><button aria-pressed={!outside} onClick={()=>switchBoard(false)}>Portal</button><button aria-pressed={outside} onClick={()=>switchBoard(true)}><Globe2/>Employer boards</button></div>}</div>
 {page==='My listings'?<button className="primary" onClick={()=>{pick({});modal(profile.company?'Post a job':'New company')}}><Plus/>{profile.company?'Post a job':'Add company'}</button>:
 <div className="row viewOpts"><span>Sort by</span><select aria-label="Sort jobs" value={sort} onChange={e=>order(e.target.value)}><option>Recent</option><option>Experience</option><option>Company</option><option value="Skills">Skill match</option></select><div className="layouts"><button aria-label="Grid view" aria-pressed={!list} onClick={()=>layout(false)}><LayoutGrid/></button><button aria-label="List view" aria-pressed={list} onClick={()=>layout(true)}><Rows3/></button></div></div>}</div>
 {page!=='My listings'&&<div className="filters">{['',...modes].map((m,i)=><button key={m} aria-pressed={mode===m} className={mode===m?'chosen':'outline'} onClick={()=>work(m)}>{[<Briefcase/>,<House/>,<PanelsTopLeft/>,<Building/>][i]}{m?label(m):'All jobs'}</button>)}
 <select aria-label="Employment type" value={type} onChange={e=>kind(e.target.value)}><option value="">Job type</option>{options(types)}</select>
 {onBoard?<button className="outline" disabled={boardBusy} onClick={()=>{clearBoards();receive(null);syncNow(x=>x+1)}}><RotateCw/>Refresh</button>:<button className={real?'chosen':'outline'} onClick={()=>onlyReal(!real)}>{real&&<Check/>}Hide samples</button>}
 {(q||mode||type||loc||real)&&<button onClick={clear}>Clear filters</button>}</div>}
  {sort==='Skills'&&page!=='My listings'&&<label className="skillbox">Rank by your skills
 <input value={skills} placeholder="Enter comma-separated skills, e.g. Java, React, SQL" onChange={e=>preferences(e.target.value)}/>
 <small>Percentage of recognised job skills on your list. Your list stays in this tab.</small></label>}
 {page!=='My listings'&&<Compare jobs={combined.filter(j=>compare.includes(j.id))} open={showRole} toggle={toggle} pay={pay} label={label}/>}
 {page==='Explore'&&!outside&&offline&&<p role="status">Live listings could not refresh. <button onClick={refresh}>Retry</button></p>}
 {boardBusy&&employerJobs.length>0&&<small role="status">Checking more employers…</small>}
 {needsFeed&&directory?.failed.length>0&&<p role="alert">Unavailable · {directory.failed.join(', ')}</p>}
 <div className={list?'stack':'grid'}>{filtered.slice(0,limit).map((j,i)=><article className="card" key={j.id} data-selected={compare.includes(j.id)}>
 <div className={'cardTop hue'+(i%6)}>
 <div className="between">{company(j)}<div className="row">{page!=='My listings'&&<button className="icon" aria-label={'Compare '+j.title} aria-pressed={compare.includes(j.id)} title="Compare roles" onClick={()=>toggle(j.id)}><Scale/></button>}{savedButton(j)}</div></div>
 <button className="title" onClick={()=>showRole(j.id)} disabled={j.status!=='PUBLISHED'}>{j.title}</button>
 <div className="meta"><MapPin/>{j.location||'Flexible'}{j.minExperienceYears!=null&&(' · '+(j.minExperienceYears?j.minExperienceYears+'+ yrs':'Entry level'))}</div>
 <div className="tags">{sort==='Skills'&&skills&&coverage(j)>=0&&<span className="tint0">{coverage(j)}% match</span>}<span className={'tint'+modes.indexOf(j.remoteType)}>{label(j.remoteType)}</span><span className="tint3">{label(j.employmentType)}</span>{j.requiredSkills.slice(0,2).map(s=>page==='Explore'?<button key={s} title={'Filter by '+s} onClick={()=>{query(s);document.getElementById('results')?.scrollIntoView({block:'start'})}}>{s}</button>:<span key={s}>{s}</span>)}</div></div>
 <div className="between foot"><b>{pay(j)}</b>{page==='My listings'?<button onClick={()=>run(()=>mutate('recruiter/jobs/'+j.id+'/status?status='+(j.status==='PUBLISHED'?'CLOSED':'PUBLISHED'),'PATCH',undefined,'Listing updated'))}>{j.status==='PUBLISHED'?'Close listing':'Reopen'}</button>:<button className="soft" onClick={()=>showRole(j.id)}>View job <ArrowUpRight/></button>}</div>
 </article>)}</div>
 {filtered.length>limit&&<button className="loadMore outline" onClick={()=>more(n=>n+9)}>Show more jobs <Plus/></button>}
 {checking&&page==='Explore'&&!outside&&!real&&<small role="status">Checking for live listings…</small>}
 {waiting?<><div className="grid skeleton" aria-hidden="true">{[0,1,2].map(i=><div key={i}/>)}</div><p role="status">{onBoard?'Checking employer boards…':'Loading openings… The free API may take up to two minutes to wake up.'}</p></>:!filtered.length&&!boardBusy&&!(checking&&page==='Explore'&&!outside)&&<div className="panel"><h3>{page==='Saved'?'No saved jobs here yet':page==='My listings'?'Publish your first role':'No matching jobs'}</h3><button onClick={()=>{clear();nav('Explore')}}>Browse all jobs <ArrowRight/></button></div>}</>}
 {page==='Account'&&<>
 <div className="between line"><h2>My account</h2><button onClick={()=>run(async()=>{try{await api('auth/logout','POST',{refreshToken:session().refreshToken})}finally{login(null);location.href='/'}})}><LogOut/>Sign out</button></div>
 <div className="split"><section className="panel"><UserRound/><h2>{profile.fullName}</h2><p>{profile.email}</p><p>{profile.headline||profile.title} {profile.location}</p><p>{profile.about}</p><button className="soft" onClick={()=>modal('Profile')}>Edit profile</button></section>
 {hr?<section className="panel"><Building2/><h2>{profile.company?.name||'Set up your company'}</h2><p>{profile.company?.description}</p><button className="primary" onClick={()=>profile.company?nav('My listings'):modal('New company')}>{profile.company?'Manage listings':'Add company'}</button></section>:
 <section className="panel"><FileText/><h2>My résumés</h2>{resumes.map(r=><div key={r.id} className="item"><b>{r.originalFilename}</b><p>{r.processingStatus==='FAILED'?'No readable text detected':r.extractedTextSnippet}</p>
 <div className="row wraprow">{r.isPrimary?<span>Primary</span>:<button onClick={()=>run(()=>mutate('candidate/resumes/'+r.id+'/primary','PATCH',undefined,'Primary updated'))}>Make primary</button>}
 <button onClick={()=>run(()=>download('candidate/resumes/'+r.id+'/download',r.originalFilename))}>Download</button>
 <button onClick={()=>confirm('Delete this résumé from your account and applications?')&&run(()=>mutate('candidate/resumes/'+r.id,'DELETE',undefined,'Deleted'))}>Delete</button></div></div>)}
 <button className="primary" onClick={()=>modal('Upload résumé')}><Plus/>Upload résumé</button></section>}</div></>}
 {['Applications','Applicants'].includes(page)&&<><div className="between line"><h2>{page} · {apps.length}</h2><button onClick={refresh}>Refresh</button></div>
 {!apps.length&&<section className="panel"><BriefcaseBusiness/><h3>{hr?'Applicants will appear here':'No applications yet'}</h3><button className="soft" onClick={()=>nav(hr?'My listings':'Explore')}>{hr?'Manage jobs':'Find a role'}</button></section>}
 {!!apps.length&&<Pipeline apps={apps} hr={hr} open={id=>run(()=>showApplication(id))}/>}</>}
 {page==='Match lab'&&<><h2 className="line">Match lab</h2><div className="split"><form className="panel" key={job.id} onSubmit={submit}>
 {field('jobTitle','Target role',job.title,'text',true)}
 {field('jobDescription','Job description',[job.description,job.requirements].filter(Boolean).join(' '),'area',true)}
 {!!resumes.length&&<label>Résumé<select name="resumeId"><option value="">Use pasted text</option>{resumeOptions}</select></label>}
 {field('resumeText','Paste résumé text or skills','','area',!resumes.length)}
 <button className="primary" disabled={busy}><Sparkles/>Compare skills</button></form>
 <section className="panel" id="score">{!fit?<><Sparkles/><h2>Prepare for your interview</h2><p>Compare technical keywords and practise questions based on your matches and gaps. Paste only the parts you want analysed.</p><p>This check counts recognised skills. It does not predict hiring outcomes.</p></>:<>
 <h2>{fit.overallMatchScore!=null?fit.overallMatchScore+'% skill coverage':'No score'}</h2>
 <progress value={fit.overallMatchScore||0} max="100"/><p>{fit.fitSummary}</p>
 <div className="tags">{fit.matchedSkills.map(s=><span key={s} className="tint0">✓ {s}</span>)}{fit.missingSkills.map(s=><span key={s} className="tint2">Missing · {s}</span>)}</div>
 {fit.recommendations.map(t=><p key={t}>{t}</p>)}<Semantic key={JSON.stringify(fit.source)} role={fit.source.jobTitle+" "+fit.source.jobDescription} resume={fit.source.resumeText}/><hr/>
 <Practice key={JSON.stringify(fit.source)} questions={fit.questions} index={index} step={step}/></>}</section></div></>}
 </main></Desk>
 {!preview&&(!hr||page==='Explore')&&<Copilot key={"copilot:"+(user?.id||user?.email||"guest")+resumes.map(r=>r.id).join()} resumes={resumes} jobs={real?jobs.filter(j=>!sample(j)):jobs} openJob={openJob} pay={pay}/>}
 <dialog ref={dialog} onCancel={()=>modal('')} onClick={e=>{if(e.target===dialog.current)modal('')}}>
 <section key={pop}><div className="between"><h2>{pop}</h2><button className="icon" aria-label="Close" onClick={()=>modal('')}><X/></button></div>
 {pop==='Notifications'?<>
 {!alerts.length&&<p>Application updates will appear here.</p>}
 {alerts.map((t,i)=><button key={i} className="entry" onClick={()=>run(()=>showApplication(t.entity_id))}>{!t.read?'● ':''}{t.title} · {label(t.body)} <ChevronRight/></button>)}
 {!!alerts.length&&<button className="soft" onClick={()=>run(()=>mutate('activity','PATCH',undefined,'Notifications read'))}>Mark all read</button>}
 </>:pop==='Role details'?<>
 {company(job)}<h2>{job.title}</h2><p>{job.location?.toUpperCase()===job.remoteType?'':job.location+' · '}{label(job.remoteType)} · {label(job.employmentType)}</p><b>{pay(job)}</b>
 {[['About the role',job.description],['Responsibilities',job.responsibilities],['Requirements',job.requirements],['Benefits',job.benefits]].map(([title,text])=>text&&<div key={title}><h3>{title}</h3><p className="prose">{text.replaceAll('\\n','\n')}</p></div>)}
 {sample(job)&&<p>Sample listing for practice. Applications are disabled.</p>}
 <div className="row wraprow">
 {job.externalUrl?<a className="primary applyOut" href={job.externalUrl} target="_blank" rel="noopener noreferrer">Apply on employer site <ArrowUpRight/></a>:!hr&&!sample(job)&&<button className="primary" disabled={apps.some(a=>a.jobId===job.id)} onClick={()=>modal(user?'Apply':'Sign in')}>{apps.some(a=>a.jobId===job.id)?'Already applied':'Apply now'}</button>}
 {hr&&mine.some(j=>j.id===job.id)&&<button className="primary" onClick={()=>modal('Edit job')}>Edit job</button>}
 {!hr&&<button className="soft" onClick={()=>match(job)}><Sparkles/>Check match</button>}{savedButton(job)}
 <button aria-label="Copy link" onClick={()=>run(async()=>{await navigator.clipboard.writeText(job.externalUrl||location.origin+'/#job/'+job.id);toast('Link copied')})}><Copy/></button></div></>:
 <form onSubmit={submit}>
 {['Sign in','Create account'].includes(pop)&&<>
 {pop==='Create account'&&<>{field('fullName','Full name','','text',true)}<label>Account type<select name="role" defaultValue={route==="#recruiter-preview"?"RECRUITER":"CANDIDATE"}>{options(['CANDIDATE','RECRUITER'])}</select></label></>}
 {field('email','Email','','email',true)}{field('password','Password','','password',true)}
 {pop==='Create account'&&<small>At least 8 characters with upper and lower case, a number and one of @$!%*?&#.</small>}
 <button type="button" onClick={()=>modal(pop==='Sign in'?'Create account':'Sign in')}>{pop==='Sign in'?'New here? Create account':'Already registered? Sign in'}</button></>}
 {pop==='Profile'&&<>{field('fullName','Full name',profile.fullName,'text',true)}{hr?field('title','Position',profile.title):<>{field('headline','Headline',profile.headline)}{field('location','Location',profile.location)}{field('totalExperienceYears','Years of experience',profile.totalExperienceYears,'number')}{field('about','About',profile.about,'area')}</>}</>}
 {pop==='Upload résumé'&&<><p>PDF or DOCX · up to 10 MB</p><input name="file" type="file" accept=".pdf,.docx" required/><label className="row"><input name="primary" value="true" type="checkbox" defaultChecked/>Make primary</label></>}
 {pop==='New company'&&<>{field('name','Company name','','text',true)}{field('industry','Industry')}{field('description','Company description','','area')}</>}
 {['Post a job','Edit job'].includes(pop)&&<>
 {field('title','Job title',job.title,'text',true)}{field('location','Location',job.location,'text',true)}
 <div className="split"><label>Work mode<select name="remoteType" defaultValue={job.remoteType}>{options(modes)}</select></label><label>Job type<select name="employmentType" defaultValue={job.employmentType}>{options(types)}</select></label></div>
 {field('description','Description',job.description,'area',true)}{field('requirements','Required skills',job.requirements,'area')}
 <div className="split">{field('minExperienceYears','Minimum years',job.minExperienceYears||0,'number',true)}<label>Currency<select name="salaryCurrency" defaultValue={job.salaryCurrency}>{['INR','USD','EUR','GBP'].map(c=><option key={c}>{c}</option>)}</select></label>
 {field('salaryMin','Annual minimum',job.salaryMin,'number',true)}{field('salaryMax','Annual maximum',job.salaryMax,'number',true)}</div></>}
 {pop==='Apply'&&<><h3>{job.title} · {job.company.name}</h3>
 <label>Share résumé<select name="resumeId" defaultValue={resumes.find(r=>r.isPrimary)?.id}>{!resumes.length&&<option value="">No document</option>}{resumeOptions}</select></label>
 <button type="button" onClick={()=>modal('Upload résumé')}>Upload a résumé</button>
 {field('coverLetter','Cover letter','','area',!resumes.length)}
 <small>Your name, email, profile summary and application will be shared with this recruiter.</small></>}
 {['Application','Review application'].includes(pop)&&<>
 <h3>{app.job.title} · {label(app.status)}</h3>{app.matchScore!=null&&<small>{app.matchScore}% keyword overlap with submitted résumé</small>}<b>{app.candidate.fullName}</b><p>{app.candidate.email} · {app.candidate.headline}</p><p className="prose">{app.coverLetter}</p>
 {app.resume&&app.status!=='WITHDRAWN'&&<button type="button" onClick={()=>run(()=>download(hr?'recruiter/applications/'+app.id+'/resume':'candidate/resumes/'+app.resume.id+'/download',app.resume.originalFilename))}><FileText/>{app.resume.originalFilename}</button>}
 <div className="item">{app.events.map((t,i)=><small key={i}>{label(t.new_status)} · {new Date(t.created_at).toLocaleString()}</small>)}</div>
 {app.meeting&&<Calendar app={app}/>}{app.meeting&&<p>Interview · {new Date(app.meeting.scheduled_at).toLocaleString()}<br/><a href={app.meeting.meeting_link} target="_blank" rel="noopener noreferrer">Open meeting link</a></p>}
 {hr&&stages.includes(app.status)?<><label>Stage<select name="status" value={stage} onChange={e=>setStage(e.target.value)}>{options([...stages.slice(stages.indexOf(app.status),stages.indexOf(app.status)+2),'REJECTED'])}</select></label>
 {stage==='INTERVIEW_SCHEDULED'&&<>
 {field('scheduledAt','Interview time · local timezone',app.meeting?new Date(Date.parse(app.meeting.scheduled_at)-new Date(app.meeting.scheduled_at).getTimezoneOffset()*60000).toISOString().slice(0,16):'','datetime-local',true)}
 {field('meetingLink','Meeting URL (https)',app.meeting?.meeting_link,'url',true)}</>}
 {field('notes','Message visible to applicant',app.notes,'area')}</>:<><p>{app.notes}</p>{!hr&&stages.includes(app.status)&&<button type="button" onClick={()=>confirm('Withdraw permanently?')&&run(()=>mutate('candidate/applications/'+app.id+'/withdraw','PATCH',undefined,'Application withdrawn'))}>Withdraw application</button>}</>}</>}
 {pop!=='Application'&&(pop!=='Review application'||stages.includes(app.status))&&<button className="primary" disabled={busy}>{busy?'Working…':({'Apply':'Submit application','Post a job':'Publish job','Upload résumé':'Upload','Sign in':'Sign in','Create account':'Create account'}[pop]||'Save changes')}<ArrowRight/></button>}
 </form>}
 {msg&&<p role="status">{msg}</p>}</section></dialog>
 {msg&&!pop&&<aside role="status">{msg}</aside>}
 </>
}
