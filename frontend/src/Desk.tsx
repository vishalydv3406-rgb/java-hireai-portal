import {useState,useEffect,useRef,useMemo} from 'react'
import {ArrowUpRight,Layers,LayoutGrid,BriefcaseBusiness,Users,CalendarDays,Sparkles,ClipboardList,Search,Bell,CircleHelp,Plus,Download,Maximize2,Minimize2,ChevronLeft,ChevronRight,MoreHorizontal,Sun,Moon,Bookmark,Compass,FileText,Menu,X,Settings,ArrowRight,Check,Clock} from 'lucide-react'
import {api} from './services/api'

const phases={APPLIED:'New',UNDER_REVIEW:'In review',SHORTLISTED:'Shortlisted',INTERVIEW_SCHEDULED:'Interview',OFFERED:'Offered',REJECTED:'Rejected',WITHDRAWN:'Withdrawn'}
const closed=['REJECTED','WITHDRAWN','OFFERED']
const initials=name=>String(name||'?').trim().split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase()
const stamp=s=>new Date(s).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})
const monthKey=d=>d.getFullYear()*12+d.getMonth()
const menuHR=[
 ['Dashboard','Dashboard',LayoutGrid],['My listings','Listings',BriefcaseBusiness],['Candidates','Candidates',Users],['Schedules','Schedules',CalendarDays],
 ['Analysis','Match analysis',Sparkles],['Applicants','Submissions',ClipboardList],['Explore','Explore jobs',Compass]
]
const menuCandidate=[
 ['Dashboard','Dashboard',LayoutGrid],['Explore','Explore jobs',Compass],['Saved','Saved jobs',Bookmark],['Applications','Applications',ClipboardList],
 ['Schedules','Interviews',CalendarDays],['Match lab','Match lab',Sparkles],['Account','My résumés',FileText]
]
function examples(hr){
 const today=new Date()
 const people=['Adelaide Thorne','Julian Mercer','Fiona Hallowell','Rohan Mehta','Maya Rao','Ellis Greene','Isha Patel','Liam Ellis']
 const jobs=['Full Stack Engineer','DevOps Specialist','Product Designer','Java Engineer','Data Analyst','Platform Engineer','UX Researcher','Cloud Engineer']
 const companies=['Northbeam','Skygrid','Pixelbay','Oak Studio','Atlas Works','Lumen','Skygrid','Northbeam']
 return Array.from({length:hr?32:8},(_,i)=>{
  const date=new Date(today)
  date.setDate(1)
  date.setMonth(today.getMonth()-(hr?[0,0,0,0,1,1,1,1,1,1,2,2,2,2,3,3,3,3,3,3,3,3,3,4,4,4,4,4,5,5,5,5][i]:[0,0,1,1,2,3,3,5][i]))
  date.setDate(i<3?Math.max(1,today.getDate()-i):1+i%5)
  if(date>today)date.setTime(today.getTime())
  const index=i%8
  return {id:'demo-'+i,candidateName:people[index],jobTitle:jobs[(i+Math.floor(i/8))%8],companyName:companies[index],createdAt:date.toISOString(),totalExperienceYears:[7,4,12,2,3,5,6,1][index],status:['UNDER_REVIEW','APPLIED','INTERVIEW_SCHEDULED','SHORTLISTED','UNDER_REVIEW','OFFERED','REJECTED','APPLIED'][index],matchScore:[92,88,65,83,70,81,null,55][index],time:new Date(today.getTime()+(i+1)*86400000).toISOString()}
 })
}

function Insights({apps,hr,month,pick}){
 const [large,expand]=useState(false)
 const now=new Date()
 const data=Array.from({length:6},(_,i)=>{
  const d=new Date(now.getFullYear(),now.getMonth()-5+i,1)
  const id=monthKey(d)
  return {id,title:d.toLocaleDateString(undefined,{month:'short'}),year:d.getFullYear(),n:apps.filter(a=>monthKey(new Date(a.createdAt))===id).length}
 })
 const max=Math.max(1,...data.map(x=>x.n))
 function download(){
  const blob=new Blob([['Month,Year,Applications',...data.map(d=>[d.title,d.year,d.n].join(','))].join('\n')],{type:'text/csv'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download='hireai-monthly.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 return <section className={'insights'+(large?' bigPlot':'')}>
 <div className="between"><h3>{hr?'Engagement insights':'Application activity'}</h3>
 <div className="row"><button onClick={download} title="Download monthly CSV" aria-label="Download monthly CSV"><Download/></button>
 <button onClick={()=>expand(!large)} aria-label={large?'Shrink chart':'Expand chart'}>{large?<Minimize2/>:<Maximize2/>}</button></div></div>
 <div className="plot">{data.map(d=><button key={d.id} onClick={()=>pick(month===d.id?null:d.id)} aria-pressed={month===d.id} title={d.title+' '+d.year+' · '+d.n+' applications'}>
 <span>{d.n}</span><i className={month===null&&d.n===max?'peak':''} style={{height:(d.n?Math.max(4,100*d.n/max):1)+'%'}}/><b>{d.title}</b>
 </button>)}</div>
 <small>{month===null?'Monthly submissions · Select a month to filter':'Showing '+data.find(d=>d.id===month)?.title+' · Select again to clear'}</small></section>
}

function ApplicationsTable({hr,apps,open,search,month,clear,analysis,all}){
 const [tab,filter]=useState(analysis||all?'All':hr?'Active pool':'In progress')
 const [sort,order]=useState(analysis?'Match score':'Date applied')
 const [page,turn]=useState(0)
 const tabs=hr?['Active pool','Shortlisted','In review','All']:['In progress','Interviews','Offers','All']
 const rows=apps.filter(a=>{
  if(month!==null&&monthKey(new Date(a.createdAt))!==month)return false
  if(![a.jobTitle,hr?a.candidateName:a.companyName,phases[a.status]].join(' ').toLowerCase().includes(search.trim().toLowerCase()))return false
  if(tab==='All')return true
  if(tab===tabs[0])return !closed.includes(a.status)
  return a.status===({'Shortlisted':'SHORTLISTED','In review':'UNDER_REVIEW','Interviews':'INTERVIEW_SCHEDULED',Offers:'OFFERED'}[tab])
 }).sort((a,b)=>sort==='Match score'?(b.matchScore??-1)-(a.matchScore??-1):sort==='Experience'?(b.totalExperienceYears??-1)-(a.totalExperienceYears??-1):Date.parse(b.createdAt)-Date.parse(a.createdAt))
 useEffect(()=>turn(0),[search,month,sort,tab])
 const size=all||analysis?8:4
 const last=Math.max(0,Math.ceil(rows.length/size)-1)
 const start=Math.min(page,last)*size
 return <section className="ledger">
 <div className="ledgerTools">
 <div className="deskTabs">{tabs.map(t=><button key={t} aria-pressed={tab===t} onClick={()=>filter(t)}>{t}</button>)}</div>
 <div className="row">{month!==null&&<button onClick={clear}>Clear month <X/></button>}<label>Sort by <select aria-label="Sort submissions" value={sort} onChange={e=>order(e.target.value)}><option>Date applied</option><option>Match score</option>{hr&&<option>Experience</option>}</select></label></div>
 </div>
 <div className="deskColumns deskHead"><span>{hr?'Candidate':'Company'}</span><span>Applied role</span><span>Match score</span><span>{hr?'Experience':'Submitted'}</span><span>Phase</span><span/></div>
 {rows.slice(start,start+size).map((a,i)=>{
 const name=hr?a.candidateName:a.companyName
 return <button className="deskColumns ledgerRow" key={a.id} onClick={()=>open(a)}><span className="person"><span className={'monogram tone'+(i%4)}>{initials(name)}</span><span>{name}<small>{hr?'Applied '+stamp(a.createdAt):a.jobTitle}</small></span></span>
 <span className="appliedRole">{a.jobTitle}</span>
 <span className="fitCell">{a.matchScore==null?'Unscored':<><i/><b>{a.matchScore}%</b> <span>match</span></>}</span>
 <span className="years">{hr?a.totalExperienceYears==null?'Not listed':a.totalExperienceYears+' yr':stamp(a.createdAt)}</span>
 <span className={'phase '+a.status}>{!hr&&a.status==='APPLIED'?'Applied':phases[a.status]}</span><MoreHorizontal/></button>
 })}
 {!rows.length&&<div className="emptyDesk"><ClipboardList/><h3>{apps.length?'No results in this view':hr?'Your first submission will appear here':'No applications yet'}</h3><p>{apps.length?'Try another tab, month or search.':hr?'Share a published listing to start receiving applications.':'Apply to a portal job to track your progress.'}</p></div>}
 <div className="pager between"><small>{rows.length?('Showing '+(start+1)+'–'+Math.min(start+size,rows.length)+' of '+rows.length):'0 records'}</small><div className="row"><button disabled={!start} onClick={()=>turn(Math.max(0,start/size-1))}><ChevronLeft/> Previous</button><button disabled={start/size>=last} onClick={()=>turn(start/size+1)}>Next page <ChevronRight/></button></div></div>
 </section>
}

function Schedule({apps,hr,open,preview}){
 const [times,set]=useState<any[]>([]),[failed,fail]=useState(false)
 useEffect(()=>{
  if(preview)return
  let valid=true
  api('activity/schedule').then(r=>{if(valid)set(r)}).catch(()=>{if(valid)fail(true)})
  return ()=>{valid=false}
 },[apps,preview])
 const meetings=apps.filter(a=>a.status==='INTERVIEW_SCHEDULED').map(a=>({...a,time:preview?a.time:times.find(t=>t.application_id===a.id)?.scheduled_at})).sort((a,b)=>Date.parse(a.time)-Date.parse(b.time))
 return <section><h1>Interviews</h1><p>Meeting times use your local timezone. Open an application for details.</p>
 {failed&&<p role="alert">Schedule times unavailable. Open an application to check its meeting.</p>}
 {meetings.map(a=><button className="meetingRow" key={a.id} onClick={()=>open(a)}><CalendarDays/><span>{hr?a.candidateName:a.companyName}<small>{a.jobTitle}</small></span><span>{a.time?new Date(a.time).toLocaleString():'View details'}</span><ArrowUpRight/></button>)}
 {!meetings.length&&<p>No interviews scheduled.</p>}</section>
}

export function Desk({children,user,hr,page,nav,profile,apps,alerts,dark,theme,create,notify,review,preview,login,loading,error,retry,count,resumes}){
 const [query,setQuery]=useState(''),[month,pick]=useState<number|null>(null),[drawer,toggle]=useState(false)
 const [detail,show]=useState<any>(null)
 const pop=useRef<HTMLDialogElement>(null)
 const demo=useMemo(()=>examples(hr),[hr])
 const records=preview?demo:apps
 const name=preview?(hr?'Victoria Chambers':'Aarav Sharma'):profile.fullName||user?.fullName||'there'
 const sidebar=hr?menuHR:menuCandidate
 const interviews=records.filter(a=>a.status==='INTERVIEW_SCHEDULED')
 const overview=page==='Dashboard'
 const analysis=page==='Analysis'
 const table=overview||analysis||page==='Candidates'
 function go(p){
  toggle(false);setQuery('');pick(null)
  if(preview&&!['Dashboard','Schedules','Candidates','Analysis'].includes(p))return login()
  nav(p)
 }
 function open(a){if(preview)show(a);else review(a.id)}
 useEffect(()=>{if(detail)pop.current?.showModal();else pop.current?.close()},[detail])
 useEffect(()=>{pick(null);toggle(false)},[page])
 if(!user&&!preview)return children
 return <div className={'desk '+(hr?'talent':'career')}>
 {drawer&&<button className="deskShade" aria-label="Dismiss menu" onClick={()=>toggle(false)}/>}
 <div className={'rail'+(drawer?' revealed':'')}>
 <button className="wordmark" onClick={()=>go('Dashboard')}><span><Layers/></span>HireAI</button>
 <div className="deskNav">
 {sidebar.map(([id,text,Icon]:any,i)=><div key={id}>
 {(i===0||i===4)&&<div className="overline">{!i?hr?'Management':'My career':hr?'Match lab':'My tools'}</div>}
 <button aria-current={page===id?'page':undefined} onClick={()=>go(id)}><Icon/>{text}</button></div>)}
 </div>
 <div className="railFoot">
 {preview?<><b>Sample workspace</b><p>Explore with example data.</p><a href={hr?'#candidate-preview':'#recruiter-preview'}>{hr?'Candidate':'Recruiter'} preview <ArrowRight/></a><a href="#home">Back to Explore</a></>:<><b>{hr?profile.company?.name||'Recruiter workspace':'Candidate workspace'}</b><p>{hr?count+' published listings':resumes.length+' résumés · '+count+' saved jobs'}</p><button onClick={()=>go('Account')}><Settings/>Account settings</button></>}
 </div></div>
 <div className="deskBody">
 <div className="deskBar">
 <button className="railToggle" aria-label="Workspace menu" aria-expanded={drawer} onClick={()=>toggle(!drawer)}><Menu/></button>
 <label className="deskSearch"><Search/><input type="search" placeholder={hr?'Search by candidate, role or phase':'Search by company, role or phase'} aria-label="Search submissions" value={query} onChange={e=>{if(!table)nav('Dashboard');setQuery(e.target.value)}}/></label>
 {preview&&<button className="demoBadge" onClick={login}>Preview · Sign in</button>}
 <button className="deskBell" aria-label="Notifications" onClick={preview?login:notify}><Bell/>{!preview&&alerts.some(t=>!t.read)&&<i/>}</button>
 <button aria-label="Dashboard help" className="helpDesk" onClick={()=>show('help')}><CircleHelp/></button>
 <button aria-label="Change theme" onClick={()=>theme(!dark)}>{dark?<Sun/>:<Moon/>}</button>
 <button className="identity" onClick={()=>go('Account')}><span>{name}<small>{hr?'Recruiter':'Candidate'}</small></span><span className="monogram">{initials(name)}</span></button></div>
 {table||page==='Schedules'?<main className="deskMain">
 {error&&!preview&&<p role="alert">{error}<button onClick={retry}>Retry</button></p>}
 {loading&&!preview?<p role="status">Loading your workspace…</p>:page==='Schedules'?<Schedule apps={records} hr={hr} open={open} preview={preview}/>:<>
 {overview?<><div className="deskIntro"><div><div className="overline">{hr?'Overview dashboard':'Career dashboard'}</div>
 <h1>Welcome back, {name.split(' ')[0]}.</h1>
 <p>{hr?'Track submissions and interviews across your listings.':'Keep track of your applications and prepare for your next interview.'}</p></div>
 <div className="deskStats">
 <button onClick={()=>go(hr?'Candidates':'Applications')}><span className="overline">{hr?'Submissions':'Applications'}</span><strong>{records.length}</strong></button>
 <button onClick={()=>go('Schedules')}><span className="overline">Interviews</span><strong>{interviews.length}</strong></button>
 <button className="solidDesk" onClick={preview?login:hr?create:()=>go('Explore')}>{hr?<Plus/>:<Compass/>}{hr?'Create listing':'Explore jobs'}</button></div></div>
 <div className="deskPanels">
 <section className="deskFeature"><div className="overline"><Sparkles/>{hr?'Intelligent matching':'Résumé studio'}</div>
 <h2>{hr?'Review skill matches':'Find your strongest matches'}</h2>
 <p>{hr?'Compare skills listed in each application with the role requirements. Review the full application before deciding.':'Compare your résumé with a job description and practise role-specific interview questions.'}</p>
 <div className="row"><button className="paperAction" onClick={()=>go(hr?'Analysis':'Match lab')}>{hr?'Run analysis':'Open Match lab'}<ArrowUpRight/></button>
 <button onClick={()=>hr?show('method'):go('Account')}>{hr?'Methodology':'My résumés'}</button></div></section>
 <Insights apps={records} hr={hr} month={month} pick={pick}/></div></>:<><div className="overline">Recruiter workspace</div><h1>{analysis?'Match analysis':'Candidates'}</h1>
 <p>{analysis?'Sorted by skill overlap. Missing scores mean there was insufficient text or no recognised skills.':'Open any submission to see the application and manage its stage.'}</p></>}
 <ApplicationsTable key={page} apps={records} hr={hr} open={open} search={query} month={month} clear={()=>pick(null)} analysis={analysis} all={!overview}/>
 </>}
 <footer className="deskBottom">HireAI · {hr?'Recruiter':'Candidate'} workspace<button onClick={()=>show('help')}>Help & privacy</button></footer>
 </main>:children}
 </div>
 <dialog ref={pop} onCancel={()=>show(null)}><section><div className="between"><h2>{detail==='help'?'Workspace guide':detail==='method'?'How matching works':'Sample application'}</h2><button aria-label="Close information" onClick={()=>show(null)}><X/></button></div>
 {detail==='help'?<p>Search your submissions by role or phase. Select a chart bar to filter by month. Open a row to view its history. {hr?'Only applications to your own listings appear here.':'Your résumé is shared with a recruiter when you attach it to an application.'}</p>:detail==='method'?<p>The score measures the percentage of recognised role skills that appear in the submitted résumé. It does not assess proficiency or predict job performance. Unscored applications still need review.</p>:detail&&<><h3>{hr?detail.candidateName:detail.companyName}</h3><p>{detail.jobTitle} · {phases[detail.status]}</p><p>Submitted {stamp(detail.createdAt)}</p><p>Sample data only. Sign in to manage your own applications.</p></>}
 </section></dialog></div>
}
