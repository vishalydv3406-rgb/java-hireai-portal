import model from './passage-model.mjs'

// Inference matches CountVectorizer(binary=True) and multinomial logistic regression.
export function classify(line){
 const logits=[...model.bias]
 for(const token of new Set(line.toLowerCase().match(/[a-z]{3,}/g)||[])){
  if(!Object.hasOwn(model.weights,token))continue
  const w=model.weights[token]
  for(let i=0;i<w.length;i++)logits[i]+=w[i]
 }
 const best=Math.max(...logits)
 return {topic:model.labels[logits.indexOf(best)],confidence:1/logits.reduce((n,x)=>n+Math.exp(x-best),0)}
}

const cache=new WeakMap()
const topics=['requirements','responsibilities','benefits','description']
function chunks(j){
 if(cache.has(j))return cache.get(j)
 const parts=[]
 for(const key of topics){
  if(!j[key])continue
  const lines=j[key].split(/\n+|(?<=[.!?])\s+/).map(s=>s.trim()).filter(Boolean)
  lines.forEach((s,i)=>{
   const text=s.length<40&&lines[i+1]?s+' '+lines[i+1]:s
   if(text.length<5)return
   const predicted=classify(text)
   const topic=key!=='description'?key:predicted.confidence>=.64?predicted.topic:'description'
   parts.push({text,topic,key,confidence:key!=='description'?1:predicted.confidence})
  })
 }
 cache.set(j,parts)
 return parts
}

export function excerpt(job,topic,terms,tokenize){
 let best=null,score=-1
 for(const part of chunks(job)){
  if(topic!=='description'&&part.topic!==topic)continue
  part.tokens??=new Set(tokenize(part.text))
  const hits=terms.filter(t=>part.tokens.has(t)).length
  const relevance=hits*3+(part.topic===topic?part.confidence:0)+(part.text.length>=35?0.2:0)
  if(relevance>score){best=part;score=relevance}
 }
 if(!best)return ''
 return best.key+' · '+best.text.slice(0,255)+(best.text.length>255?'…':'')
}
