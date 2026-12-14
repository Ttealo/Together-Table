import {ruleBooks,sheetForms,houseOptions,retiredForms,retiredFields} from './packs.js'
import {startingPacks} from './starting.js'

const ruleAssert=(ok,message)=>{if(!ok)throw Error(message)}
const detached=value=>JSON.parse(JSON.stringify(value))

// A table stores only ids: {ruleId, formId, options}. Rules, forms and
// starting data are read from this release, so data fixes reach every table.
// Saves before 0.7.0 kept a full copy; only their ids are read back.
export function normalizeBuild(stored){
  if(!stored)return {ruleId:'simple@1',formId:'simple.pc@1',options:[]}
  const build=typeof stored.ruleId==='string'?{ruleId:stored.ruleId,formId:stored.formId,options:[...(stored.options||[])]}:
    {ruleId:stored.rule?.id,formId:stored.form?.id,options:(stored.patches||[]).map(o=>o.id)}
  if(build.ruleId==='dw.kr@1'&&retiredForms[build.formId])build.formId='dw.playbook@2'
  return build
}

// What a retired form held that the current one has no field for.
export function retiredNotes(stored,sheet){
  const formId=typeof stored?.ruleId==='string'?stored.formId:stored?.form?.id
  if(!retiredForms[formId]||!sheet)return null
  const notes=Object.entries(retiredFields).filter(([k])=>typeof sheet[k]==='string'&&sheet[k].trim())
    .map(([k,label])=>[label,sheet[k].trim()])
  return notes.length?notes:null
}

export function buildSheet(ruleId='simple@1',options=[]){
  const book=ruleBooks.find(r=>r.id===ruleId)
  ruleAssert(book,'이 룰 판본을 찾을 수 없어요.')
  const form=sheetForms.find(f=>f.family===book.family)
  ruleAssert(Array.isArray(options)&&new Set(options).size===options.length&&
    options.every(id=>houseOptions.some(o=>o.id===id&&o.base===book.id)),'이 룰에서 지원하지 않는 변형이에요.')
  return {ruleId:book.id,formId:form.id,options:houseOptions.filter(o=>options.includes(o.id)).map(o=>o.id)}
}

// The host executes only local methods. New score systems can supply
// their own validation/progress without teaching the editor game names.
function numericScores(rule,labels){
  const {keys,distribution,pool,total,modifiers}=rule.scores
  const options=(distribution||pool).map(String)
  const names=keys.map(k=>labels[k]).join('·')
  const condition=distribution?distribution.join(' · ')+'을 한 번씩 배정하세요.':
    names+'은 각각 '+pool[0]+'~'+pool.at(-1)+', 합계 '+total+'점이에요.'
  const sum=s=>keys.reduce((n,k)=>n+Number(s[k]||0),0)
  function remaining(s){
    const left=options.slice()
    for(const k of keys){
      const i=left.indexOf(s[k])
      if(i>=0)left.splice(i,1)
    }
    return left
  }
  function issue(s){
    if(keys.some(k=>!s[k]))return condition
    return (distribution?remaining(s).length>0:sum(s)!==total)?condition:''
  }
  function progress(s){
    if(!distribution)return '각 '+pool[0]+'~'+pool.at(-1)+' · 합계 '+sum(s)+' / '+total
    const left=remaining(s)
    return left.length?'남은 값  '+left.join(' · ')+'   /   한 번씩 배정':'능력치 배정 완료'
  }
  const modifier=v=>v?modifiers?.find(([cap])=>Number(v)<=cap)?.[1]:undefined
  return {keys,options,condition,progress,issue,modifiers,modifier}
}
const sheetMethods={
  'scores@1':numericScores,
  'free@1':()=>({keys:[],condition:'',progress:()=>'',issue:()=>'',modifier:()=>undefined})
}

export function sheetKit(stored){
  const build=normalizeBuild(stored)
  const book=ruleBooks.find(r=>r.id===build.ruleId)
  const form=sheetForms.find(f=>f.id===build.formId)
  ruleAssert(book&&form,'이 룰이나 시트 양식은 더 이상 지원하지 않아요.')
  const rule=detached(book),patches=houseOptions.filter(o=>build.options.includes(o.id)&&o.base===rule.id)
  ruleAssert(patches.length===build.options.length,'이 판본에서 지원하지 않는 변형이에요.')
  for(const o of patches)o.apply(rule)
  const start=form.startId?startingPacks[form.startId].create(startingPacks[form.startId].data):null
  const fields=form.fields,labels=Object.fromEntries(fields.map(f=>[f.key,f.label]))
  const shared=fields.filter(f=>!f.audience)
    const editable=Object.fromEntries(shared.filter(f=>!f.readOnly).map(f=>[f.key,f.label]))
  const {choices,required,unique}=rule
  ruleAssert(Object.hasOwn(sheetMethods,rule.method) && rule.family===form.family,'이 판본을 지원하는 계산기와 양식이 필요해요.')
  const scores=sheetMethods[rule.method](rule,labels)
  const keys=['name',...scores.keys,...required,...unique,...(choices?[choices.key,...choices.depends]:[])]
  const publicKeys=new Set(shared.map(f=>f.key))
  ruleAssert(keys.every(k=>publicKeys.has(k))&&Object.keys(labels).length===fields.length,'양식에 필요한 공개 칸이 없거나 중복돼요.')
  const row=s=>choices?.rows.find(r=>r[choices.key]===s?.[choices.key])
  const values=(key,s)=>{
    if(scores.keys.includes(key))return scores.options
    if(choices?.key===key)return choices.rows.map(r=>r[key])
    if(choices?.depends.includes(key))return row(s)?.[key]||[]
    return null
  }
  function withPicks(sheet,raw){
    if(start){
      const picks=start.readSelection(sheet,raw?.picks)
      if(Object.keys(picks).length)sheet.picks=picks
    }
    return sheet
  }
  function read(raw){
    return withPicks(Object.fromEntries(fields.map(({key,label})=>{
      const source=raw?.[key]??''
      const v=typeof source==='number'&&Number.isInteger(source)&&scores.keys.includes(key)?String(source):source
      ruleAssert(typeof v==='string'&&v.length<=600,label+' 항목은 600자 이내로 작성해 주세요.')
      return [key,v.trim()]
    })),raw)
  }
  const visible=s=>s?withPicks(Object.fromEntries(shared.map(({key})=>[key,s[key]??''])),s):null
  const {modifier,condition}=scores
  const requirements=required.map(k=>labels[k]).join(', ')+' 필수'
  const changes=patches.map(x=>x.label)
  const summary=[condition,requirements,...unique.map(k=>labels[k]+' 중복 불가'),...changes].filter(Boolean).join(' / ')
  function issue(s,others=[]){
    const missing=required.filter(k=>!s[k])
    if(missing.length)return missing.map(k=>labels[k]).join(', ')+' 항목을 채워 주세요.'
    for(const {key,label} of fields){
      const options=values(key,s)
      if(options&&s[key]&&!options.includes(s[key]))return label+' 선택을 확인해 주세요.'
    }
    for(const key of unique)if(s[key]&&others.some(o=>o?.[key]===s[key]))
      return labels[key]+' 중복 · '+s[key]+'은 다른 PC가 이미 골랐어요.'
    return scores.issue(s)||start?.view(s).issue||''
  }
  function validate(s,others){
    const problem=issue(s,others)
    ruleAssert(!problem,problem)
  }
  // Calculations are projections, never accepted as authored values.
  function derived(s){
    const playbook=row(s)
    const stats=(rule.derived||[]).map(({label,base,add,bonus=0,modifier:mod})=>{
      const initial=playbook?.[base],delta=add?(mod?modifier(s[add]):Number(s[add])):0
      const ready=initial!=null&&(!add||(s[add]&&values(add,s).includes(s[add])&&delta!=null))
      const baseLabel=labels[choices.key]+' 기본값'
      const formula=add?[initial??baseLabel,labels[add]+(mod?' 수정치':''),...(bonus?[bonus]:[])].join(' + '):baseLabel
      return {label,formula,value:!ready?'–':add?initial+delta+bonus:initial}
    })
    if(start?.extraStats&&playbook){
      const base=Object.fromEntries(stats.map((stat,i)=>[rule.derived[i].base,stat.value]))
      stats.push(...start.extraStats(s,base))
    }
    return stats
  }
  function guidance(task,taken={}){
    const info={rule:rule.name,form:form.name,conditions:summary}
    const closed=choices?(taken[choices.key]||[]):[]
    if(choices)info.options=choices.rows.filter(r=>task!=='friend'||!closed.includes(r[choices.key]))
      .map(({hint,...row})=>row)
    if(rule.derived?.length){
      info.computed=rule.derived
      info.formula='base는 선택한 행의 기본값, add는 더할 원점, modifier가 true이면 원점 대신 수정치, bonus는 마지막에 더한다. modifiers의 각 쌍은 원점 상한과 수정치다.'
      info.modifiers=scores.modifiers
    }
    info.fields=Object.fromEntries((task==='review'?fields:shared).map(f=>[f.key,f.label]))
    if(task==='reflect'||task==='friend'){
      info.scores=scores.keys
      info.unique=unique
    }
    if(task==='friend'){
      info.output={...Object.fromEntries(shared.map(f=>[f.key,''])),reason:'선택 이유'}
      info.required=required
      if(start){
        info.output.picks={}
        info.start=start.guidance(closed)
      }
    }
    if(start&&task==='review')info.review=start.review
    return JSON.stringify(info)
  }
  return {build,rule,form,fields,labels,shared,editable,start,read,visible,row,values,modifier,scores,issue,validate,derived,
    changes,summary,condition,requirements,guidance}
}
