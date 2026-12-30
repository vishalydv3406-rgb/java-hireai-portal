export const boards={notion:'Notion',ema:'Ema',bolna:'Bolna AI'}
const cache=new Map()
const pending=new Map()

export async function publicBoard(path){
 const key=path.split('/').pop()
 if(!Object.hasOwn(boards,key))throw Error('Unknown job board')
 const cached=cache.get(key)
 if(cached&&cached.expires>Date.now())return cached.value
 if(pending.has(key))return pending.get(key)
 async function read(url,timeout){
  const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(timeout)})
  if(!r.ok)throw Error('Board unavailable')
  const data=await r.json()
  if(!Array.isArray(data.jobs))throw Error('Unexpected job data')
  return data
 }
 const task=(async()=>{
  const vercel=location.hostname.endsWith('.vercel.app')
  let value
  if(vercel){
   try{value=await read('/api/openings?board='+key,11000)}catch{}
  }
  if(!value)value=await read((vercel?'https://hireai-portal-emc0.onrender.com':'')+'/api/v1/'+path,50000)
  cache.set(key,{value,expires:Math.min(Date.now()+300000,Date.parse(value.fetchedAt)+900000)})
  return value
 })()
 pending.set(key,task)
 try{return await task}finally{pending.delete(key)}
}
export function clearBoards(){cache.clear()}

export async function loadBoards(source,request=publicBoard,onProgress=undefined){
 const keys=source==='all'?Object.keys(boards):[source]
 const results=new Map()
 function snapshot(){
  const seen=new Map(),failed=[],counts=[],dates=[]
  for(const key of keys){
   if(!results.has(key))continue
   const label=boards[key],data=results.get(key)
   if(!Array.isArray(data?.jobs)){failed.push(label);continue}
   dates.push(data.fetchedAt)
   let count=0
   for(const job of data.jobs){
    if(!job.externalUrl||seen.has(job.externalUrl))continue
    seen.set(job.externalUrl,{...job,id:job.externalUrl,status:'PUBLISHED',company:{name:label}})
    count++
   }
   counts.push(label+' '+count)
  }
  return {jobs:[...seen.values()],counts,failed,fetchedAt:dates.sort()[0],pending:keys.length-results.size}
 }
 await Promise.all(keys.map(async key=>{
  try{results.set(key,await request('jobs/board/'+key))}
  catch{results.set(key,null)}
  if(results.size<keys.length&&onProgress)onProgress(snapshot())
 }))
 return snapshot()
}
