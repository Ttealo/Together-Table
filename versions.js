import {ruleBooks} from './packs.js'
import {planLabels,targetLabel,describeValue} from './rooms.js'

// Version history for the things the AI reads as settled material: my
// sheet, the campaign, the response guides and the friend's PC. Each
// successful request records the live value when it differs from every kept
// version. The version equal to the live value is the one in use; choosing
// another version makes it live, and editing from there starts a new one.
// Chat rooms keep their own messages and are not versioned.
export const versionKinds={sheet:{limit:20,label:'내 시트'},plan:{limit:20,label:'캠페인'},
  guides:{limit:10,label:'응답 지침'},friend:{limit:5,label:'친구 PC'}}
export const guideLabels={common:'공통 지침',talk:'준비방 대화 지침',reflect:'대화 반영 지침',
  friend:'친구 PC 작성 지침',gmPrep:'GM 진행 지침',review:'GM 검수 지침'}

const sameVersion=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const emptyVersion=v=>v===null||v===undefined||(typeof v==='string'?!v.trim():Array.isArray(v)?!v.length:
  typeof v==='object'?Object.values(v).every(emptyVersion):false)

export function liveValue(c,kind){
  const value=kind==='sheet'?c.draft:kind==='plan'?c.plan:
    kind==='guides'?{guides:c.guides||{},preset:c.preset||null}:c.friend?{pc:c.friend,reason:c.reason||''}:null
  return emptyVersion(value)?null:value
}

// Sheets and PCs only make sense under the rule they were written for.
// One with no recorded rule (early 0.8 work copies) is kept, never applied.
const ruled=kind=>kind==='sheet'||kind==='friend'
export function versionFits(c,kind,item){
  return !ruled(kind)||!!item.build&&item.build.ruleId===c.build.ruleId&&item.build.formId===c.build.formId
}

// `legacy` marks what a table made with a retired form held when first
// opened: restored as it was, without the checks of the current form.
export function trackVersions(c,source,at=Date.now(),legacy=false){
  c.versions??={}
  for(const [kind,{limit}] of Object.entries(versionKinds)){
    const value=liveValue(c,kind)
    const v=c.versions[kind]??={list:[],active:null,seq:0}
    if(value===null){v.active=null;continue}
    const hit=v.list.find(x=>versionFits(c,kind,x)&&sameVersion(x.value,value))
    if(hit){v.active=hit.id;continue}
    v.seq++
    v.list.push({id:v.seq,at,source,value:JSON.parse(JSON.stringify(value)),
      ...(ruled(kind)?{build:{ruleId:c.build.ruleId,formId:c.build.formId}}:{}),...(legacy&&ruled(kind)?{legacy:true}:{})})
    v.active=v.seq
    // Drop the oldest kept versions, never the one in use.
    while(v.list.length>limit)v.list.splice(v.list.findIndex(x=>x.id!==v.active),1)
  }
}

export function findVersion(c,kind,id){
  return c.versions?.[kind]?.list.find(x=>x.id===id)
}

const versionText=v=>{
  const text=typeof v==='string'?v:JSON.stringify(v)
  return !text?'빈칸':text.length>60?text.slice(0,60)+'…':text
}

// What would change if `next` became live, as "label · before → after".
export function ruleName(item){
  if(!item.build)return ''
  return ruleBooks.find(r=>r.id===item.build.ruleId)?.name||item.build.ruleId
}
export function versionDiff(kind,kit,now,next){
  const lines=[]
  const add=(label,a,b,show=versionText)=>{if(!sameVersion(a??'',b??''))lines.push(label+' · '+show(a)+' → '+show(b))}
  if(kind==='plan')for(const [k,label] of Object.entries(planLabels))add(label,now?.[k],next?.[k])
  if(kind==='guides'){
    for(const [k,label] of Object.entries(guideLabels))add(label,now?.guides?.[k],next?.guides?.[k])
    // The screen gets block names and a digest of the stored copy, never text.
    const blocks=p=>p?p.name+' · '+p.blocks.map(b=>b.name||b.id).join(', '):'사용 안 함'
    const ids=p=>p?[p.id,...p.blocks.map(b=>b.id)]:null
    if(!sameVersion(ids(now?.preset),ids(next?.preset))){
      // Blocks can share a display name: the change is still reported.
      if(blocks(now?.preset)===blocks(next?.preset))lines.push('프리셋 블록 · 이름은 같지만 고른 블록이나 순서가 달라요')
      else add('프리셋 블록',blocks(now?.preset),blocks(next?.preset),x=>x)
    }
    else if(now?.preset&&now.preset.digest!==next.preset.digest)lines.push('프리셋 블록 본문 · 같은 블록이지만 저장해 둔 복사본이 달라요')
  }
  if(kind==='sheet'||kind==='friend'){
    const a=(kind==='friend'?now?.pc:now)||{},b=(kind==='friend'?next?.pc:next)||{}
    for(const k of Object.keys(kit.labels))add(kit.labels[k],a[k],b[k])
    const groups=new Set([...Object.keys(a.picks||{}),...Object.keys(b.picks||{})])
    for(const g of groups){
      const t='pick.'+g
      if(!sameVersion(a.picks?.[g]??[],b.picks?.[g]??[]))
        lines.push(targetLabel(kit,t)+' · '+describeValue(kit,a,t,a.picks?.[g]??[])+' → '+describeValue(kit,b,t,b.picks?.[g]??[]))
    }
    if(kind==='friend')add('선택 이유',now?.reason,next?.reason)
  }
  return lines
}
