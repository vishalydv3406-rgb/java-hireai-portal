import { useState } from 'react'
import { Sparkles } from 'lucide-react'

async function model(){
 const {pipeline,env}=await import('@huggingface/transformers')
 env.allowLocalModels=false
 return pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',{dtype:'q8', device:'wasm'})
}
let encoder:ReturnType<typeof model>
function chunks(text:string){
 return text.trim().split(/\s+/).slice(0,1440).reduce((parts:string[],word,i)=>{
  const n=Math.floor(i/120)
  parts[n]=parts[n]?parts[n]+' '+word:word
  return parts
 },[])
}

export default function Semantic({role,resume}:{role:string,resume:string}){
 const [pending,wait]=useState(false)
 const [score,setScore]=useState<number>()
 const [error,fail]=useState(false)
 async function compare(){
  wait(true);fail(false)
  try {
   encoder??=model()
   const embed=await encoder
   const targets=chunks(role)
   const texts=[...targets,...chunks(resume)]
   const vectors:number[][]=[]
   for(const text of texts){
    const output=await embed(text,{pooling:'mean',normalize:true})
    vectors.push(Array.from(output.data as Float32Array))
   }
   const candidates=vectors.slice(targets.length)
   const scores=vectors.slice(0,targets.length).map(t=>Math.max(...candidates.map(v=>
    t.reduce((sum,x,i)=>sum+x*v[i],0))))
   setScore(scores.reduce((a,b)=>a+b,0)/scores.length)
  } catch {
   encoder=undefined
   fail(true)
  } finally {wait(false)}
 }
 return <div className="item">
 {score===undefined?<><button className="soft" disabled={pending} onClick={compare}><Sparkles/>{pending?'Loading MiniLM and comparing…':'Compare meaning with AI'}</button>
 <small>Optional model download from Hugging Face. This extra comparison runs in your browser.</small>
 {error&&<p role="alert">Could not run MiniLM. Check your connection or retry in a WebAssembly browser.</p>}</>:
 <><b>Semantic similarity · {score.toFixed(2)}</b>
 <p>MiniLM compares each part of the job description with the closest résumé passage, up to 1,440 words per document. A cosine similarity closer to 1 means more similar language.</p></>}
 </div>
}
