export const boards={notion:'Notion',ema:'Ema',bolna:'Bolna AI'}
export async function loadBoards(source,request){
 const keys=source==='all'?Object.keys(boards):[source]
 const results=await Promise.allSettled(keys.map(key=>request('jobs/board/'+key)))
 const seen=new Map(),failed=[],counts=[],dates=[]
 results.forEach((result,index)=>{
  const label=boards[keys[index]]
  if(result.status==='rejected'||!Array.isArray(result.value?.jobs)){failed.push(label);return}
  const {jobs,fetchedAt}=result.value
  dates.push(fetchedAt)
  let count=0
  for(const job of jobs){
   if(!job.externalUrl||seen.has(job.externalUrl))continue
   seen.set(job.externalUrl,{...job,id:job.externalUrl,status:'PUBLISHED',company:{name:label}})
   count++
  }
  counts.push(label+' '+count)
 })
 return {jobs:[...seen.values()],counts,failed,fetchedAt:dates.sort()[0]}
}
