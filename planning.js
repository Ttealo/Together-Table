import {houseOptions} from './packs.js'
import {buildSheet} from './rules.js'
import {roomBatch,roomOptions} from './rooms.js'

export const planLabels={
  premise:'캠페인 줄거리',
  tone:'분위기',
  opening:'시작 상황',
  agreements:'합의한 하우스 룰 메모'
}

function planCheck(ok,message){
  if(!ok)throw Error(message)
}
const planEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const patchIds=c=>c.build?.patches.map(item=>item.id)??[]
const publicPlan=c=>Object.fromEntries(Object.keys(planLabels).map(k=>[k,c.plan?.[k]??'']))

// Replacing a blank form is reversible. A filled sheet needs an explicit
// migration strategy before a different rule set can interpret its values.
export function blankForBuild(c){
  return c.status==='작성 중'&&c.version===1&&!c.friend&&!c.approved&&!c.history?.length&&!c.preparation&&
    !Object.values(c.draft).some(Boolean)&&!c.suggestion&&!c.locks?.length&&
    !Object.values(c.rooms||{}).some(room=>room.proposal||room.plan?.proposal)
}

export function changeBlankBuild(c,p){
  planCheck(blankForBuild(c),'시트가 비어 있고 고정한 칸이나 미처리 제안이 없을 때만 룰과 양식을 바꿀 수 있어요.')
  planCheck(typeof p.ruleId==='string'&&typeof p.formId==='string','기준 룰과 시트 양식을 선택해 주세요.')
  const next=buildSheet(p.ruleId,p.formId,p.changes)
  if(planEqual(c.build,next))return false
  c.build=next
  c.draft=Object.fromEntries(next.form.fields.map(f=>[f.key,'']))
  return true
}

// A withdrawal after submission still has a history. Never rebuild an
// archived edition using today's catalogue unless the whole snapshot agrees.
export function canChangeRules(c){
  if(!c.build||c.status!=='작성 중'||c.version>1||c.history?.length||c.approved||c.friend||c.preparation)return false
  try{
    const {rule,form}=c.build
    return houseOptions.some(o=>o.base===rule.id) &&
      planEqual(c.build,buildSheet(rule.id,form.id,patchIds(c)))
  }catch{return false}
}

function planValue(value,label,limit=1200,empty=false){
  planCheck(typeof value==='string' && value.length<=limit && (empty||value.trim()),
    label+' 항목은 '+(empty?'': '한 글자 이상, ')+limit+'자 이내로 작성해 주세요.')
  return value.trim()
}

function checkPlanKeys(obj,allowed,partial=false){
  planCheck(obj&&typeof obj==='object'&&!Array.isArray(obj)&&
    Object.keys(obj).every(k=>allowed.includes(k))&&
    (partial||allowed.every(k=>Object.hasOwn(obj,k))),'캠페인 제안 형식이나 항목을 확인해 주세요.')
}

// Text agreements are public notes only. Only known ids can alter rules.
function savePlan(c,fields,ids=patchIds(c)){
  checkPlanKeys(fields,Object.keys(planLabels),true)
  const current=publicPlan(c)
  const next={...current}
  for(const [k,v] of Object.entries(fields))next[k]=planValue(v,planLabels[k],1200,true)
  planCheck(Array.isArray(ids)&&ids.every(id=>typeof id==='string')&&new Set(ids).size===ids.length,
    '변형 규칙 목록을 확인해 주세요.')
  const active=patchIds(c)
  const changed=active.length!==ids.length||ids.some(id=>!active.includes(id))
  if(changed){
    planCheck(canChangeRules(c),'현재 룰 판본이 다르거나 시트가 이미 제출·확정되어 변형을 바꿀 수 없어요.')
    c.build=buildSheet(c.build.rule.id,c.build.form.id,ids)
  }
  if(!changed&&planEqual(next,current))return false
  c.plan=next
  return true
}

function parsePlan(data,options){
  checkPlanKeys(data,['changes','summary'])
  const seen=new Set()
  planCheck(Array.isArray(data.changes)&&data.changes.length<=Object.keys(planLabels).length+options.length,
    '허용된 캠페인 항목만 제안해 주세요.')
  const changes=data.changes.map(item=>{
    checkPlanKeys(item,['field','value','reason'])
    const {field}=item
    planCheck(typeof field==='string'&&!seen.has(field),'중복된 캠페인 제안이에요.')
    seen.add(field)
    let value=item.value
    if(Object.hasOwn(planLabels,field))value=planValue(value,planLabels[field])
    else planCheck(options.some(o=>o.id===field)&&typeof value==='boolean','변형 규칙의 이름과 적용 여부를 확인해 주세요.')
    return {field,value,reason:planValue(item.reason,'이유',600)}
  })
  return {changes,summary:planValue(data.summary,'요약',1000)}
}

function planBasis(c){
  return {base:publicPlan(c),patches:patchIds(c),ruleId:c.build?.rule.id,formId:c.build?.form.id,
    settingsVersion:c.settingsVersion||0,planVersion:c.planVersion||0}
}

function applyPlan(c,p,state){
  const candidate=state.proposal
  planCheck(candidate,'먼저 이 방의 캠페인 대화를 정리해 주세요.')
  planCheck(candidate.from===state.cursor&&Object.entries(planBasis(c)).every(([k,v])=>planEqual(candidate[k],v)),
    '캠페인이나 변형 규칙, 지침이 바뀌었어요. 제안을 버리고 다시 정리해 주세요.')
  const fields=p.fields
  planCheck(Array.isArray(fields)&&new Set(fields).size===fields.length&&
    fields.every(k=>candidate.changes.some(item=>item.field===k)),'제안에 있는 항목만 선택해 주세요.')
  const values={},ids=new Set(patchIds(c))
  for(const {field,value} of candidate.changes){
    if(!fields.includes(field))continue
    if(Object.hasOwn(planLabels,field))values[field]=value
    else{
      planCheck(canChangeRules(c)&&typeof value==='boolean'&&houseOptions.some(o=>o.base===c.build.rule.id&&o.id===field),
        '지금은 이 변형 규칙을 바꿀 수 없어요.')
      if(value)ids.add(field)
      else ids.delete(field)
    }
  }
  const changed=savePlan(c,values,[...ids])
  state.taken=[...fields]
  state.deferred=candidate.changes.map(x=>x.field).filter(k=>!fields.includes(k))
  state.summary=candidate.summary
  state.cursor=candidate.to
  delete state.proposal
  return changed
}

// The outer transaction increments the document version only on true.
// Plan and sheet proposals consume independent ranges of the same transcript.
export async function planningAction(c,p,model,kit){
  if(p.type==='editPlan')return savePlan(c,p.plan,p.changes)
  const room=roomOptions(c).find(option=>option.id===p.room)
  planCheck(room,'참여할 수 있는 방을 골라 주세요.')
  const r=c.rooms?.[room.id]
  const state=r?.plan??{cursor:0,summary:''}
  if(p.type==='planDiscard'){
    planCheck(state.proposal,'버릴 제안이 없어요.')
    delete state.proposal
    return false
  }
  if(p.type==='planApply')return applyPlan(c,p,state)
  planCheck(p.type==='planReflect','지원하지 않는 캠페인 작업이에요.')
  planCheck(!state.proposal,'이 방의 캠페인 제안을 먼저 반영하거나 버려 주세요.')
  const from=state.cursor,to=Math.min(r?.messages.length??0,from+roomBatch)
  planCheck(from<to,'아직 정리하지 않은 대화가 없어요.')
  const basis=planBasis(c)
  const options=canChangeRules(c)?houseOptions.filter(o=>o.base===kit.rule.id)
    .map(({id,label})=>({id,label,enabled:basis.patches.includes(id)})):[]
  const participants={me:c.me.name}
  for(const speaker of room.speakers){
    participants[speaker]=speaker==='gm'?c.gm.name:speaker==='friend'?c.player.name:'AI 도우미'
  }
  const latest={room:room.id,participants,summary:state.summary,taken:state.taken||[],deferred:state.deferred||[],
    messages:r.messages.slice(from,to).map(({role,text})=>({role,text})),
    plan:basis.base,editable:planLabels,houseOptions:options}
  const answer=await model('plan',null,latest,data=>parsePlan(data,options))
  state.proposal={...answer,...basis,from,to}
  r.plan=state
  return false
}
