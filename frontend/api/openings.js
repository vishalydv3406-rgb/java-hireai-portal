// Public, allowlisted employer boards only. No cookies, credentials or applicant data.
const boards=new Map([['notion','Notion'],['ema','Ema'],['bolna','Bolna AI']])
const vocabulary=['Java','Spring Boot','Spring Security','Hibernate','JPA','PostgreSQL','MySQL','Redis','Kafka','Docker','Kubernetes','AWS','Azure','GCP','React','TypeScript','JavaScript','HTML','CSS','Tailwind CSS','Next.js','Node.js','Express','Python','FastAPI','Go','C++','C#','.NET','SQL','Figma','Scala','Swift','Kotlin','Pandas','TensorFlow','PyTorch','Spark','Tableau','MongoDB','Rust','GraphQL','REST API','Microservices','CI/CD','Git','GitHub','Linux','Elasticsearch','pgvector','OpenAI','Prompt Engineering','Machine Learning']
const patterns=vocabulary.map(skill=>new RegExp('(?<![a-z0-9])'+skill.replaceAll('.','\\.').replaceAll('+','\\+')+'(?![a-z0-9])','i'))
export default async function handler(req,res){
 const board=req.query.board
 if(req.method!=='GET'||!boards.has(board))return res.status(404).end()
 try{
  const upstream=await fetch('https://api.ashbyhq.com/posting-api/job-board/'+board+'?includeCompensation=true',{signal:AbortSignal.timeout(8500),redirect:'error'})
  if(!upstream.ok)throw Error()
  const data=await upstream.json()
  if(!Array.isArray(data.jobs))throw Error()
  const jobs=[]
  for(const j of data.jobs){
   if(j.isListed!==true||!j.title||!j.jobUrl?.toLowerCase().startsWith('https://jobs.ashbyhq.com/'+board+'/'))continue
   const description=j.descriptionPlain||''
   const text=j.title+' '+description
   jobs.push({title:j.title,externalUrl:j.jobUrl,description,location:j.location||'',
    remoteType:(j.workplaceType||(j.isRemote?'Remote':'Unspecified')).toUpperCase(),
    employmentType:(j.employmentType||'Unspecified').replace(/([a-z])([A-Z])/g,'$1_$2').toUpperCase(),
    requiredSkills:vocabulary.filter((_,i)=>patterns[i].test(text)),publishedAt:j.publishedAt,
    compensation:j.compensation?.scrapeableCompensationSalarySummary||''})
  }
  const payload=JSON.stringify({jobs,company:boards.get(board),fetchedAt:new Date().toISOString()})
  if(Buffer.byteLength(payload)>4_400_000)throw Error()
  res.setHeader('Cache-Control','public, max-age=120')
  res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=600, stale-while-revalidate=300')
  res.setHeader('Content-Type','application/json; charset=utf-8')
  res.status(200).end(payload)
 }catch{
  res.setHeader('Cache-Control','no-store')
  res.status(502).end()
 }
}
