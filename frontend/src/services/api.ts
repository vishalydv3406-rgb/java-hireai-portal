export const session=()=>JSON.parse(sessionStorage.getItem('hire')||'null')
export function login(data:any){
 if(data) sessionStorage.setItem('hire', JSON.stringify({...data,expires:Date.now()+data.expiresIn*1000}))
 else sessionStorage.removeItem('hire')
}
let refreshing: Promise<void>|undefined
export async function api(path:string,method='GET',data?:any,binary=false):Promise<any>{
 const publicList=method==='GET'&&path.startsWith('jobs?')
 let auth=publicList?null:session()
 if(auth && auth.expires<Date.now()+15000 && !path.startsWith('auth/')){
   refreshing ??= api('auth/refresh','POST',{refreshToken:auth.refreshToken}).then(login)
     .catch(error=>{login(null);location.reload();throw error}).finally(()=>{refreshing=undefined})
   await refreshing
   auth=session()
 }
 const form=data instanceof FormData
 const res=await fetch((location.hostname==='java-hireai-portal.vercel.app'?'https://hireai-portal-emc0.onrender.com':'')+'/api/v1/'+path,{method,headers:{
  ...(auth?{Authorization:'Bearer '+auth.accessToken}:{}),
  ...(form||!data?{}:{'Content-Type':'application/json'})
 },body:form?data:JSON.stringify(data)})
 if(binary && res.ok) return res.blob()
 const raw=await res.text()
 let value
 try{value=raw?JSON.parse(raw):null}catch{throw Error('Server unavailable. Please retry in a moment.')}
 if(!res.ok) throw Error(value?.fieldErrors?Object.values(value.fieldErrors).flat().join(' · '):value?.message||'Request failed. Please try again.')
 return value
}
export async function all(path:string){
 const list=[]
 for(let page=0;;page++){
   const result=await api(path+'?size=100&page='+page)
   list.push(...result.content)
   if(page+1>=result.totalPages||result.last||!result.content.length)return list
 }
}
