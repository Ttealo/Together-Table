// Scenario manuscripts and session drafts. Never infer play from an appointment
// or a submitted character. Reading an old table does not write a session.
export const partKinds={intro:'공개 소개',flow:'흐름',person:'인물',place:'장소',clue:'단서',question:'열린 질문'}
export const sessionFields={opening:'첫 장면',firstQuestion:'첫 질문',materials:'챙겨 갈 재료'}
export const storyTarget=t=>/^(scenario|session)\./.test(t)
const storyCheck=(ok,message='시나리오의 대상과 회차를 다시 확인해 주세요.')=>{if(!ok)throw Error(message)}
const numbered=(prefix,n)=>prefix+String(n).padStart(2,'0')
// Who takes part is decided when play starts (stage 2), not while drafting.
const newSession=(c,id,number)=>({id,number,status:'draft',opening:'',firstQuestion:'',locks:[],links:[],rev:1})
// A draft links material by ID only and always reads its latest text. 0.9.0
// stored {id,rev}; the text a session used is frozen when play starts.
export const linkIds=s=>(s.links||[]).map(l=>typeof l==='string'?l:l.id)
const draftsOf=c=>c.sessions?.length?c.sessions:[newSession(c,'s01',1)]
export const sessionsOf=draftsOf
const partsOf=c=>c.scenario?.parts||[]
const privatePart=(c,focus)=>partsOf(c).find(p=>p.audience==='gm'&&p.scope===focus)
// For the GM's own inputs only (play start, recap). Never in a view.
export const privateText=(c,focus)=>privatePart(c,focus)?.text||''
export const focusLabel=(c,focus)=>focus==='adventure'?'모험 전체':
  (draftsOf(c).find(s=>s.id===focus)?.number??'?')+'회차'

// This is also the only representation used for public proposals and prompts.
// A new property on a stored session (later: events, snapshots) is private by default.
export function storyView(c){
  const parts=partsOf(c).filter(p=>p.audience==='public'&&Object.hasOwn(partKinds,p.kind))
    .map(({id,kind,rev,text,locked})=>({id,kind,rev,text,locked:!!locked,audience:'public'}))
  const sessions=draftsOf(c).map(s=>({
    id:s.id,number:s.number,status:s.status,rev:s.rev,opening:s.opening,firstQuestion:s.firstQuestion,
    // Only the opening and first question can be fixed; 0.9.0 also locked the
    // material list, which now stays editable.
    locks:s.locks.filter(k=>k!=='materials'&&Object.hasOwn(sessionFields,k)),
    links:linkIds(s).filter(id=>parts.some(p=>p.id===id)),
    gmReady:!!privatePart(c,s.id),
    ...(s.checks?{checks:s.checks}:{})
  }))
  return {scenario:{parts,gmReady:!!privatePart(c,'adventure'),...(c.scenario?.checks?{checks:c.scenario.checks}:{})},sessions}
}

function editableSession(c,focus){
  const s=draftsOf(c).find(s=>s.id===focus)
  storyCheck(s?.status==='draft','준비 중인 회차만 고칠 수 있어요.')
  return s
}

export function addSession(c){
  const sessions=draftsOf(c)
  const seq=Math.max(c.scenario?.sessionSeq||1,sessions.length)+1
  const id=numbered('s',seq)
  storyCheck(!sessions.some(s=>s.id===id))
  c.scenario={parts:[],...c.scenario,sessionSeq:seq}
  c.sessions=[...sessions,newSession(c,id,Math.max(...sessions.map(s=>s.number))+1)]
  return id
}

// Deleting keeps IDs stable and renumbers the remaining drafts for display.
// The first session stays, so there is always one to prepare.
export function deleteSession(c,focus){
  const sessions=draftsOf(c)
  const s=editableSession({sessions},focus)
  storyCheck(sessions.indexOf(s)>0,'첫 회차는 지울 수 없어요. 내용을 고쳐 주세요.')
  c.sessions=sessions.filter(x=>x!==s)
  c.sessions.forEach((x,i)=>{x.number=i+1})
  if(c.scenario)c.scenario.parts=partsOf(c).filter(p=>!(p.audience==='gm'&&p.scope===focus))
}
export function deletePart(c,id){
  const part=partsOf(c).find(p=>p.id===id&&p.audience==='public')
  storyCheck(part,'지울 재료를 찾지 못했어요.')
  storyCheck(!part.locked,'고정된 재료는 먼저 고정을 풀고 저장해 주세요.')
  c.scenario.parts=partsOf(c).filter(p=>p!==part)
  for(const s of c.sessions||[])if(s.status==='draft')s.links=linkIds(s).filter(x=>x!==id)
}

// The table owner has to explicitly open one note. Never write it to plan,
// a version, an activity description, or a conversation summary.
export function gmNote(c,focus){
  if(focus!=='adventure')editableSession(c,focus)
  const note=privatePart(c,focus)
  return {focus,text:note?.text||'',rev:note?.rev||0}
}
export function writeGmNote(c,focus,rev,text){
  const current=gmNote(c,focus)
  storyCheck(current.rev===rev,'GM 원고가 바뀌었어요. 내용을 다시 확인해 주세요.')
  storyCheck(typeof text==='string'&&text.trim()&&text.length<=3000,'GM 원고를 1~3000자로 작성해 주세요.')
  const note=privatePart(c,focus)
  if(note){note.text=text.trim();note.rev++}
  else{
    c.scenario??={parts:[]}
    c.scenario.parts.push({id:'gm-'+focus,scope:focus,kind:'note',audience:'gm',text:text.trim(),rev:1})
  }
}

// Only exact keys listed here may be edited. The model never supplies an ID
// for a new part. A temporary new.<kind> reference lasts for one proposal.
export function storyFields(c,focus){
  const {scenario,sessions}=storyView(c),{parts}=scenario
  const fields={}
  const s=focus==='adventure'?null:editableSession({sessions},focus)
  const counts={}
  for(const part of parts){
    const n=counts[part.kind]=(counts[part.kind]||0)+1
    fields['scenario.'+part.id]={label:partKinds[part.kind]+' '+n,kind:part.kind,id:part.id,
      value:part.text,locked:part.locked,rev:part.rev,check:checkFor(scenario.checks,'scenario.'+part.id)}
  }
  for(const [kind,name] of Object.entries(partKinds)){
    fields['scenario.new.'+kind]={label:'새 '+name,kind,value:'',locked:false}
  }
  if(s)for(const [key,name] of Object.entries(sessionFields)){
    fields['session.'+s.id+'.'+key]={label:s.number+'회차 · '+name,key,
      value:key==='materials'?[...s.links]:s[key],locked:s.locks.includes(key),check:checkFor(s.checks,'session.'+s.id+'.'+key)}
  }
  return fields
}

const checkFor=(list,target)=>list?.find(k=>k.target===target)?.why

export function storyScope(c,focus){
  const fields=storyFields(c,focus)
  const story={},editable={}
  for(const [target,f] of Object.entries(fields)){
    // recheck: a closed session found this may no longer fit what happened.
    if(f.id||f.key)story[target]={label:f.label,value:f.value,locked:f.locked,...(f.check?{recheck:f.check}:{})}
    if(!f.locked)editable[target]=f.label
  }
  return {title:focusLabel(c,focus),story,editable}
}

export function storyContext(c,focus,target,value){
  const fields=storyFields(c,focus)
  const f=fields[target]
  storyCheck(f&&!f.locked,'고정됐거나 편집할 수 없는 시나리오 항목이에요.')
  if(!f.key)return {rev:f.rev||0}
  // The first question follows from the opening scene; other session fields
  // only need their own value unchanged (checked by the proposal's base).
  const s=editableSession(c,focus)
  return f.key==='firstQuestion'?{opening:s.opening||c.plan?.opening||''}:{}
}

export function storyValue(target,value,manual=false){
  if(target.endsWith('.materials')){
    storyCheck(Array.isArray(value)&&value.length<=40&&new Set(value).size===value.length&&
      value.every(id=>typeof id==='string'&&/^(p\d+|new\.[a-z]+)$/.test(id)),'준비할 재료를 다시 골라 주세요.')
    return [...value]
  }
  storyCheck(typeof value==='string'&&value.length<=1200&&
    (value.trim()||(manual&&target.startsWith('session.'))),'공개 원고는 한 항목에 1~1200자로 작성해 주세요.')
  return value.trim()
}

export function storyDescription(fields,target,value){
  if(!target.endsWith('.materials'))return value||'빈칸'
  if(!Array.isArray(value))return '연결할 수 없음'
  return value.map(id=>{
    const f=fields['scenario.'+id]
    return f?.id?partKinds[f.kind]+' · '+f.value:f?.label||'없는 재료'
  }).join('\n')||'선택 없음'
}

// Pure public projection used by both preview and direct saves. The returned
// patch contains public fields only. Commit merges into the original records.
export function assembleStory(c,focus,changes,manual=false){
  const fields=storyFields(c,focus)
  const updates=new Map()
  for(const x of changes){
    const f=fields[x.target]
    storyCheck(Object.hasOwn(fields,x.target)&&!updates.has(x.target))
    const value=storyValue(x.target,x.value,manual)
    const locked=manual?x.locked:f.locked
    storyCheck(typeof locked==='boolean')
    storyCheck(!f.locked||(manual&&!locked&&JSON.stringify(value)===JSON.stringify(f.value)),
      '고정된 원고는 먼저 고정을 풀고 저장해 주세요.')
    updates.set(x.target,{...f,value,locked})
  }
  const links=[...updates.values()].find(x=>x.key==='materials')
  for(const id of links?.value||[]){
    const target='scenario.'+id
    storyCheck(fields[target]?.id||updates.has(target),'함께 추가할 새 재료도 체크해 주세요.')
  }
  return updates
}

export function saveStory(c,focus,updates){
  c.scenario??={parts:[]}
  const {parts}=c.scenario
  const added=new Map()
  for(const [target,x] of updates){
    if(x.key)continue
    if(x.id){
      const part=parts.find(p=>p.id===x.id&&p.audience==='public')
      storyCheck(part)
      if(part.text!==x.value)part.rev++
      part.text=x.value
      part.locked=x.locked
    }else{
      c.scenario.partSeq=(c.scenario.partSeq||0)+1
      const id=numbered('p',c.scenario.partSeq)
      storyCheck(!parts.some(p=>p.id===id))
      parts.push({id,rev:1,kind:x.kind,text:x.value,locked:x.locked,audience:'public'})
      added.set(target.slice('scenario.'.length),id)
    }
  }
  if(focus==='adventure')return added
  c.sessions=draftsOf(c)
  const s=editableSession(c,focus)
  for(const x of updates.values())if(x.key){
    if(x.key==='materials')s.links=x.value.map(ref=>{
      const id=added.get(ref)||ref
      storyCheck(parts.some(p=>p.id===id&&p.audience==='public'))
      return id
    })
    else s[x.key]=x.value
    s.locks=s.locks.filter(k=>k!==x.key)
    if(x.locked)s.locks.push(x.key)
  }
  if([...updates.values()].some(x=>x.key))s.rev++
  return added
}

export function editStory(c,p){
  storyCheck(Array.isArray(p.changes)&&p.changes.length&&p.changes.length<=40)
  const fields=storyFields(c,p.focus)
  for(const x of p.changes){
    const f=fields[x?.target]
    storyCheck(f&&JSON.stringify(x.base)===JSON.stringify(f.value)&&x.wasLocked===f.locked,
      '편집을 시작한 뒤 원고가 바뀌었어요. 저장된 원고를 다시 확인해 주세요.')
  }
  saveStory(c,p.focus,assembleStory(c,p.focus,p.changes,true))
}
// Whether a focus can still be prepared: the adventure or a draft session.
// Where the scenario opens: the first session still being prepared.
export const firstFocus=c=>draftsOf(c).find(s=>s.status==='draft')?.id||'adventure'
export const openFocus=(c,focus)=>focus==='adventure'||draftsOf(c).some(s=>s.id===focus&&s.status==='draft')
