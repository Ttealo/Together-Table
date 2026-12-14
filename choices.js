// A pack supplies groups in dependency order. Only the editor may prune
// invalidated selections or suggest examples. Submitted picks are never fixed up.
export const pickCount=g=>g.min===g.max?g.max+'개':g.min+'~'+g.max+'개'
export const own=(obj,key)=>Object.hasOwn(obj,key)?obj[key]:undefined
export function activeGroup(g,s,section){
  const p=s.picks||{},when=g.when
  if(when&&(when.race?when.race!==s.race:!p[when.key]?.includes(when.id)))return []
  const dep=g.countBy,count=dep&&own(dep.counts,p[dep.key]?.[0])
  if(dep&&count==null)return []
  const options=g.excludeKey?g.options.filter(o=>!p[g.excludeKey]?.includes(o.id)):g.options||[]
  const values=p[g.key]||[]
  const labels=g.text?values:options.filter(o=>values.includes(o.id)).map(o=>o.label)
  const min=count??g.min,max=count??g.max
  const invalid=values.length>max||new Set(values).size!==values.length||values.length!==labels.length
  const issue=values.length<min||invalid
    ?g.label+' · '+(g.text?'직접 적어 주세요.':pickCount({min,max})+'를 골라 주세요. 지금 '+values.length+'개예요.'):''
  return [{...g,options,min,max,section,values,labels,issue,invalid}]
}

export function readPicks(raw){
  if(raw===undefined)return {}
  const invalid=()=>{throw Error('직업 선택값의 형식과 길이를 확인해 주세요.')}
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>40)invalid()
  const result={}
  for(const [key,values] of Object.entries(raw)){
    if(!/^[a-z][a-zA-Z0-9]{0,48}$/.test(key)||!Array.isArray(values)||values.length>16||
      values.some(v=>typeof v!=='string'||!v.trim()||v.length>600))invalid()
    if(values.length)result[key]=values.map(v=>v.trim())
  }
  return result
}


export function resolvePicks(s,order,groupsFor,fill=false){
  const picks={}
  for(const {key} of order){
    const g=groupsFor({...s,picks}).find(x=>x.key===key)
    if(!g)continue
    const values=[...new Set(s.picks?.[key]||[])].filter(v=>g.text||g.options.some(o=>o.id===v)).slice(0,g.max)
    if(fill&&!g.text&&!g.manual)for(const o of g.options){
      if(values.length>=g.min)break
      if(!values.includes(o.id))values.push(o.id)
    }
    if(values.length)picks[key]=values
  }
  return picks
}

export function checkDraftPicks(groups,picks){
  for(const key of Object.keys(picks)){
    const g=groups.find(g=>g.key===key)
    if(!g||g.invalid)throw Error(g?.issue||'현재 시트와 맞지 않는 선택이 있어요. 직업과 선택지를 확인해 주세요.')
  }
}
