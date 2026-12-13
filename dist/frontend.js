// packs.js
// A new edition gets a new id. Tables keep a detached copy of the selected
// rules, form and local changes, including the calculation method version.
// Dungeon World, Sage LaTorra & Adam Koebel. Korean edition translated by
// 김성일 (도서출판 초여명), CC BY 3.0. See README for sources and adaptations.
const classes = [
  // 직업, 기본 HP, 기본 하중, 기본 피해, 종족, 가치관, 제작 중 확인할 항목
  ['도적',6,9,'d8','하플링 인간','혼돈 중립 악','주로 쓰는 수법과 준비물'],
  ['드루이드',6,6,'d6','엘프 인간 하플링','혼돈 선 중립','결연한 땅과 그곳의 동물'],
  ['마법사',4,7,'d4','엘프 인간','선 중립 악','주문서와 준비한 주문을 구분해 기록'],
  ['사냥꾼',8,11,'d8','엘프 인간','혼돈 선 중립','동물 친구와 훈련, 약점'],
  ['사제',8,10,'d6','드워프 인간','선 질서 악','섬기는 신, 교리와 준비한 주문'],
  ['성기사',10,12,'d10','인간','질서 선','사명과 맹세'],
  ['음유시인',6,9,'d6','엘프 인간','선 중립 혼돈','악기와 전문 분야'],
  ['전사',10,12,'d10','드워프 엘프 하플링 인간','선 중립 악','자신을 상징하는 장비의 특징']
].map(([job,hp,load,damage,race,alignment,hint])=>({job,hp,load,damage,race:race.split(' '),alignment:alignment.split(' '),hint}))

export const ruleBooks=[
  {
    id:'dw.kr@1',name:'던전월드',family:'dw',method:'scores@1',
    description:'1레벨 인물 제작 · 직업 8종과 여섯 능력치',
    credit:'Dungeon World · Sage LaTorra, Adam Koebel / 한국어 공개판 번역 김성일(도서출판 초여명) · CC BY 3.0 · 제작 규칙 일부 재구성',
    required:['name','job','intro','race'],unique:['job'],
    choices:{key:'job',rows:classes,depends:['race','alignment']},
    scores:{keys:['str','dex','con','int','wis','cha'],distribution:[16,15,13,12,9,8],
      modifiers:[[3,-3],[5,-2],[8,-1],[12,0],[15,1],[17,2],[18,3]]},
    derived:[
      {label:'최대 HP',base:'hp',add:'con',bonus:0},
      {label:'하중',base:'load',add:'str',modifier:true},
      {label:'기본 피해',base:'damage'}
    ]
  },
  {
    id:'simple@1',name:'간편 룰',family:'simple',method:'scores@1',
    description:'관찰·교섭·행동에 점수를 나누는 자유 설정',
    required:['name','job','intro'],unique:[],
    scores:{keys:['observe','talk','act'],pool:[1,2,3,4,5],total:9}
  }
]

// Form fields describe presentation, privacy and editing capabilities.
// Requirement/validation, choices and derived values belong to the rules.
const textField=(key,label,options={})=>({key,label,...options})
const identity=[textField('name','PC 이름'),textField('job','직업')]
const background=[
  textField('intro','공개 소개',{long:true,assist:true}),
  textField('motive','동기',{assist:true}),
  textField('relation','관계',{assist:true})
]
const secretField=textField('secret','GM에게만 전할 비밀',{long:true,audience:'gm'})
const abilityFields=entries=>Object.entries(entries).map(([key,label],index)=>textField(key,label,index?{}:{group:'능력치'}))
const dwFields=[
  ...identity,textField('race','종족'),textField('alignment','공개할 가치관'),
  ...abilityFields({str:'근력',dex:'민첩성',con:'체력',int:'지능',wis:'지혜',cha:'매력'}),
  {...background[0],group:'인물과 인연'},background[1],{...background[2],label:'인연'},
  textField('focus','직업별 선택과 시작 액션',{long:true,assist:true,usesHint:true}),
  textField('gear','장비 메모',{long:true}),secretField
]
export const sheetForms=[
  {id:'dw.pc@1',family:'dw',name:'기본 시트',fields:dwFields},
  {id:'dw.story@1',family:'dw',name:'이야기 시트 · 고향과 말버릇 추가',
    fields:[...dwFields.slice(0,-1),textField('hometown','고향',{assist:true}),textField('habit','말버릇',{assist:true}),secretField]},
  {id:'simple.pc@1',family:'simple',name:'간편 시트',fields:[
    ...identity,...background,secretField,...abilityFields({observe:'관찰',talk:'교섭',act:'행동'})
  ]}
]

// Only these authored patches are selectable. The client passes ids,
// never arbitrary paths, scripts, formulas or entire rule definitions.
export const houseOptions=[
  {id:'dw.shared-job@1',base:'dw.kr@1',label:'같은 직업 허용',path:['unique'],expect:['job'],value:[]},
  {id:'dw.extra-hp@1',base:'dw.kr@1',label:'최대 HP에 2 추가',path:['derived',0,'bonus'],expect:0,value:2}
]

// rules.js
const ruleAssert=(ok,message)=>{if(!ok)throw Error(message)}
const detached=value=>JSON.parse(JSON.stringify(value))

// Only missing references from pre-0.4 saves get the legacy combination.
// A missing edition or calculator on an explicit build must never silently
// change the rules on a submitted sheet.
export function buildSheet(ruleId='simple@1',formId,changes=[]){
  const book=ruleBooks.find(r=>r.id===ruleId)
  ruleAssert(book,'이 룰 판본을 찾을 수 없어요.')
  const form=sheetForms.find(f=>f.family===book.family && (formId===undefined||formId===f.id))
  ruleAssert(form,'이 룰과 함께 쓸 수 있는 시트 양식을 골라 주세요.')
  ruleAssert(Array.isArray(changes)&&changes.length<=houseOptions.length&&new Set(changes).size===changes.length,
    '변형 규칙 목록을 확인해 주세요.')
  const rule=detached(book),patches=[]
  for(const id of changes){
    const option=houseOptions.find(x=>x.id===id&&x.base===rule.id)
    ruleAssert(option,'이 판본에서 지원하지 않는 변형이에요.')
    const key=option.path.at(-1)
    const parent=option.path.slice(0,-1).reduce((node,k)=>node?.[k],rule)
    ruleAssert(parent&&Object.hasOwn(parent,key)&&JSON.stringify(parent[key])===JSON.stringify(option.expect),
      '변형의 기준이 맞지 않거나 다른 변형과 충돌해요.')
    parent[key]=detached(option.value)
    patches.push(detached(option))
  }
  return {rule,form:detached(form),patches}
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

export function sheetKit(build){
  const {rule,form,patches}=build
  const fields=form.fields,labels=Object.fromEntries(fields.map(f=>[f.key,f.label]))
  const shared=fields.filter(f=>!f.audience)
  const writable=Object.fromEntries(shared.filter(f=>f.assist).map(f=>[f.key,f.label]))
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
  function read(raw){
    return Object.fromEntries(fields.map(({key,label})=>{
      const source=raw?.[key]??''
      const v=typeof source==='number'&&Number.isInteger(source)&&scores.keys.includes(key)?String(source):source
      ruleAssert(typeof v==='string'&&v.length<=600,label+' 항목은 600자 이내로 작성해 주세요.')
      return [key,v.trim()]
    }))
  }
  const visible=s=>s?Object.fromEntries(shared.map(({key})=>[key,s[key]??''])):null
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
    return scores.issue(s)
  }
  function validate(s,others){
    const problem=issue(s,others)
    ruleAssert(!problem,problem)
  }
  // Calculations are projections, never accepted as authored values.
  function derived(s){
    const playbook=row(s)
    return (rule.derived||[]).map(({label,base,add,bonus=0,modifier:mod})=>{
      const initial=playbook?.[base],delta=add?(mod?modifier(s[add]):Number(s[add])):0
      const ready=initial!=null&&(!add||(s[add]&&values(add,s).includes(s[add])&&delta!=null))
      const baseLabel=labels[choices.key]+' 기본값'
      const formula=add?[initial??baseLabel,labels[add]+(mod?' 수정치':''),...(bonus?[bonus]:[])].join(' + '):baseLabel
      return {label,formula,value:!ready?'–':add?initial+delta+bonus:initial}
    })
  }
  function guidance(task){
    const info={rule:rule.name,form:form.name,conditions:summary}
    if(choices)info.options=choices.rows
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
    }
    return JSON.stringify(info)
  }
  return {rule,form,fields,labels,shared,writable,editable,read,visible,row,values,modifier,scores,issue,validate,derived,
    changes,summary,condition,requirements,guidance}
}

// rooms.js
// Each room owns its transcript, accepted summary and in-flight proposal.
// A conversation by itself never changes a PC or the session record.
export const roomBatch = 20
function roomCheck(ok,message){
  if(!ok)throw Error(message)
}

export function roomOptions(c){
  const rooms=[{id:'gm',label:'GM · '+c.gm.name,speakers:['gm']}]
  if(c.player){
    rooms.unshift({id:'group',label:'전체방',speakers:['gm','friend']})
    rooms.push({id:'friend',label:'친구 · '+c.player.name,speakers:['friend']})
  }
  rooms.push({id:'helper',label:'AI 도우미',speakers:['helper']})
  return rooms
}

function roomText(value,label,limit=1000){
  roomCheck(typeof value==='string' && value.trim() && value.length<=limit,
    label+' 내용을 1~'+limit+'자로 작성해 주세요.')
  return value.trim()
}

function roomShape(data,keys){
  roomCheck(data && typeof data==='object' && !Array.isArray(data) &&
    Object.keys(data).every(k=>keys.includes(k)) && keys.every(k=>Object.hasOwn(data,k)),
    '응답 형식이 맞지 않아요.')
}

function roomProposal(data,editable,kit,base,other){
  roomShape(data,['changes','summary'])
  const seen=new Set()
  roomCheck(Array.isArray(data.changes) && data.changes.length<=Object.keys(editable).length,
    '선택할 수 있는 항목만 제안해 주세요.')
  const changes=data.changes.map(item=>{
    roomShape(item,['field','value','reason'])
    const {field}=item
    roomCheck(typeof field==='string' && Object.hasOwn(editable,field) && !seen.has(field),
      '고정된 항목, 허용되지 않은 항목 또는 중복된 제안이 있어요.')
    seen.add(field)
    const value=kit.scores.keys.includes(field)&&Number.isInteger(item.value)?String(item.value):item.value
    return {field,value:roomText(value,'제안',600),reason:roomText(item.reason,'이유',600)}
  })
  const projected={...base,...Object.fromEntries(changes.map(v=>[v.field,v.value]))}
  for(const {field,value} of changes){
    const options=kit.values(field,projected)
    roomCheck(!options||options.includes(value),'허용되지 않은 선택지예요.')
    roomCheck(!kit.rule.unique.includes(field)||other?.[field]!==value,'이미 선택한 값이에요.')
  }
  return {changes,summary:roomText(data.summary,'요약')}
}

// A room can only know values adopted there. A later edit withdraws the
// previous value permanently, even if another room later restores the text.
export function refreshRoomValues(c,tools){
  if(!c.rooms)return
  const current=tools.visible(c.draft)||{}
  for(const r of Object.values(c.rooms)){
    if(!r.note)continue
    const label=key=>tools.editable[key]||key
    const now=Object.keys(r.accepted).map(k=>{
      if(!Object.hasOwn(tools.editable,k)||!Object.hasOwn(current,k)||r.accepted[k]!==current[k]){
        r.accepted[k]=null
      }
      return label(k)+' · '+(r.accepted[k]??'이후 직접 변경됨 · 현재값 미공유')
    })
    r.summary=[
      '이 방에서 반영한 항목 · 현재 저장·제출본 우선',
      ...(now.length?now:['없음']),
      '이번 채택 · '+(r.taken.map(label).join(', ')||'없음'),
      '이번 보류 · '+(r.deferred.map(label).join(', ')||'없음'),
      '대화 요약 · 보류하거나 바꾼 내용은 미확정',
      r.note
    ].join('\n')
  }
}

async function roomApply(c,p,r,tools,locks){
  const candidate=r.proposal
  roomCheck(candidate,'먼저 이 방의 대화를 정리해 주세요.')
  const sheet=tools.read(p.sheet??c.draft)
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  const stored=tools.visible(c.draft)
  roomCheck(candidate.from===r.cursor && candidate.settingsVersion===(c.settingsVersion||0)
    && same(candidate.locks,locks) && same(candidate.base,tools.visible(sheet))
    && (same(candidate.stored,stored)||same(candidate.base,stored)),
    '시트나 잠금, 지침이 바뀌었어요. 제안을 버리고 다시 정리해 주세요.')
  const fields=p.fields
  roomCheck(Array.isArray(fields) && new Set(fields).size===fields.length &&
    fields.every(k=>Object.hasOwn(tools.editable,k) && !locks.includes(k) &&
      candidate.changes.some(item=>item.field===k)), '제안에 있는 항목만 선택해 주세요.')
  const selected=candidate.changes.filter(item=>fields.includes(item.field))
  for(const {field,value} of selected)sheet[field]=value
  if(selected.length)await tools.save(sheet)
  r.taken=selected.map(item=>item.field)
  r.deferred=candidate.changes.filter(item=>!fields.includes(item.field)).map(item=>item.field)
  r.accepted??={}
  const saved=tools.visible(c.draft)||{}
  for(const key of r.taken)r.accepted[key]=saved[key]??null
  r.note=candidate.summary
  if(selected.length){
    // Preserve the witnesses and transcript range, not a guessed sole author.
    const {from,to}=candidate
    const participants=[...new Set(r.messages.slice(from,to).map(m=>m.role))]
    const at=Date.now()
    r.lastApplied=selected.map(({field,reason})=>({field,reason,at,participants,from,to,version:c.version}))
  }
  r.cursor=candidate.to
  delete r.proposal
  refreshRoomValues(c,tools)
}

export async function roomAction(c,p,model,tools){
  const option=roomOptions(c).find(item=>item.id===p.room)
  roomCheck(option,'참여할 수 있는 방을 골라 주세요.')
  const r=c.rooms?.[option.id]??{messages:[],cursor:0,summary:''}
  const locks=[...(c.locks||[])].sort()
  if(p.type==='discardReflection'){
    roomCheck(r.proposal,'버릴 제안이 없어요.')
    delete r.proposal
    return
  }
  if(p.type==='applyReflection')return roomApply(c,p,r,tools,locks)
  roomCheck(!r.proposal,'이 방의 제안을 먼저 반영하거나 버려 주세요.')
  const actors={gm:c.gm,friend:c.player,helper:null}
  const participants={me:c.me.name}
  for(const role of option.speakers)participants[role]=actors[role]?.name||'AI 도우미'
  refreshRoomValues(c,tools)
  const lastApplied=(r.lastApplied||[]).map(entry=>({...entry,superseded:r.accepted[entry.field]==null}))
  const context={room:option.id,participants,summary:r.summary,lastApplied}
  if(p.type==='talk'){
    roomCheck(option.speakers.includes(p.speaker),'이 방에 있는 답변자를 골라 주세요.')
    const text=roomText(p.text,'대화')
    const latest={...context,speaker:p.speaker,messages:r.messages.slice(-roomBatch),text}
    if(option.id==='gm')latest.sheetStatus=c.status
    const answer=await model('talk',actors[p.speaker],latest,data=>{
      roomShape(data,['text'])
      return roomText(data.text,'답변')
    })
    r.messages.push({role:'me',text},{role:p.speaker,text:answer})
  }else{
    roomCheck(p.type==='reflect','지원하지 않는 대화 작업이에요.')
    const from=r.cursor,to=Math.min(r.messages.length,from+roomBatch)
    roomCheck(from<to,'아직 정리하지 않은 대화가 없어요.')
    const base=tools.visible(tools.read(p.sheet??c.draft))
    const editable=Object.fromEntries(Object.entries(tools.editable).filter(([k])=>!locks.includes(k)))
    const unavailable=Object.fromEntries(tools.rule.unique.map(k=>[k,c.friend?[c.friend[k]]:[]]))
    const latest={...context,speaker:'helper',sheet:base,editable,unavailable,
      messages:r.messages.slice(from,to)}
    const answer=await model('reflect',null,latest,data=>roomProposal(data,editable,tools,base,c.friend))
    r.proposal={...answer,from,to,base,stored:tools.visible(c.draft),locks,
      settingsVersion:c.settingsVersion||0}
  }
  c.rooms??={}
  c.rooms[option.id]=r
}

export function updatePreparation(c,tools){
  refreshRoomValues(c,tools)
  if(!['제출','보완 요청','승인'].includes(c.status))return
  const sheet=tools.visible(c.draft)
  const lines=[c.me.name+'의 PC · '+sheet.name+(sheet.job?' ('+sheet.job+')':''),tools.rule.name+' · '+[tools.form.name,...tools.changes].join(' / ')]
  for(const [key,label] of Object.entries(tools.editable)){
    if(['name','job'].includes(key)||tools.scores.keys.includes(key))continue
    if(sheet[key])lines.push(label+' · '+sheet[key])
  }
  if(tools.scores.keys.length)lines.push(tools.scores.keys.map(k=>tools.labels[k]+' '+sheet[k]).join(' / '))
  const computed=tools.derived(sheet)
  if(computed.length)lines.push(computed.map(x=>x.label+' '+x.value).join(' / '))
  c.preparation={session:1,version:c.version,status:c.status,summary:lines.join('\n')}
}

// sheet-ui.js
export function buildPicker(parent,{el,field}){
  const rule=field(parent,'사용할 룰',ruleBooks[0].id,ruleBooks.map(r=>[r.id,r.name]))
  rule.dataset.rule='book'
  const area=el('div')
  parent.append(area)
  let form,checks
  const selected=()=>({ruleId:rule.value,formId:form.value,changes:checks.filter(n=>n.checked).map(n=>n.value)})
  function show(){
    area.replaceChildren()
    const book=ruleBooks.find(b=>b.id===rule.value)
    area.append(el('small',book.description))
    const available=sheetForms.filter(f=>f.family===book.family)
    form=field(area,'시트 양식',available[0].id,available.map(f=>[f.id,f.name]))
    form.dataset.rule='form'
    const options=houseOptions.filter(o=>o.base===rule.value)
    if(options.length)area.append(el('small','이 모임에만 적용할 변형 · 선택'))
    const summary=el('small',null,'tt-rule-summary')
    function refresh(){
      const {ruleId,formId,changes}=selected()
      const kit=sheetKit(buildSheet(ruleId,formId,changes))
      summary.textContent=kit.summary+'\n모임을 열면 이 조합이 저장돼요.'
    }
    checks=options.map(o=>{
      const row=el('label',null,'tt-check'),box=el('input')
      box.type='checkbox';box.value=o.id;box.onchange=refresh
      row.append(box,el('span',o.label));area.append(row)
      return box
    })
    area.append(summary)
    form.onchange=refresh
    refresh()
  }
  rule.onchange=show
  show()
  return selected
}

export function sheetValues(parent,kit,s,{el}){
  for(const f of kit.fields){
    if(!s[f.key])continue
    const mod=kit.scores.keys.includes(f.key)?kit.modifier(s[f.key]):undefined
    parent.append(el('small',f.label),el('p',s[f.key]+(mod==null?'':' ('+signed(mod)+')')))
  }
  for(const stat of kit.derived(s))parent.append(el('small',stat.label),el('p',stat.value+' · '+stat.formula))
}

const signed=n=>(n>0?'+':'')+n
export function sheetEditor(s,kit,source,other,changed,{el,field}){
  const {rule,fields,values,scores}=kit
  const {choices}=rule
  const inputs={},mods={}
  const read=()=>Object.fromEntries(fields.map(({key})=>[key,inputs[key].value.trim()]))
  const section=()=>{const grid=el('div',null,'tt-fields');s.append(grid);return grid}
  const info=el('small'),progress=el('small'),results=el('div',null,'tt-results')
  let grid=section(),inStats=false,hint
  function populate(n,key,sheet){
    const options=values(key,sheet),v=sheet[key]||''
    n.replaceChildren()
    const add=(value,label)=>{const opt=el('option',label);opt.value=value;n.append(opt)}
    add('',options.length?'–':'먼저 '+kit.labels[choices.key]+' 선택')
    if(v&&!options.includes(v))add(v,v+' · 다시 선택')
    for(const value of options)add(value,value)
    n.value=v
  }
  for(const f of fields){
    const {key,label,group,long}=f
    const stat=scores.keys.includes(key)
    if(group||inStats!==stat){
      if(group)s.append(el('h4',group))
      if(stat){
        s.append(progress)
        grid=el('div',null,'stats')
        s.append(grid,results)
      }else grid=section()
    }
    inStats=stat
    const options=values(key,source)
    const n=field(grid,label+(rule.required.includes(key)?' *':''),source[key],options?[]:null,long)
    n.dataset.sheet=key
    if(options)populate(n,key,source)
    else n.maxLength=600
    if(long)n.parentElement.className='tt-long'
    if(f.usesHint)hint=n
    if(stat&&scores.modifiers){
      mods[key]=el('b',null,'tt-mod')
      n.before(mods[key])
    }
    inputs[key]=n
    n.oninput=()=>{
      if(key===choices?.key)for(const child of choices.depends)populate(inputs[child],child,read())
      const current=read()
      changed(current)
      update(current)
    }
    if(options)n.onchange=n.oninput
  }
  function update(sheet){
    if(hint)hint.placeholder=kit.row(sheet)?.hint||'먼저 '+kit.labels[choices.key]+'을 선택해 주세요.'
    for(const [key,slot] of Object.entries(mods)){
      const mod=kit.modifier(sheet[key])
      slot.textContent=mod==null?'':signed(mod)
    }
    progress.textContent=scores.progress(sheet)
    results.replaceChildren()
    for(const stat of kit.derived(sheet)){
      const box=el('div')
      box.append(el('small',stat.label),el('strong',stat.value),el('small',stat.formula))
      results.append(box)
    }
    const issue=kit.issue(sheet,[other])
    info.textContent=issue||'제출 조건을 충족했어요.'
    info.className=issue?'tt-warning':'tt-success'
  }
  s.append(info)
  update(source)
  return read
}

// room-ui.js
// The editor is mounted alongside the room. Only an explicit reflection
// sends its current public fields to the neutral editor.
export function roomDesk(c,kit,state,cols,main,side,read,ui){
  const {el,button,field,send,render}=ui
  const rooms=roomOptions(c)
  const room=rooms.find(x=>x.id===state.room)||rooms[0]
  const id=state.room=room.id
  const r=c.rooms?.[id]||{messages:[],cursor:0}
  const pending=r.messages.length-r.cursor
  const pick=r.proposal
  const names={me:c.me.name,gm:c.gm.name,friend:c.player?.name,helper:'AI 도우미'}
  const local=state.forms[id]??={speaker:room.speakers[0],text:''}
  const rail=el('div',null,'tt-rail'),tabs=el('div',null,'tt-mobile-tabs')
  cols.classList.add('tt-desk')
  cols.prepend(rail)
  function pane(doc){
    state.document=doc
    cols.classList.toggle('tt-document',!!doc)
    for(const [i,b] of [...tabs.children].entries())b.classList.toggle('on',!!i===!!doc)
  }
  rail.append(el('strong','준비 대화'))
  const choices=el('div',null,'tt-rooms')
  for(const item of rooms){
    const row=c.rooms?.[item.id]
    const b=button(choices,item.label,()=>{
      state.room=item.id;state.document=false;render()
    },item.id===id)
    if(row?.proposal)b.dataset.hint='검토'
    else if(row?.messages.length>row?.cursor)b.dataset.hint=String(row.messages.length-row.cursor)
  }
  button(tabs,'대화',()=>pane(false))
  button(tabs,'내 시트 · '+(pick?'제안 검토':c.status),()=>pane(true))
  pane(state.document)
  const meta=el('div',null,'tt-meta')
  meta.append(el('small','연결된 자료'),el('strong','내 시트 · v'+c.version),el('p',kit.rule.name+'\n'+kit.form.name))
  if(kit.changes.length)meta.append(el('small','모임 변형'),el('p',kit.changes.join('\n')))
  if(c.rules)meta.append(el('small','제작 조건'),el('p',c.rules))
  if(c.preparation)meta.append(el('small','1회차 준비 기억'),el('p','시트 v'+c.preparation.version+' · '+c.preparation.status))
  rail.append(choices,tabs,meta)
  const chat=el('section',null,'tt-chat'),head=el('div',null,'tt-room-head')
  head.append(el('h3',room.label),el('small',[names.me,...room.speakers.map(role=>names[role])].join(' · ')))
  const feed=el('div',null,'tt-feed')
  feed.setAttribute('role','log')
  feed.setAttribute('aria-label',room.label+' 대화')
  if(r.summary){
    const memory=el('details',null,'tt-memory')
    memory.append(el('summary','이 방의 작성 기억 · '+r.cursor+'개 반영'),el('p',r.summary))
    for(const item of r.lastApplied||[])memory.append(el('small','v'+item.version+' · '+kit.labels[item.field]),el('p',item.reason))
    feed.append(memory)
  }
  if(!r.messages.length){
    const empty=el('div',null,'tt-empty')
    empty.append(el('strong',id==='helper'?'어떤 인물을 만들고 싶나요?':'첫 모험을 함께 준비해요'),
      el('p',id==='helper'?'배경이나 인연, 룰 변형을 의논해 보세요.\n도우미는 캐릭터를 연기하지 않아요.':
        '“나루에서 겨울을 같이 보냈다면 어때?”\n인연이나 서로의 역할부터 이야기해 보세요.'),
      el('small','대화는 이 방에만 남아요. 시트를 바꾸려면 대화를 반영하고 제안을 골라 주세요.'))
    feed.append(empty)
  }
  for(const [i,m] of r.messages.entries()){
    if(r.cursor&&i===r.cursor)feed.append(el('small','여기부터 미반영 대화','tt-divider'))
    const line=el('div',null,'tt-message'+(m.role==='me'?' tt-mine':''))
    line.append(el('small',names[m.role]),el('p',m.text))
    feed.append(line)
  }
  const compose=el('div',null,'tt-compose')
  if(pick){
    compose.append(el('small','제안을 반영하거나 버린 뒤 대화를 이어 갈 수 있어요.'))
    button(compose,'제안 검토하기',()=>{pane(true);side.scrollTop=0},true)
  }else{
    const row=el('div',null,'tt-recipient')
    if(room.speakers.length>1){
      const select=field(row,'답할 사람',local.speaker,room.speakers.map(role=>[role,names[role]+(role==='gm'?' · GM':'')]))
      select.onchange=()=>{local.speaker=select.value}
    }else row.append(el('small',names[local.speaker]+'와 대화'))
    row.append(el('small','최근 '+roomBatch+'개와 이 방의 요약 참고 · 최대 2회 호출'))
    const input=el('textarea',null,'tt-text')
    input.rows=2;input.maxLength=1000
    input.setAttribute('aria-label','보낼 메시지')
    input.placeholder='메시지 쓰기   ·   Shift + Enter로 줄바꿈'
    input.value=local.text
    input.oninput=()=>{local.text=input.value;submit.disabled=!input.value.trim()}
    const actions=el('div',null,'tt-chat-actions')
    const post=()=>{if(input.value.trim())send('talk',{room:id,speaker:local.speaker,text:input.value})}
    const submit=button(actions,'보내기',post,true)
    input.oninput()
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();post()}
    }
    actions.prepend(input)
    compose.append(row,actions)
  }
  const foot=el('div',null,'tt-reflect')
  foot.append(el('small','미반영 대화 '+pending+'개'+(pending>roomBatch?' · 앞에서 '+roomBatch+'개씩':'') ))
  if(!pick){
    const trigger=button(foot,'지금까지 대화 반영',()=>send('reflect',{room:id,sheet:kit.visible(read())}))
    trigger.disabled=!pending
  }
  if(!pick)compose.append(foot,el('small','반영 시 공개 칸과 이 방의 대화를 도우미가 비교해요. 최대 2회 호출.'))
  chat.append(head,feed,compose)
  main.append(chat)
  feed.scrollTop=feed.scrollHeight
  if(!pick)return

  const review=el('section',null,'tt-reflection')
  review.append(el('h3','대화 반영 · '+(pick.from+1)+'~'+pick.to+'번째'),el('p',pick.summary))
  const marked=[]
  for(const item of pick.changes){
    const box=el('input'),label=el('label',null,'tt-check')
    box.type='checkbox';box.value=item.field;box.checked=true
    label.append(box,el('strong',kit.labels[item.field]))
    const diff=el('div',null,'tt-proposal')
    diff.append(label,el('small','이전'),el('p',pick.base[item.field]||'빈칸'),el('small','제안'),el('p',item.value),el('small',item.reason))
    review.append(diff)
    marked.push(box)
  }
  review.append(el('small','선택한 제안과 현재 입력을 초안에 저장해요. 선택하지 않은 칸은 그대로 두고 이 구간을 요약해요.'))
  const apply=button(review,'선택 반영 후 초안 저장',()=>send('applyReflection',{
    room:id,sheet:read(),fields:marked.filter(n=>n.checked).map(n=>n.value)
  }),true)
  const rename=()=>{apply.textContent=marked.some(n=>n.checked)?'선택 반영 후 초안 저장':'요약만 반영'}
  for(const box of marked)box.onchange=rename
  rename()
  button(review,'제안 버리기',()=>send('discardReflection',{room:id}))
  if(pick.to<r.messages.length)review.append(el('small','다음에 정리할 대화 '+(r.messages.length-pick.to)+'개'))
  side.prepend(review)
}

// frontend.js
const css=`
.tt-table{font:15px/1.55 system-ui,sans-serif;color:#f1efe7;background:#12251f;padding:16px;border-radius:14px;overflow-wrap:anywhere;min-height:320px;color-scheme:dark;cursor:default;user-select:text}
.tt-table *{box-sizing:border-box}
.tt-table header,.tt-table nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:8px 0}
.tt-table header{justify-content:space-between;letter-spacing:.1em;color:#efce8e}
.tt-table h2{font-size:21px;letter-spacing:-.03em;color:#fff9e9;margin:12px 0 2px}
.tt-table h3{font-size:16px;color:#f4ce89;margin:0 0 8px}
.tt-table p{white-space:pre-wrap;margin:5px 0 10px}
.tt-table section{padding:14px;margin-top:12px;border:1px solid #41574e;border-radius:12px;background:#21372e}
.tt-table small,.tt-table label{display:block;font-size:13px;color:#bcd0c6}
.tt-table label{margin:10px 0 6px}
.tt-table :is(input,select,textarea){display:block;font:inherit;font-size:14px;color:#fff;width:100%;background:#13231e;border:1px solid #50685c;padding:8px;border-radius:7px;margin:4px 0}
.tt-table textarea{resize:vertical;min-height:74px}
.tt-table button{font:inherit;font-weight:600;font-size:13px;padding:8px 10px;color:#e2ebe5;background:#314b40;border:1px solid #526e61;border-radius:8px;margin:4px 3px 4px 0;cursor:pointer}
.tt-table button:hover{border-color:#f6ce83}
.tt-table button.on{background:#efd096;color:#203228;border-color:#efd096}
.tt-table .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.tt-table [role=status]{white-space:pre-wrap;color:#ffdaa8;position:sticky;top:0;background:#172822;z-index:1}
.tt-table details{margin:10px 0}
.tt-table summary{cursor:pointer;color:#e9cd97}
.tt-table [disabled]{opacity:.55}
.tt-table .tt-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px}
.tt-table .tt-long{grid-column:1/-1}
.tt-table :is(button,input,textarea,select):focus-visible{outline:2px solid #efce8e;outline-offset:2px}
.tt-table .tt-entry{font-size:14px;line-height:1.7;background:#172e26;border-left:2px solid #c5a670;padding:12px 14px;margin:8px 0 14px;border-radius:0 8px 8px 0}
.tt-table .tt-columns>div{min-width:0}
.tt-table .tt-check{display:flex;align-items:flex-start;gap:9px;padding:8px;background:#142d24;border-radius:7px;margin:5px 0}
.tt-table .tt-check input[type=checkbox]{width:16px;height:16px;flex-shrink:0;margin:2px 0;accent-color:#efd096}
.tt-table button:disabled{cursor:default;opacity:.45}
.tt-table .tt-success{color:#b1e9c4}
.tt-table .tt-proposal{border-left:3px solid #efce8e;padding-left:14px;margin:15px 0}
.tt-table .tt-proposal p{white-space:pre-wrap}
.tt-table .tt-locks{display:flex;gap:6px;flex-wrap:wrap}
.tt-table .tt-locks button{font-size:12px}
.tt-table .tt-guide small{margin-bottom:7px}
.tt-table.tt-window{container-type:inline-size;display:flex;flex-direction:column;width:100%;height:100%;min-height:0;overflow:hidden;box-sizing:border-box;padding:0;border:1px solid #63766a;box-shadow:0 24px 85px #0009,0 5px 20px #0006;background:radial-gradient(ellipse at 80% 0%,#234438,transparent 68%),#11231d}
.tt-table.tt-full{border-radius:0;border:0;box-shadow:none}
.tt-window .tt-toolbar{flex:none;display:flex;align-items:center;gap:6px;background:#0e1e19;padding:7px 16px;border-bottom:1px solid #385447;touch-action:none;user-select:none;cursor:grab}
.tt-full .tt-toolbar{cursor:default}
.tt-toolbar strong{font-size:13px;color:#ecd09c;letter-spacing:.13em;margin-right:auto}
.tt-toolbar button{margin:0;padding:6px 10px;border-color:transparent;background:transparent}
.tt-toolbar button:hover{background:#294239}
.tt-window [role=status]:not(:empty){padding:8px 20px;max-height:25%;overflow:auto}
.tt-window .tt-body{display:flex;flex-direction:column;min-height:0;flex:1;overflow:auto;overscroll-behavior:contain;padding:16px 24px 22px}
.tt-window .tt-intro{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.tt-window .tt-intro h2{margin:0;font-size:24px}
.tt-window .tt-intro nav{margin:0 0 0 auto}
.tt-window .tt-columns{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(320px,1fr);gap:18px;min-height:0;flex:1}
.tt-window .tt-columns>div{overflow:auto;overscroll-behavior:contain;padding:0 4px 12px;scrollbar-color:#547261 transparent}
.tt-window section{padding:20px 22px;background:#20392fee;border-color:#3c594e;margin:0 0 14px}
.tt-window h3{font-size:17px;letter-spacing:-.02em;padding-bottom:10px;border-bottom:1px solid #405c50}
.tt-window :is(input,select,textarea){font-size:15px;padding:10px;min-width:0}
.tt-window textarea{min-height:88px}
.tt-window button{font-size:14px}
.tt-window .tt-actions{padding:10px 0 0;border-top:1px solid #405c50;margin-top:12px}
.tt-window .tt-welcome{background:linear-gradient(130deg,#2e5143,#193328);min-height:180px;display:flex;flex-direction:column;justify-content:center}
.tt-window .tt-welcome h3{font-size:23px;border:0;padding:0}
.tt-window .tt-review{max-height:38vh;overflow:auto;scrollbar-color:#547261 transparent}
.tt-table.tt-window{container-type:size}
@container (min-width:821px) and (max-height:810px){
  .tt-window .tt-body{padding:10px 18px}
  .tt-window .tt-intro{margin-bottom:9px}
  .tt-window .tt-intro h2{font-size:20px}
  .tt-window section{padding:14px 18px;margin-bottom:10px}
  .tt-window h3{padding-bottom:6px;margin-bottom:6px}
  .tt-window label{margin:5px 0}
  .tt-window :is(input,select,textarea){padding:7px;margin:3px 0}
  .tt-window textarea{min-height:64px}
  .tt-window .tt-actions{padding-top:6px;margin-top:8px}
}
@container (max-width:820px){
  .tt-window .tt-body{display:block;padding:12px}
  .tt-window .tt-columns{display:flex;flex-direction:column;gap:0}
  .tt-window .tt-columns>div{overflow:visible;padding:0}
  .tt-window .tt-intro{gap:6px}
  .tt-window .tt-intro nav{width:100%;gap:2px}
  .tt-window section{padding:14px}
  .tt-window .tt-toolbar{padding:6px 9px;gap:2px}
  .tt-window .tt-toolbar strong{font-size:11px;letter-spacing:.05em}
  .tt-window button{padding:8px;font-size:13px}
  .tt-window .tt-intro h2{font-size:19px}
  .tt-window :is(input,select,textarea){font-size:16px}
  .tt-window .tt-review{max-height:none}
  .tt-window .tt-welcome{min-height:0}
}
@container (max-width:480px){
  .tt-window .tt-fields{grid-template-columns:minmax(0,1fr)}
  .tt-window .tt-toolbar strong{font-size:0}
  .tt-window .tt-toolbar strong:before{content:'◇ TRPG';font-size:13px}
}
.tt-table h4{margin:14px 0 3px;color:#f2d79c;font-size:14px}
.tt-table .tt-rule-summary{white-space:pre-line;padding:8px 0}
.tt-table .tt-mod{float:right;color:#efd096}
.tt-table .tt-warning{color:#ffd7a1}
.tt-table .tt-results:not(:empty){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:8px 0}
.tt-results>div{padding:8px;border-radius:7px;background:#162c24}
.tt-results strong{font-size:19px;color:#ffdc99}
.tt-results small:last-child{font-size:11px}
.tt-table .tt-desk{grid-template-columns:minmax(150px,.39fr) minmax(0,1.14fr) minmax(326px,1fr);gap:10px}
.tt-table .tt-desk>div{padding-bottom:0}
.tt-rail>strong{display:block;padding:12px 7px;color:#ecd09c;font-size:14px}
.tt-table .tt-rooms{display:flex;flex-direction:column}
.tt-rooms button{text-align:left;max-width:100%;overflow-wrap:anywhere}
.tt-rooms button[data-hint]::after{content:attr(data-hint);float:right;border-radius:5px;padding:1px 5px;background:#0b21162b;font-size:12px}
.tt-table .tt-meta{border-top:1px solid #385447;padding:16px 7px 0;margin-top:18px;font-size:14px}
.tt-meta p{font-size:13px;color:#d2e2d8}
.tt-window .tt-mobile-tabs{display:none}
.tt-table .tt-chat{padding:0;overflow:hidden;margin:0;display:flex;flex-direction:column;min-height:0;height:100%;background:#162e26}
.tt-table .tt-room-head,.tt-table .tt-reflect,.tt-table .tt-recipient{display:flex;justify-content:space-between;gap:6px;align-items:center;flex-wrap:wrap}
.tt-table .tt-room-head{padding:13px 17px;border-bottom:1px solid #385447;background:#20392f}
.tt-table .tt-room-head h3{margin:0;padding:0;border:0}
.tt-table .tt-feed{padding:12px 17px;overflow:auto;overscroll-behavior:contain;flex:1;min-height:78px;scrollbar-color:#547261 transparent}
.tt-table .tt-memory{padding:6px 10px;border-radius:8px;background:#0e211a;font-size:13px;margin:0 0 10px}
.tt-table .tt-memory p{margin-top:9px}
.tt-table .tt-message{display:flex;flex-direction:column;align-items:flex-start;margin-bottom:9px}
.tt-table .tt-message p{max-width:90%;background:#2c493e;padding:9px 13px;border-radius:2px 14px 14px;margin:3px 0;line-height:1.6}
.tt-table .tt-mine{align-items:flex-end}
.tt-table .tt-mine p{background:#d8eacd;color:#14271e;border-radius:14px 2px 14px 14px}
.tt-table .tt-divider{text-align:center;color:#d9bd84;margin:14px 0}
.tt-table .tt-empty{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;min-height:100%;padding:12px 6px}
.tt-table .tt-empty strong{font-size:18px;color:#ffdf9c}
.tt-table .tt-compose{background:#20392f;padding:9px 15px 12px;border-top:1px solid #3c594e}
.tt-table .tt-compose small{font-size:12px}
.tt-table .tt-recipient label{display:flex;align-items:center;gap:8px;margin:0}
.tt-table .tt-recipient select{width:auto;max-width:160px;font-size:13px;margin:0;padding:5px 8px}
.tt-table .tt-chat-actions{display:flex;gap:8px;padding:5px 0}
.tt-table .tt-chat-actions textarea{margin:0;min-height:60px;max-height:20vh}
.tt-table .tt-chat-actions button{margin:0;white-space:nowrap;padding:8px 14px}
.tt-table .tt-reflect button{margin:3px 0;font-size:13px;padding:6px 9px;color:#ffdda0}
.tt-table .tt-reflection{border-color:#c9a565}
.tt-table .tt-desk>div:not(:has(.tt-reflection)) .tt-actions{position:sticky;bottom:0;background:#20392f;padding:8px 0}
.tt-table .tt-desk label{min-width:0}
.tt-table .tt-desk .tt-locks{gap:1px}
.tt-table .tt-desk .tt-fields{gap:0 10px}
@container (max-width:1000px) and (min-width:821px){
  .tt-window .tt-desk{grid-template-columns:135px minmax(0,1fr) minmax(305px,1fr);gap:5px}
  .tt-window .tt-desk section:not(.tt-chat){padding:12px}
  .tt-window .tt-compose{padding:8px}
  .tt-window .tt-recipient{gap:3px}
}
.tt-table:not(.tt-window) .tt-rooms{flex-direction:row;flex-wrap:wrap}
.tt-table:not(.tt-window) .tt-chat{max-height:85vh}
.tt-table:not(.tt-window) .tt-meta,.tt-table:not(.tt-window) .tt-rail>strong{display:none}
.tt-table:not(.tt-window) .tt-desk:not(.tt-document)>div:last-child,.tt-table:not(.tt-window) .tt-document>div:nth-child(2){display:none}
@container (max-width:820px){
  .tt-window .tt-desk{display:block}
  .tt-window .tt-rooms,.tt-window .tt-mobile-tabs{display:flex;flex-direction:row;flex-wrap:wrap}
  .tt-window .tt-mobile-tabs button{flex:1;margin-bottom:8px}
  .tt-window .tt-desk:not(.tt-document)>div:last-child,.tt-window .tt-document>div:nth-child(2),.tt-window .tt-meta,.tt-window .tt-rail>strong{display:none}
  .tt-window .tt-body:has(.tt-desk:not(.tt-document)){display:flex}
  .tt-window .tt-desk:not(.tt-document){display:flex;flex:1 0 405px}
  .tt-window .tt-desk:not(.tt-document)>div:nth-child(2){min-height:0;flex:1}
  .tt-window .tt-intro nav{gap:1px}
  .tt-window .tt-intro nav button{font-size:12px;padding:7px 5px;margin:2px 1px 2px 0}
  .tt-window .tt-desk .tt-chat{height:100%}
  .tt-window .tt-desk .tt-fields{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tt-window .tt-room-head{padding:10px}
  .tt-window .tt-feed{padding:10px}
  .tt-window .tt-compose{padding:8px 10px}
  .tt-window .tt-desk .tt-rooms button{font-size:12px;padding:7px;margin:2px 3px 2px 0}
}
`
const el=(tag,text,cls)=>{
  const n=document.createElement(tag)
  if(text!=null)n.textContent=text
  if(cls)n.className=cls
  return n
}
export function setup(ctx){
  const tab=ctx.ui.registerDrawerTab({id:'together-table',title:'투게더 테이블',shortName:'TRPG',headerTitle:'투게더 테이블',description:'TRPG 모임과 시트',keywords:['TRPG','시트','테이블'],iconSvg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2 22 8v9l-10 5-10-5V8zM2 8l10 5 10-5M12 13v9M12 2v5"/></svg>'})
  const root=el('div',null,'tt-table'),note=el('div'),body=el('div',null,'tt-body')
  note.setAttribute('role','status')
  root.append(note,body)
  const unstyle=ctx.dom?.addStyle?.(css)
  if(!unstyle)root.append(el('style',css))
  const win=document.defaultView
  const viewport=()=>{
    const scale=Number.parseFloat(win.getComputedStyle(document.documentElement).getPropertyValue('--lumiverse-ui-scale'))||1
    const w=Math.floor(win.innerWidth/scale),h=Math.floor(win.innerHeight/scale)
    return {w,h,width:Math.min(1440,Math.max(1,w-64)),height:Math.min(940,Math.max(1,h-56))}
  }
  let widget,action,offAction,maximize,returnFocus
  function syncSize(){
    const full=!!widget.isFullscreen?.()
    root.classList.toggle('tt-full',full)
    if(maximize)maximize.textContent=full?'창 모드':'전체 화면'
  }
  function toggleFull(){
    widget.setFullscreen(!widget.isFullscreen())
    if(!widget.isFullscreen()){
      const {width,height}=viewport()
      widget.setSize?.(width,height)
    }
    syncSize()
  }
  function resize(){
    const {w,h,width,height}=viewport()
    if(w<760||h<480){
      if(widget.setFullscreen&&!widget.isFullscreen?.())widget.setFullscreen(true)
    }
    if(!widget.isFullscreen?.())widget.setSize?.(width,height)
    syncSize()
  }
  function openWindow(){
    if(!widget.isVisible())returnFocus=document.activeElement
    if(chat!==current())refresh()
    widget.setVisible(true)
    syncSize()
  }
  function closeWindow(){
    widget.setVisible(false)
    returnFocus?.focus?.({preventScroll:true})
  }
  function escape(e){
    if(e.key==='Escape'&&!e.isComposing&&!e.defaultPrevented&&widget.isVisible()){
      if(e.target?.matches?.('select'))return
      if(e.target?.matches?.('input,textarea,select,[contenteditable=true]')&&!root.contains(e.target))return
      e.preventDefault()
      closeWindow()
    }
  }
  if(ctx.ui.createFloatWidget){
    const {w,h,width,height}=viewport()
    try{
      widget=ctx.ui.createFloatWidget({width,height,initialPosition:{x:Math.round((w-width)/2),y:Math.round((h-height)/2)},
        snapToEdge:false,chromeless:true,touchScrollMode:'native',tooltip:'투게더 테이블'})
      widget.setVisible(false)
    }catch{widget?.destroy?.();widget=null}
  }
  if(widget){
    widget.root.style.width='100%'
    widget.root.style.height='100%'
    root.classList.add('tt-window')
    root.setAttribute('role','dialog')
    root.setAttribute('aria-label','투게더 테이블')
    const bar=el('div',null,'tt-toolbar')
    bar.append(el('strong','◇ TOGETHER TABLE'))
    button(bar,'새로고침',()=>{if(!waiting)refresh()})
    if(widget.setFullscreen&&widget.isFullscreen){
      maximize=button(bar,'전체 화면',toggleFull)
      bar.ondblclick=e=>{if(!e.target.closest('button'))toggleFull()}
    }
    button(bar,'닫기',closeWindow)
    root.prepend(bar)
    widget.root.append(root)
    root.addEventListener('pointerdown',e=>{
      if(!bar.contains(e.target)||e.target.closest('button'))e.stopPropagation()
    })
    const launcher=el('div',null,'tt-table')
    launcher.append(el('h3','투게더 테이블'),el('p','큰 창에서 모임을 준비하고 시트를 작성하세요.'))
    button(launcher,'테이블 열기',openWindow,true)
    launcher.append(el('small','제목 표시줄을 끌어 이동하고, 두 번 누르면 전체 화면으로 전환해요.'))
    tab.root.append(launcher)
    action=ctx.ui.registerInputBarAction?.({id:'together-table',label:'투게더 테이블',iconSvg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 2 22 8v9l-10 5-10-5V8zM2 8l10 5 10-5M12 13v9M12 2v5"/></svg>'})
    offAction=action?.onClick(()=>widget.isVisible()?closeWindow():openWindow())
    document.addEventListener('keydown',escape)
    win.addEventListener('resize',resize)
    resize()
  }else tab.root.append(root)
  let chat='',list=[],cards=[],active='',page='홈',waiting='',timer,pending=''
  const drafts=new Map()
  const editing=new Map(),writing=new Map(),desks=new Map()
  const ui={el,button,field,send,render}
  const current=()=>ctx.getActiveChat?.()?.chatId||''
  const key=()=>chat+'|'+active
  function send(type,data={}){
    if(waiting)return
    if(current()!==chat)return refresh()
    if(!chat){note.textContent='먼저 본편 채팅을 열어 주세요.';return}
    const c=list.find(x=>x.id===active)
    waiting='tt-'+Date.now()+'-'+Math.random().toString(36).slice(2)
    pending=type
    note.textContent=['review','friend','suggest','talk','reflect'].includes(type)?'AI가 작성 중이에요…':'처리 중…'
    body.inert=true
    timer=setTimeout(()=>{waiting='';body.inert=false;note.textContent='응답이 늦어요. 다시 불러와 결과를 확인해 주세요.'},120000)
    ctx.sendToBackend({requestId:waiting,type,chatId:chat,id:active,rev:c?.rev,...data})
  }
  function refresh(){
    clearTimeout(timer)
    waiting=''
    chat=current();list=[];cards=[];active='';page='홈';body.inert=false
    render();send('open')
  }
  const off=ctx.onBackendMessage(msg=>{
    if(!waiting||msg.requestId!==waiting)return
    const req=waiting
    clearTimeout(timer);waiting='';body.inert=false
    if(current()!==chat)return refresh()
    if(!msg.ok){
      note.textContent=msg.error
      if(pending==='talk')body.querySelector('.tt-text')?.focus({preventScroll:true})
      return
    }
    note.textContent=''
    if(pending==='presetList'||pending==='presetBlocks'){
      const form=editing.get(key())
      if(!form)return
      if(pending==='presetList')form.presets=msg.presets
      else{
        form.blocks=msg.blocks
        form.presetId=msg.id
        const saved=list.find(x=>x.id===active)?.preset
        form.checked=new Set(saved?.id===msg.id?saved.blocks.map(x=>x.id):[])
        form.selection=undefined
      }
      render()
      return
    }
    const previous=list.find(x=>x.id===active)
    const sheetScroll=body.querySelector('.tt-desk>div:last-child')?.scrollTop
    list=msg.list
    if(msg.cards)cards=msg.cards
    if(list.some(c=>c.id===req)){active=req;page='준비방'}
    const c=list.find(x=>x.id===active)
    if(pending==='settings')editing.delete(key())
    if(pending==='accept')writing.delete(key())
    const desk=desks.get(key())
    if(desk){
      if(pending==='talk')desk.forms[desk.room].text=''
      if(pending==='reflect'||pending==='applyReflection')desk.document=true
    }
    const applied=pending==='applyReflection'&&c&&c.rooms[desk.room].taken.length>0
    const draft=drafts.get(key())
    if(c&&draft){
      if(applied||pending==='accept'||JSON.stringify(c.draft)===JSON.stringify(draft.values))drafts.delete(key())
      else if(previous?.rev===draft.rev && JSON.stringify(c.draft)===JSON.stringify(previous.draft))draft.rev=c.rev
    }
    render()
    if(pending==='talk'){
      const input=body.querySelector('.tt-text')
      const column=body.querySelector('.tt-desk>div:last-child')
      if(column)column.scrollTop=sheetScroll||0
      input?.focus({preventScroll:true})
    }
    if(pending==='applyReflection')note.textContent=applied?'선택한 칸과 초안을 저장했어요.':'이 방의 요약만 갱신했어요.'
    if(pending==='settings')note.textContent='이 판에 지침을 저장했어요.'
    if(pending==='accept')note.textContent='제안을 채택해 초안을 저장했어요.'
    if(['suggest','locks','discard'].includes(pending)){
      const target=body.querySelector('.tt-cowrite')
      if(target)target.scrollIntoView?.({block:'nearest'})
    }
  })
  function button(parent,title,click,on=false){
    const n=el('button',title,on?'on':'')
    n.type='button';n.onclick=click;parent.append(n)
    return n
  }
  function field(parent,title,value='',options=null,long=false){
    const label=el('label',title)
    const input=el(options?'select':long?'textarea':'input')
    if(options)for(const [id,name] of options){
      const opt=el('option',name);opt.value=id;input.append(opt)
    }
    input.value=value
    label.append(input);parent.append(label)
    return input
  }

  function guidePage(c,panel,side){
    const id=key()
    if(!editing.has(id))editing.set(id,{baseSettings:c.settingsVersion||0,guides:{...c.guides}})
    const form=editing.get(id)
    const s=panel('이 판의 생성 지침')
    s.classList.add('tt-guide')
    s.append(el('small','공통 지침과 선택한 프리셋은 이 모임의 모든 생성에 적용돼요. 누구에게나 보여도 되는 내용만 적으세요.'))
    const options=[
      ['common','공통 · 항상 지킬 설정','예) 인물의 선택에는 그 사람만의 사소한 버릇을 하나 담아 줘.'],
      ['talk','준비방 · 대화','방에 참여한 한 사람으로 답해요. 도우미는 역할극 없이 의논해요.'],
      ['reflect','대화 반영 · 요약과 제안','이번에 합의한 내용과 미결 질문을 구분하고, 변경 이유를 적어요.'],
      ['assist','AI 도우미 · 내 시트','역할극 없이 제안문과 근거를 적어요.'],
      ['partner','친구 · 내 시트 도와주기','친구의 취향과 거리감이 드러나는 한마디를 덧붙여요.'],
      ['friend','친구 · 자기 PC 만들기','자기 취향으로 PC를 구성하고 선택 이유를 말해요.'],
      ['review','GM · 검수와 재검수','제작 조건과 이전 설명을 대조하고 판단 근거를 남겨요.']
    ]
    for(const [k,title,hint] of options){
      const n=field(s,title,form.guides[k]||'',null,true)
      n.maxLength=k==='common'?4000:2000
      n.placeholder=hint
      n.oninput=()=>{form.guides[k]=n.value}
    }
    const b=panel('본편 프리셋 가져오기',side)
    const saved=c.preset
    b.append(el('small','이 판에 저장된 블록'),el('p',saved?saved.name+' · '+saved.blocks.map(x=>x.name).join(', '):'없음'))
    b.append(el('small','한 프리셋에서 선택한 글만 복사해요. 원본 변경은 다시 가져와야 반영돼요. 목록에는 이름과 글자 수만 표시해요.'))
    button(b,'프리셋 목록 불러오기',()=>send('presetList'))
    if(form.presets){
      if(!form.presets.length)b.append(el('p','사용할 프리셋이 없어요.'))
      else{
        const choice=field(b,'프리셋 선택',form.presetId||saved?.id||form.presets[0].id,form.presets.map(x=>[x.id,x.name]))
        if(!choice.value)choice.selectedIndex=0
        choice.onchange=()=>{form.blocks=null;form.selection=undefined;form.presetId=choice.value;render()}
        button(b,'블록 목록 보기',()=>send('presetBlocks',{presetId:choice.value}))
      }
    }
    const selected=el('small')
    function summary(){
      const ids=form.selection?.blockIds
      const chosen=form.blocks?.filter(b=>ids?.includes(b.id))||[]
      selected.textContent=ids===undefined?'기존 블록 유지':ids.length?
        '저장 시 '+chosen.length+'개 블록으로 교체 · '+chosen.reduce((a,x)=>a+x.size,0)+'자':'저장 시 이 판에서 프리셋 해제'
    }
    if(form.blocks){
      const choices=el('div')
      const update=()=>{
        form.selection={presetId:form.presetId,blockIds:form.blocks.filter(x=>form.checked.has(x.id)).map(x=>x.id)}
        summary()
      }
      b.append(el('small','마커·봉인 블록 제외. 선택한 문장은 원래의 발동 조건 없이 항상 들어가요.'))
      for(const block of form.blocks){
        const label=el('label',null,'tt-check'),box=el('input')
        box.type='checkbox';box.checked=form.checked.has(block.id)
        box.onchange=()=>{if(box.checked)form.checked.add(block.id);else form.checked.delete(block.id);update()}
        label.append(box,el('span',block.name+' · '+block.size+'자'+(block.enabled?'':' · 원본 꺼짐')))
        choices.append(label)
      }
      b.append(choices)
      if(!form.blocks.length)b.append(el('p','가져올 수 있는 글 블록이 없어요.'))
      else button(b,'체크한 블록으로 다시 가져오기',update)
    }
    if(saved)button(b,'프리셋 해제 예약',()=>{form.selection={blockIds:[]};form.blocks=null;render()})
    const save=panel('적용 범위 · 이 모임',side)
    summary()
    save.append(selected,el('small','저장하면 이후 요청부터 사용해요. 이전 지침으로 받은 미채택 제안은 다시 요청해야 해요.'))
    if(form.baseSettings!==(c.settingsVersion||0)){
      save.append(el('p','다른 창에서 지침이 바뀌었어요. 필요한 입력을 복사한 뒤 편집 취소로 최신 설정을 확인하세요.'))
    }else button(save,'지침 저장',()=>send('settings',{baseSettings:form.baseSettings,guides:form.guides,selection:form.selection}),true)
    button(save,'편집 취소',()=>{editing.delete(id);render()})
  }
  function lockButtons(parent,c,kit){
    const group=el('div',null,'tt-locks')
    const locks=c.locks||[]
    for(const [k,label] of Object.entries(kit.editable)){
      const fixed=locks.includes(k)
      const btn=button(group,(fixed?'🔒 ':'')+label,()=>send('locks',{locks:fixed?locks.filter(x=>x!==k):[...locks,k]}),fixed)
      btn.setAttribute('aria-pressed',String(fixed))
    }
    parent.append(group)
  }
  function cowrite(c,panel,side,read,kit){
    const {labels,writable}=kit
    const id=key(),fields=Object.keys(writable),locks=c.locks||[]
    if(!writing.has(id))writing.set(id,{field:c.suggestion?.field||fields[0],mode:c.suggestion?.mode||'assist',instruction:''})
    const form=writing.get(id)
    const s=panel('한 칸만 제안받기',side)
    s.classList.add('tt-cowrite')
    const pick=c.suggestion
    if(pick){
      const diff=el('div',null,'tt-proposal')
      diff.append(el('strong',pick.author+' · '+labels[pick.field]))
      if(pick.comment)diff.append(el('p','“'+pick.comment+'”','tt-entry'))
      diff.append(el('small','요청 당시'),el('p',pick.base[pick.field]||'빈칸'),
        el('small','제안'),el('p',pick.value),el('small','이렇게 쓴 이유'),el('p',pick.reason))
      if(pick.outdated)diff.append(el('small','기준이 바뀌었어요. 새로 제안받아 주세요.'))
      else if(locks.includes(pick.field))diff.append(el('small','고정한 칸이에요.'))
      else button(diff,'채택하고 초안 저장',()=>send('accept',{sheet:read()}),true)
      button(diff,'제안 버리기',()=>send('discard'))
      s.append(diff)
    }
    s.append(el('small','AI가 바꾸지 못하게 고정할 칸을 누르세요. 직접 수정은 가능해요.'))
    lockButtons(s,c,kit)
    const target=field(s,'제안받을 칸',form.field,fields.map(k=>[k,labels[k]+(locks.includes(k)?' · 고정':'')]))
    const author=field(s,'작성자',form.mode,[['assist','AI 도우미 · 글과 근거만'],...(c.player?[['partner',c.player.name+'에게 부탁 · 친구의 한마디']]:[])])
    author.onchange=()=>{form.mode=author.value}
    const ask=field(s,'이번 부탁 (선택)',form.instruction,null,true)
    ask.maxLength=1000
    ask.placeholder='예) 누구를 기다리는지는 비워 두고 노래와 연결해 줘.'
    ask.oninput=()=>{form.instruction=ask.value}
    s.append(el('small','비밀 칸을 제외한 현재 시트와 부탁을 보내요. 기본 연결 최대 2회 호출. 채택하면 현재 입력한 다른 칸도 초안에 저장돼요.'))
    const submit=button(s,pick?'새 제안으로 교체':'제안 받기',()=>{
      const sheet=kit.visible(read())
      send('suggest',{field:target.value,mode:author.value,instruction:ask.value,sheet})
    },true)
    target.onchange=()=>{form.field=target.value;submit.disabled=locks.includes(target.value)}
    target.onchange()
  }
  function render(){
    body.replaceChildren()
    if(!widget){
      const header=el('header')
      header.append(el('strong','◇ TOGETHER TABLE'))
      button(header,'새로고침',refresh)
      body.append(header)
    }
    const intro=el('div',null,'tt-intro'),cols=el('div',null,'tt-columns')
    const main=el('div'),side=el('div')
    cols.append(main,side)
    body.append(intro,cols)
    const panel=(title,parent=main)=>{
      const s=el('section');s.append(el('h3',title));parent.append(s);return s
    }
    body.scrollTop=0
    const c=list.find(x=>x.id===active)
    if(!c){
      intro.append(el('h2','내 모임'),el('small','현재 채팅에 연결된 캠페인 · '+list.length+'개'))
      if(!list.length){
        const welcome=panel('첫 모임을 열어 보세요')
        welcome.classList.add('tt-welcome')
        welcome.append(el('p','진행을 맡을 GM과 함께할 친구를 고르세요.\n모임을 열면 내 시트를 쓰고 친구가 만든 PC도 살펴볼 수 있어요.'))
      }
      for(const x of list){
        const item=panel(x.title)
        if(x.unavailable){
          item.append(el('small','이 판의 룰이나 양식을 열 수 없어요. 저장 자료는 그대로 보존했어요.'))
          continue
        }
        item.append(el('small',x.build.rule.name+' · '+x.build.form.name))
        if(x.rules)item.append(el('p',x.rules.slice(0,160)+(x.rules.length>160?'…':'')))
        item.append(el('p','GM '+x.gm.name+' · '+x.status))
        if(x.next)item.append(el('small','다음 약속 · '+x.next))
        button(item,'이어가기',()=>{active=x.id;page='준비방';render()},true)
      }
      const s=panel('새 모임',side)
      const title=field(s,'모임 이름'),rules=field(s,'장르와 제작 조건','',null,true)
      title.maxLength=80;rules.maxLength=2000
      const gm=field(s,'진행자 GM',cards[0]?.[0]||'',cards)
      const friend=field(s,'같이 할 친구','',[['','나와 GM만'],...cards])
      const selected=buildPicker(s,ui)
      button(s,'모임 열기',()=>send('create',{...selected(),title:title.value,rules:rules.value,gm:gm.value,player:friend.value}),true)
      return
    }
    const kit=sheetKit(c.build||buildSheet())
    const showSheet=(node,sheet)=>sheetValues(node,kit,sheet,ui)
    button(intro,'← 내 모임',()=>{active='';render()})
    const heading=el('div')
    heading.append(el('h2',c.title),el('small','GM '+c.gm.name+'  /  '+[c.me.name,c.player?.name].filter(Boolean).join(' · ')))
    intro.append(heading)
    const nav=el('nav')
    for(const name of ['준비방','홈','내 시트','검수',...(c.player?['친구 PC']:[]),'추억','지침']){
      button(nav,name,()=>{page=name;render()},page===name)
    }
    intro.append(nav)
    if(page==='지침')guidePage(c,panel,side)
    if(page==='홈'){
      const s=panel('준비 현황')
      s.append(el('h4',kit.rule.name+' · '+kit.form.name),el('small',kit.summary))
      if(kit.rule.credit)s.append(el('small',kit.rule.credit))
      s.append(el('p',c.rules||'자유 설정'),el('p',c.me.name+' · '+(c.draft.name||'PC 미정')+' / '+c.status))
      if(c.player)s.append(el('p',c.player.name+' · '+(c.friend?.name||'PC 미정')))
      if(c.approved&&c.status!=='승인'){
        const d=el('details');d.append(el('summary','현재 적용 중인 승인판'));showSheet(d,c.approved);s.append(d)
      }
      button(s,['제출','보완 요청'].includes(c.status)?'검수 확인':'내 시트 열기',()=>{page=['제출','보완 요청'].includes(c.status)?'검수':'내 시트';render()},true)
      if(c.player)button(s,'친구 PC 보기',()=>{page='친구 PC';render()})
      button(s,'준비방 열기',()=>{page='준비방';render()})
      const recent=panel('최근 기록')
      for(const e of c.log.slice(-3).reverse())recent.append(el('p',e.text,'tt-entry'))
      const m=panel('다음 약속',side)
      const next=field(m,'이야기 속 날짜와 시간',c.next)
      next.maxLength=120
      button(m,'약속 저장',()=>send('plan',{next:next.value}),true)
      if(c.next){
        m.append(el('p','확정된 약속 · '+c.next))
        button(m,'모였어요',()=>send('held'))
        button(m,'이번 회차 취소',()=>send('cancel'))
      }
      const b=panel('본편에서 기억하기',side)
      const mode=field(b,'같은 채팅의 참가자와 공유',c.mode,[['off','끄기'],['line','한 줄'],['detail','관련 요약']])
      mode.onchange=()=>send('mode',{mode:mode.value})
      b.append(el('small','관련 요약은 GM 단독 채팅에 최근 검수 대화도 전달해요.'))
    }
    if(page==='내 시트'||page==='준비방'){
      const desk=page==='준비방'
      const draft=drafts.get(key())
      const source=draft?.values||c.draft
      const s=panel(desk?'내 시트 · '+(source.name||'PC 미정')+' / '+c.status:'시트 v'+c.version+' · '+c.status,desk?side:main)
      s.append(el('small',kit.rule.name+' · '+kit.form.name+'  /  * 필수'))
      if(draft&&draft.rev!==c.rev)s.append(el('p','저장본이 바뀌었어요. 아래는 보관된 내 편집본입니다. 저장 전에 비교해 주세요.'))
      if(draft){
        const d=el('details');d.append(el('summary','저장 전 편집 중 · 저장본 보기'));showSheet(d,c.draft);s.append(d)
        button(d,'저장본으로 되돌리기',()=>{drafts.delete(key());render()})
      }
      if(desk){
        if(!desks.has(key()))desks.set(key(),{forms:{}})
        const state=desks.get(key())
        const locks=el('details')
        locks.append(el('summary','AI 편집 잠금 · '+(c.locks?.length||0)+'칸'))
        locks.open=!!state.locks
        locks.ontoggle=()=>{state.locks=locks.open}
        lockButtons(locks,c,kit)
        s.append(locks)
      }
      const choices=list.filter(x=>x.approved&&x.id!==c.id&&x.build.form.id===kit.form.id&&x.build.rule.id===kit.rule.id)
      if(choices.length){
        const copy=field(s,'다른 모임의 승인 시트 복사','',[['','선택하세요'],...choices.map(x=>[x.id,x.title+' · '+x.approved.name])])
        copy.onchange=()=>{
          const x=choices.find(v=>v.id===copy.value)
          if(x){drafts.set(key(),{rev:c.rev,values:kit.read(kit.visible(x.approved))});render()}
        }
      }
      const read=sheetEditor(s,kit,source,c.friend,values=>drafts.set(key(),{rev:c.rev,values}),ui)
      const actions=el('div',null,'tt-actions');s.append(actions)
      button(actions,'초안 저장',()=>send('save',{sheet:read()}))
      button(actions,'제출하기',()=>send('submit',{sheet:read()}),true)
      if(['제출','보완 요청'].includes(c.status))button(actions,'검수로 이동',()=>{page='검수';render()})
      for(const h of [...c.history].reverse()){
        const d=el('details');d.append(el('summary','v'+h.version+' · '+h.status));showSheet(d,h.sheet);s.append(d)
      }
      if(desk){
        roomDesk(c,kit,desks.get(key()),cols,main,side,read,ui)
      }else{
        const guide=panel('제작 조건',side)
        guide.append(el('p',c.rules||'자유 설정'),el('small',kit.summary))
        button(guide,'준비방에서 의논하기',()=>{page='준비방';render()},true)
        if(Object.keys(kit.writable).length)cowrite(c,panel,side,read,kit)
      }
    }
    if(page==='검수'||page==='내 시트'){
      const s=panel(c.gm.name+'와의 검수 · '+c.status,page==='검수'?main:side)
      const thread=el('div',null,'tt-review')
      const records=c.log.filter(x=>x.private)
      if(!records.length)thread.append(el('p','시트를 제출하면 GM에게 검수를 요청할 수 있어요.'))
      for(const e of records.reverse())thread.append(el('p','v'+e.version+'  '+e.text,'tt-entry'))
      s.append(thread)
      if(c.status==='보완 요청'){
        const reply=field(s,'반론 또는 설명','',null,true)
        reply.maxLength=600
        button(s,'의견 남기기',()=>send('reply',{text:reply.value}))
      }
      if(['제출','보완 요청'].includes(c.status)){
        s.append(el('small','저장된 제출판과 비밀을 GM에게 전송합니다. 기본 연결 최대 2회 호출.'))
        button(s,'GM 검수 요청',()=>send('review'),true)
      }
      if(page==='검수'){
        button(s,'시트 보기',()=>{page='내 시트';render()})
        const saved=panel('저장된 시트 v'+c.version,side)
        if(c.draft.name)showSheet(saved,c.draft)
        else saved.append(el('p','아직 이름을 정하지 않았어요.'))
      }
    }
    if(page==='친구 PC'){
      const s=panel(c.player.name+'의 캐릭터')
      const mine=panel('나의 공개 시트',side)
      if(c.approved){
        const shared=kit.visible(c.approved)
        showSheet(mine,shared)
      }else mine.append(el('p','아직 승인된 시트가 없어요.'))
      if(c.friend){s.append(el('p','“'+c.reason+'”'));showSheet(s,c.friend)}
      else{
        s.append(el('p','제작 조건과 승인된 내 시트의 공개 부분을 참고해요. 기본 연결 최대 2회 호출.'))
        button(s,'친구에게 작성 맡기기',()=>send('friend'),true)
      }
    }
    if(page==='추억'){
      const s=panel('함께 모인 날 '+c.meetings.filter(m=>m.held).length+'회')
      for(const e of [...c.log].reverse())s.append(el('small',new Date(e.at).toLocaleString('ko-KR')+(e.private?' · GM과 나':e.kind==='contribution'?' · 시트 작성':'')),el('p',e.text,'tt-entry'))
      if(c.preparation){
        const prep=c.preparation
        const memory=panel(prep.session+'회차 준비 기억',side)
        memory.append(el('small','제출한 시트 v'+prep.version+' · '+prep.status),el('p',prep.summary))
        if(prep.version!==c.version)memory.append(el('small','지금 쓰는 초안은 제출한 뒤에 반영돼요.'))
      }
      const history=panel('모임 일정',side)
      history.append(el('p',c.next?'다음 약속 · '+c.next:'다음 약속이 없어요.'))
      for(const m of [...c.meetings].reverse())history.append(el('p',m.when+(m.held?' · 참석':' · 취소'),'tt-entry'))
    }
  }
  const switchOff=ctx.events.on('CHAT_SWITCHED',refresh)
  refresh()
  return ()=>{
    clearTimeout(timer)
    document.removeEventListener('keydown',escape)
    win.removeEventListener('resize',resize)
    offAction?.();action?.destroy?.();widget?.destroy?.()
    off?.();switchOff?.();unstyle?.();tab.destroy?.()
  }
}
