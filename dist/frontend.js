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

// These are writing prompts for one form, not additional mandatory rules.
// All jobs use the same three visible fields. No hidden per-job draft is sent.
const jobPrompts={
  도적:{
    focus:'덫 전문가로서 주로 살피는 단서',
    specialization:'선택한 독 한 종류와 시작 보유량',
    starting:'일행과 상의할 첫 임무와 시도할 수법'
  },
  드루이드:{
    focus:'신령과 결연한 지형 한 곳',
    specialization:'변신해도 남는 신체의 증표',
    starting:'그 땅에 사는 동물과 첫 변신 후보'
  },
  마법사:{
    focus:'주문서에 배운 1레벨 주문 세 가지',
    specialization:'종족 특전과 간편주문',
    starting:'준비한 주문 목록 · 1레벨 시작 시 간편주문 외 레벨 합계 2 이하'
  },
  사냥꾼:{
    focus:'동물 친구의 이름과 종류',
    specialization:'동물의 사나움·교활함·장갑·본능',
    starting:'동물의 특성, 추가 훈련과 약점'
  },
  사제:{
    focus:'섬기는 신의 이름과 관장 영역',
    specialization:'핵심 교리 한 가지와 탄원의 조건',
    starting:'예배로 받은 준비 주문과 암송주문을 나눠 기록'
  },
  성기사:{
    focus:'신성한 임무를 맡는다면 그 목적과 대상',
    specialization:'임무에 필요한 축복 후보 두 가지까지',
    starting:'GM이 정할 맹세와 아직 논의 중인 조건'
  },
  음유시인:{
    focus:'시인의 학식으로 고른 전문 분야 한 가지',
    specialization:'악기와 즐겨 연주하는 곡',
    starting:'마법의 곡조로 누구에게 어떤 도움을 줄지'
  },
  전사:{
    focus:'인물의 상징인 고유병기의 이름과 외형',
    specialization:'시트에 적을 특징과 태그',
    starting:'종족 특전과 동료에게 알려 줄 내 역할'
  }
}

const jobMemo=(key,label)=>textField(key,label,{long:true,assist:true,jobPrompt:true})
const dwPlaybook={
  id:'dw.playbook@1',family:'dw',name:'던전월드 직업 시트',jobPrompts,
  fields:[
    ...identity,textField('race','종족'),textField('alignment','공개할 가치관'),
    textField('look','외모',{long:true,assist:true,placeholder:'눈빛과 머리, 옷차림, 체격 등 첫인상'}),
    ...abilityFields({str:'근력',dex:'민첩성',con:'체력',int:'지능',wis:'지혜',cha:'매력'}),
    {...jobMemo('focus','직업 핵심 선택'),group:'직업과 시작 액션'},
    jobMemo('specialization','세부 선택'),jobMemo('starting','시작 준비'),
    textField('gear','시작 장비와 소지품',{long:true,placeholder:'고른 장비, 무게와 수량을 적어 두세요.'}),
    {...background[0],group:'소개와 인연'},
    {...background[1],long:true},
    textField('alignmentNote','가치관을 드러낼 행동',{long:true,assist:true,placeholder:'동료에게 공개할 행동만 적어 주세요.'}),
    {...background[2],long:true,label:'인연',placeholder:'상대 PC와 의논한 관계를 한 줄에 하나씩 적어 주세요.'},
    {...secretField,group:'GM 전용'}
  ]
}
export const sheetForms=[
  {id:'dw.pc@1',family:'dw',name:'기본 시트',fields:dwFields},
  {id:'dw.story@1',family:'dw',name:'이야기 시트 · 고향과 말버릇 추가',
    fields:[...dwFields.slice(0,-1),textField('hometown','고향',{assist:true}),textField('habit','말버릇',{assist:true}),secretField]},
  dwPlaybook,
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
    if(form.jobPrompts)info.jobPrompts=form.jobPrompts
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
    && (candidate.planVersion||0)===(c.planVersion||0)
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
  roomCheck(!r.proposal&&!r.plan?.proposal,'이 방의 제안을 먼저 반영하거나 버려 주세요.')
  const actors={gm:c.gm,friend:c.player,helper:null}
  const participants={me:c.me.name}
  for(const role of option.speakers)participants[role]=actors[role]?.name||'AI 도우미'
  refreshRoomValues(c,tools)
  const lastApplied=(r.lastApplied||[]).map(entry=>({...entry,superseded:r.accepted[entry.field]==null}))
  const context={room:option.id,participants,summary:r.summary,lastApplied}
  if(p.type==='talk'||p.type==='regenerate'){
    const retry=p.type==='regenerate'
    const last=r.messages.at(-1)
    if(retry)roomCheck(r.messages.length>=2 && r.messages.at(-2).role==='me' &&
      Math.max(r.cursor,r.plan?.cursor||0)<=r.messages.length-2,'이미 반영한 답변은 다시 받을 수 없어요.')
    const speaker=retry?last.role:p.speaker
    roomCheck(option.speakers.includes(speaker),'이 방에 있는 답변자를 골라 주세요.')
    const text=roomText(retry?r.messages.at(-2).text:p.text,'대화')
    const history=retry?r.messages.slice(0,-2):r.messages
    const latest={...context,speaker,messages:history.slice(-roomBatch),text,planSummary:r.plan?.summary||''}
    if(retry)latest.previousAnswer=last.text
    if(option.id==='gm')latest.sheetStatus=c.status
    const answer=await model('talk',actors[speaker],latest,data=>{
      roomShape(data,['text'])
      return roomText(data.text,'답변')
    })
    if(retry)last.text=answer
    else r.messages.push({role:'me',text},{role:speaker,text:answer})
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
      settingsVersion:c.settingsVersion||0,planVersion:c.planVersion||0}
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

// planning.js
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

// response.js
// Spindle quiet calls resolve credentials inside the host. Never persist a
// connection DTO or forward its endpoint, metadata or error body to the UI.
const responseTalkTasks=['gmTalk','friendTalk','helperTalk']
const responseTasks=['talk','reflect','assist','partner','friend','review','plan',...responseTalkTasks]
const responseCheck=(ok,message)=>{if(!ok)throw Error(message)}

function responseText(value,limit,field){
  if(value==null)return ''
  responseCheck(typeof value==='string' && value.length<=limit && !/[\u0000-\u001f\u007f]/.test(value),
    field+'은 줄바꿈 없이 '+limit+'자 이내로 입력해 주세요.')
  return value.trim()
}

function responseKeys(obj,allowed){
  responseCheck(obj && typeof obj==='object' && !Array.isArray(obj) &&
    Object.keys(obj).every(k=>allowed.includes(k)), '응답 설정 항목을 확인해 주세요.')
}

function responseProfile(raw={}){
  responseKeys(raw,['connectionId','model','maxTokens','temperature'])
  const connectionId=responseText(raw.connectionId,128,'연결 ID')
  const model=responseText(raw.model,256,'모델 ID')
  const number=(v,empty)=>v==null||v===''?empty:
    typeof v==='string' && /^\d+(?:\.\d+)?$/.test(v)?Number(v):v
  const maxTokens=number(raw.maxTokens,0)
  const temperature=number(raw.temperature,null)
  responseCheck(Number.isInteger(maxTokens)&&maxTokens>=0&&maxTokens<=65536,
    '최대 출력은 1~65,536 사이의 정수로 입력하거나 상속하려면 비우세요.')
  responseCheck(temperature===null||(Number.isFinite(temperature)&&temperature>=0&&temperature<=2),
    '온도는 0~2 사이로 입력하거나 상속하려면 비우세요.')
  return {connectionId,model,maxTokens,temperature}
}

function responseSettings(raw){
  responseKeys(raw,['default','tasks'])
  const tasks=raw.tasks===undefined?{}:raw.tasks
  responseKeys(tasks,responseTasks)
  return {default:responseProfile(raw.default),
    tasks:Object.fromEntries(Object.entries(tasks).map(([key,value])=>[key,responseProfile(value)]))}
}

export function responseResolve(settings,task){
  responseCheck(responseTasks.includes(task),'지원하지 않는 응답 작업이에요.')
  const result={...settings.default}
  const path=responseTalkTasks.includes(task)?['talk',task]:[task]
  for(const name of path){
    const next=settings.tasks[name]
    if(!next)continue
    // A model ID from a different connection may have no meaning here.
    if(next.connectionId && next.connectionId!==result.connectionId){
      result.connectionId=next.connectionId
      result.model=''
    }
    if(next.model)result.model=next.model
    if(next.maxTokens)result.maxTokens=next.maxTokens
    if(next.temperature!=null)result.temperature=next.temperature
  }
  return result
}

function responseModels(rows){
  const models=[]
  for(const row of rows){
    const id=typeof row==='string'?row:row?.id
    if(typeof id!=='string'||!id.trim()||id.length>256)continue
    const label=typeof row?.label==='string'&&row.label.trim()?row.label:id
    models.push({id,label})
  }
  return models
}

export async function listResponseConnections(api,user){
  let rows
  try{rows=await api.connections.list(user)}catch{}
  responseCheck(Array.isArray(rows),'연결 목록을 읽지 못했어요. 생성 권한과 연결 설정을 확인해 주세요.')
  return rows.filter(row=>typeof row?.id==='string'&&row.id).map(row=>({
    id:row.id,name:typeof row.name==='string'&&row.name?row.name:row.id,
    model:typeof row.model==='string'?row.model:'',
    provider:typeof row.provider==='string'?row.provider:'',
    isDefault:row.is_default===true,
    ...(Array.isArray(row.models)?{models:responseModels(row.models)}:{})
  }))
}

async function responseConnection(api,user,id){
  let row
  try{
    row=typeof api.connections?.get==='function'
      ? await api.connections.get(id,user)
      : (await listResponseConnections(api,user)).find(x=>x.id===id)
  }catch{
    throw Error('선택한 연결을 확인하지 못했어요. 생성 권한과 연결 설정을 확인해 주세요.')
  }
  responseCheck(row?.id===id,'선택한 연결이 없어요. 응답 설정에서 다시 선택해 주세요.')
  return row
}

// Only run on an explicit request. The host may query the provider here.
export async function listResponseModels(api,user,connectionId){
  const id=responseText(connectionId,128,'연결 ID')
  responseCheck(id,'모델을 불러올 연결을 먼저 골라 주세요.')
  const row=await responseConnection(api,user,id)
  responseCheck(row.provider!=='model_roulette','모델 룰렛은 각 연결에 지정된 모델을 사용해요.')
  if(typeof api.connections.getModels!=='function'){
    if(Array.isArray(row.models))return responseModels(row.models)
    throw Error('이 환경에서는 모델 목록을 지원하지 않아요. 모델 ID를 직접 입력해 주세요.')
  }
  let models
  try{models=await api.connections.getModels(id,user)}catch{}
  responseCheck(Array.isArray(models),'모델 목록을 불러오지 못했어요. 연결을 확인하거나 모델 ID를 직접 입력해 주세요.')
  return responseModels(models)
}

function responseValidateModel(row,model){
  responseCheck(!model||row.provider!=='model_roulette','모델 룰렛에서는 모델 ID를 비워 주세요.')
}

export async function configureResponses(api,user,c,p){
  const next=responseSettings(p.responses)
  const profiles=[next.default,...responseTasks.map(task=>responseResolve(next,task))]
  const checked=new Map()
  for(const {connectionId,model} of profiles){
    if(!connectionId)continue
    if(!checked.has(connectionId))checked.set(connectionId,await responseConnection(api,user,connectionId))
    responseValidateModel(checked.get(connectionId),model)
  }
  const configured=profile=>!!(profile.connectionId||profile.model||profile.maxTokens||profile.temperature!=null)
  for(const key of Object.keys(next.tasks))if(!configured(next.tasks[key]))delete next.tasks[key]
  if(!configured(next.default)&&!Object.keys(next.tasks).length)delete c.responses
  else c.responses=next
}

export async function responseOptions(api,user,c,task){
  const {connectionId,model,maxTokens,temperature}=responseResolve(responseSettings(c.responses??{}),task)
  if(connectionId)responseValidateModel(await responseConnection(api,user,connectionId),model)
  return {
    ...(connectionId?{connection_id:connectionId}:{}),
    parameters:{
      ...(model?{model}:{}),
      max_tokens:maxTokens||(task==='reflect'?2600:1600),
      temperature:temperature??(task==='reflect'?0.3:0.7)
    }
  }
}

// sheet-ui.js
export const playbookCss=`
.tt-table .tt-playbook{min-width:0;color:inherit}
.tt-table .tt-playbook h4{font-size:15px;letter-spacing:.02em;color:#efce8e;display:flex;align-items:center;gap:10px;margin:20px 0 8px}
.tt-table .tt-playbook h4::after{content:"";flex:1;height:1px;background:#4a675a}
.tt-table .tt-playbook :is(.tt-fields,.stats) label{min-width:0}
.tt-table .tt-playbook .stats{gap:6px;margin:8px 0}
.tt-table .tt-playbook .stats label{margin:0;border:1px solid #416353;border-radius:9px;padding:7px 8px 4px;background:#183128}
.tt-table .tt-playbook .stats select{padding:6px;font-weight:600}
.tt-table .tt-playbook .stats label:has([aria-invalid=true]){border-color:#f8b789}
.tt-table .tt-playbook .tt-mod{font-size:14px}
.tt-table .tt-playbook .tt-results>div{min-width:0;border-top:2px solid #bf9a61}
.tt-table .tt-playbook .tt-results strong{display:block;line-height:1.4;font:600 21px/1.45 system-ui}
.tt-table .tt-playbook .tt-choice{display:block;font-size:14px;color:#f8ecd5;font-weight:600;margin:3px 0 5px}
.tt-table .tt-playbook .tt-job-info{border-left:2px solid #cba870;padding:6px 10px;margin:0 0 6px;background:#193028}
.tt-table .tt-playbook .tt-job-info strong{font-size:14px;color:#ffe2a9}
.tt-table .tt-playbook textarea{min-height:68px}
.tt-table .tt-playbook textarea[data-sheet=relation]{min-height:90px}
.tt-table .tt-playbook .tt-job-info .tt-warning{margin-top:4px}
`

export function buildPicker(parent,{el,field},current){
  const rule=field(parent,'사용할 룰',current?.rule.id||ruleBooks[0].id,ruleBooks.map(r=>[r.id,r.name]))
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
    const preferred=available.find(f=>f.id===current?.form.id)||available.find(f=>f.id==='dw.playbook@1')||available[0]
    form=field(area,'시트 양식',preferred.id,available.map(f=>[f.id,f.name]))
    form.dataset.rule='form'
    const options=houseOptions.filter(o=>o.base===rule.value)
    if(options.length)area.append(el('small','이 모임에만 적용할 변형 · 선택'))
    const summary=el('small',null,'tt-rule-summary')
    function refresh(){
      const {ruleId,formId,changes}=selected()
      const kit=sheetKit(buildSheet(ruleId,formId,changes))
      const guide=kit.form.jobPrompts?'\n직업에 맞는 세 가지 질문에 직접 답하고 세부 선택은 GM과 확인해요.':''
      summary.textContent=kit.summary+guide+(current?'':'\n모임을 열면 이 조합이 저장돼요.')
    }
    checks=options.map(o=>{
      const row=el('label',null,'tt-check'),box=el('input')
      box.type='checkbox';box.value=o.id;box.onchange=refresh
      box.checked=!!current?.patches.some(item=>item.id===o.id)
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
  const prompts=kit.form.jobPrompts?.[s.job]
  for(const f of kit.fields){
    if(!s[f.key])continue
    const mod=kit.scores.keys.includes(f.key)?kit.modifier(s[f.key]):undefined
    const label=prompts?.[f.key]||f.label
    parent.append(el('small',label),el('p',s[f.key]+(mod==null?'':' ('+signed(mod)+')')))
  }
  for(const stat of kit.derived(s))parent.append(el('small',stat.label),el('p',stat.value+' · '+stat.formula))
}

const signed=n=>(n>0?'+':'')+n
export function sheetEditor(s,kit,source,other,changed,{el,field}){
  const {rule,fields,values,scores}=kit
  const {choices}=rule
  const inputs={},mods={}
  const prompts=kit.form.jobPrompts,questions=new Map()
  let jobName,jobWarning,previousJob=source.job
  if(prompts){
    s=elInside(s,'tt-playbook')
    s.append(el('small','1레벨 · 별표가 있는 칸과 여섯 능력치를 채워 주세요. 비밀은 GM 전용 칸에만 적으세요.'))
  }
  function elInside(parent,cls){
    const node=el('div',null,cls)
    parent.append(node)
    return node
  }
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
      if(prompts&&f.jobPrompt){
        const details=elInside(s,'tt-job-info')
        jobName=el('strong')
        jobWarning=el('small',null,'tt-warning')
        details.append(jobName,el('small','직업별 선택·주문·장비는 서술 메모예요. 개수와 세부 조건은 GM과 확인하세요.'),jobWarning)
      }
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
    if(f.placeholder)n.placeholder=f.placeholder
    if(f.jobPrompt){
      const question=el('span',null,'tt-choice')
      n.before(question)
      questions.set(key,question)
    }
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
    if(prompts){
      const job=kit.row(sheet)?.job
      jobName.textContent=job?job+' · 시작 선택':'먼저 직업을 골라 주세요.'
      for(const [key,question] of questions)question.textContent=prompts[job]?.[key]||''
      if(previousJob!==sheet.job){
        jobWarning.textContent=[...questions.keys(),'gear'].some(k=>sheet[k])
          ?'이전 메모를 유지했어요. 새 직업에 맞는지 확인한 후 AI에 보내세요.':''
        previousJob=sheet.job
      }
      for(const key of scores.keys){
        const duplicate=sheet[key]&&scores.keys.some(k=>k!==key&&sheet[k]===sheet[key])
        inputs[key].setAttribute('aria-invalid',String(!!duplicate))
      }
    }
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
    info.textContent=issue||(prompts?'필수 항목과 수치 확인 완료 · 서술 내용은 GM 검수 대상이에요.':'제출 조건을 충족했어요.')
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
  const planning=!!state.planning
  const doc=planning?(r.plan||{cursor:0}):r
  const pending=r.messages.length-doc.cursor
  const pick=doc.proposal
  const otherPick=planning?r.proposal:r.plan?.proposal
  const controls=el('div',null,'tt-choose-doc')
  function switchDoc(value){state.planning=value;state.document=true;render()}
  button(controls,'내 시트'+(r.proposal?' · 검토':''),()=>switchDoc(false),!planning)
  button(controls,'캠페인·룰'+(r.plan?.proposal?' · 검토':''),()=>switchDoc(true),planning)
  const planState=planning?planDocument(c,kit,state,side,!!pick,ui):null
  side.prepend(controls)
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
    const cursor=(planning?row?.plan?.cursor:row?.cursor)||0
    if(row?.proposal||row?.plan?.proposal)b.dataset.hint='검토'
    else if(row?.messages.length>cursor)b.dataset.hint=String(row.messages.length-cursor)
  }
  button(tabs,'대화',()=>pane(false))
  button(tabs,planning?'캠페인·룰':'내 시트 · '+(pick?'제안 검토':c.status),()=>pane(true))
  pane(state.document)
  const meta=el('div',null,'tt-meta')
  meta.append(el('small','연결된 자료'),el('strong',planning?(c.planVersion?'캠페인 · v'+c.planVersion:'캠페인 준비안'):'내 시트 · v'+c.version),el('p',kit.rule.name+'\n'+kit.form.name))
  if(kit.changes.length)meta.append(el('small','모임 변형'),el('p',kit.changes.join('\n')))
  if(c.rules)meta.append(el('small','제작 조건'),el('p',c.rules))
  if(c.preparation)meta.append(el('small','1회차 준비 기억'),el('p','시트 v'+c.preparation.version+' · '+c.preparation.status))
  rail.append(choices,tabs,meta)
  const chat=el('section',null,'tt-chat'),head=el('div',null,'tt-room-head')
  head.append(el('h3',room.label),el('small',[names.me,...room.speakers.map(role=>names[role])].join(' · ')))
  const feed=el('div',null,'tt-feed')
  feed.setAttribute('role','log')
  feed.setAttribute('aria-label',room.label+' 대화')
  if(doc.summary){
    const memory=el('details',null,'tt-memory')
    memory.append(el('summary','이 방의 작성 기억 · '+doc.cursor+'개 반영'),el('p',doc.summary))
    for(const item of doc.lastApplied||[])memory.append(el('small','v'+item.version+' · '+kit.labels[item.field]),el('p',item.reason))
    feed.append(memory)
  }
  if(!r.messages.length){
    const empty=el('div',null,'tt-empty')
    empty.append(el('strong','어떤 모험을 해 볼까요?'),
      el('p',id==='helper'?'배경이나 인연, 룰 변형을 의논해 보세요.\n도우미는 캐릭터를 연기하지 않아요.':
        '“이번엔 어떤 캠페인을 해 볼까?”\nGM과 이야기 소재나 룰 변형부터 의논해 보세요.'),
      el('small','내 시트와 캠페인·룰을 따로 정리할 수 있어요. 대화는 이 방에만 남아요.'))
    feed.append(empty)
  }
  for(const [i,m] of r.messages.entries()){
    if(doc.cursor&&i===doc.cursor)feed.append(el('small','여기부터 미반영 대화','tt-divider'))
    const line=el('div',null,'tt-message'+(m.role==='me'?' tt-mine':''))
    line.append(el('small',names[m.role]),el('p',m.text))
    feed.append(line)
  }
  if(!pick&&!otherPick&&r.messages.length>=2&&Math.max(r.cursor,r.plan?.cursor||0)<=r.messages.length-2){
    const regen=button(feed,'답변 다시 받기',()=>send('regenerate',{room:id}))
    regen.classList.add('tt-small-btn')
    regen.title='새 답변에 성공하면 직전 답변을 교체해요. 최대 2회 호출.'
  }
  const compose=el('div',null,'tt-compose')
  if(otherPick&&!pick){
    compose.append(el('small','이 방에서 검토 중인 제안이 있어요.'))
    button(compose,planning?'시트 제안 보기':'캠페인 제안 보기',()=>switchDoc(!planning),true)
  }else if(pick){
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
  if(!pick&&!otherPick){
    const trigger=button(foot,planning?'캠페인·룰에 반영':'지금까지 대화 반영',()=>{
      if(planning)send('planReflect',{room:id})
      else send('reflect',{room:id,sheet:kit.visible(read())})
    })
    trigger.disabled=!pending||!!planState?.dirty
    if(planState)planState.update=()=>{trigger.disabled=!pending||planState.dirty}
  }
  if(!pick&&!otherPick)compose.append(foot,el('small',planning?'캠페인 편집 중에는 먼저 저장해 주세요. 정리 시 최대 2회 호출.':'공개 시트와 이 방의 대화를 비교해요. 최대 2회 호출.'))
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
    const option=planning&&houseOptions.find(o=>o.id===item.field)
    label.append(box,el('strong',option?.label||(planning?planLabels:kit.labels)[item.field]))
    const diff=el('div',null,'tt-proposal')
    const oldValue=option?(pick.patches.includes(item.field)?'사용':'사용 안 함'):pick.base[item.field]
    const newValue=option?(item.value?'사용':'사용 안 함'):item.value
    diff.append(label,el('small','이전'),el('p',oldValue||'빈칸'),el('small','제안'),el('p',newValue),el('small',item.reason))
    review.append(diff)
    marked.push(box)
  }
  review.append(el('small',planning?'선택한 내용만 모임 전체에 공개해요. 체크한 변형은 시트 계산과 검수에도 적용돼요.':'선택한 제안과 현재 입력을 초안에 저장해요. 선택하지 않은 칸은 그대로 두고 이 구간을 요약해요.'))
  const apply=button(review,'선택 반영 후 초안 저장',()=>send(planning?'planApply':'applyReflection',{
    room:id,...(planning?{}:{sheet:read()}),fields:marked.filter(n=>n.checked).map(n=>n.value)
  }),true)
  const rename=()=>{apply.textContent=marked.some(n=>n.checked)?(planning?'선택한 내용 공개 적용':'선택 반영 후 초안 저장'):'요약만 반영'}
  for(const box of marked)box.onchange=rename
  rename()
  button(review,'제안 버리기',()=>send(planning?'planDiscard':'discardReflection',{room:id}))
  if(pick.to<r.messages.length)review.append(el('small','다음에 정리할 대화 '+(r.messages.length-pick.to)+'개'))
  controls.after(review)
}

function planDocument(c,kit,state,side,pending,{el,field,button,send,render,hasLocalSheet}){
  const draft=state.planDraft
  const local={dirty:!!draft}
  const s=el('section',null,'tt-plan')
  side.append(s)
  s.append(el('h3','캠페인·룰 · 모임 전체 공개'),el('strong',kit.rule.name),el('small',kit.summary))
  s.append(el('p','어떤 이야기를 할지 GM과 먼저 의논해 보세요. 이 문서에 저장한 내용은 모든 방에서 참고해요.'))
  let swap
  if(blankForBuild(c)&&!hasLocalSheet()){
    const menu=el('details')
    menu.append(el('summary','기준 룰과 시트 양식 다시 선택'),el('small','대화와 캠페인 메모는 유지해요. 적용하면 새 조합의 빈 시트가 열려요.'))
    const selected=buildPicker(menu,{el,field},c.build)
    swap=button(menu,'이 조합으로 변경',()=>send('chooseBuild',selected()))
    s.append(menu)
  }else s.append(el('small','기준 룰·양식은 빈 시트에서 잠금과 제안을 정리한 뒤 바꿀 수 있어요. 제출 이력이나 친구 PC가 있으면 새 모임에서 선택하세요.'))
  const ruleControls=[],inputs={}
  const mutable=canChangeRules(c)
  const patches=draft?.changes||c.build.patches.map(o=>o.id)
  for(const o of houseOptions.filter(o=>o.base===kit.rule.id)){
    const line=el('label',null,'tt-check')
    const box=el('input')
    box.type='checkbox';box.value=o.id;box.checked=patches.includes(o.id)
    box.disabled=!mutable||pending;box.onchange=change
    ruleControls.push(box)
    line.append(box,el('span',o.label));s.append(line)
  }
  if(ruleControls.length)s.append(el('small',mutable?'최초 제출 또는 친구 PC 작성 전에 바꿀 수 있어요.':'시트와 판본을 보호하기 위해 수치 변형은 고정돼요.'))
  for(const [k,label] of Object.entries(planLabels)){
    const input=field(s,label,draft?.plan[k]??c.plan?.[k]??'',null,true)
    input.dataset.plan=k
    input.maxLength=1200
    input.disabled=pending
    input.oninput=change
    inputs[k]=input
  }
  s.append(el('small','메모에 쓴 룰은 GM과 직접 확인해요. 체크한 변형만 자동 계산에 반영돼요.'))
  const status=el('small',null,'tt-review-note')
  s.append(status)
  const save=button(s,'캠페인 저장',()=>send('editPlan',state.planDraft),true)
  const discard=button(s,'편집 취소',()=>{delete state.planDraft;render()})
  function sync(){
    const stale=draft&&draft.basePlan!==(c.planVersion||0)
    status.textContent=stale?'저장된 캠페인이 바뀌었어요. 필요한 입력을 복사하고 편집을 취소하세요.':local.dirty?'편집 중 · 대화를 반영하기 전에 저장해 주세요.':''
    save.disabled=pending||!local.dirty||!!stale
    if(swap)swap.disabled=local.dirty
    discard.hidden=!local.dirty
    local.update?.()
  }
  function change(){
    state.planDraft={plan:Object.fromEntries(Object.entries(inputs).map(([k,n])=>[k,n.value])),
      basePlan:draft?.basePlan??(c.planVersion||0),...(mutable?{changes:ruleControls.filter(n=>n.checked).map(n=>n.value)}:{})}
    local.dirty=true
    sync()
  }
  sync()
  return local
}

// response-ui.js
export const responseCss=`
.tt-table .tt-progress,.tt-table .tt-failure{display:flex;align-items:center;gap:12px;padding:10px 14px;background:#294c3b;border:1px solid #6f977b;border-radius:9px;margin:3px 0}
.tt-table .tt-failure{background:#412d26;border-color:#ba836a;flex-wrap:wrap;gap:5px}
.tt-table .tt-progress>div,.tt-table .tt-failure>div{flex:1;min-width:140px}
.tt-table .tt-progress button{flex:none;background:#203a30}
.tt-table .tt-progress strong{color:#fff1bf}
.tt-table .tt-progress small,.tt-table .tt-failure small{color:#f3e8cd}
.tt-table .tt-spin{display:inline-block;flex:none;width:20px;height:20px;border:3px solid #dfcc8f5e;border-top-color:#ffedac;border-radius:50%;animation:tt-spin 1s linear infinite}
@keyframes tt-spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.tt-table .tt-spin{animation:none}}
.tt-table .tt-resolved{padding:10px 12px;border-radius:7px;background:#14291f;color:#f6d79b;margin-top:10px}
.tt-table .tt-small-btn{font-size:12px;padding:3px 8px}
.tt-table .tt-resolved small{margin:0}
.tt-table .tt-task-list{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.tt-table .tt-task-list button{margin:0;text-align:left;font-size:12px}
.tt-table .tt-task-list small{font-size:11px;font-weight:400;opacity:.9;color:inherit}
.tt-table .tt-choose-doc{display:flex;gap:4px;margin:0 0 8px}
.tt-table .tt-choose-doc button{flex:1;margin:0;font-size:13px}
.tt-table .tt-plan small{white-space:pre-line}
.tt-table .tt-plan textarea{min-height:74px}
.tt-table .tt-pending{color:#ffe1a1;font-weight:600;display:flex;align-items:center;gap:8px;padding:6px 0}
.tt-table .tt-feed .tt-small-btn{margin:0 0 8px}
.tt-table .tt-chat:has(.tt-pending) .tt-compose,.tt-table .tt-feed:has(.tt-pending) .tt-small-btn{display:none}
.tt-table .tt-feed:has(.tt-pending) .tt-empty{display:none}
.tt-table .tt-review-note{margin-top:4px;color:#f7d693}
`

const responseScopes=[
  ['default','모임 기본','모임에서 공통으로 지킬 설정과 표현을 적으세요.'],
  ['talk','준비방 대화 공통','대화 길이, 질문 방식 등 준비방 전체에 적용할 기준이에요.'],
  ['gmTalk','GM · 준비 대화','캠페인을 함께 정할 때 GM으로서 어떤 질문을 하면 좋을까요?'],
  ['friendTalk','친구 · 준비 대화','캐릭터의 취향과 나와의 거리감을 살려 의논해요.'],
  ['helperTalk','도우미 · 준비 대화','배역 없이 기획과 편집을 도와요.'],
  ['plan','캠페인·룰 정리','합의한 소재와 시작 상황을 정리하고 룰 변경의 근거를 적어요.'],
  ['reflect','내 시트 대화 반영','이번에 합의한 내용과 미결 질문을 구분하고 변경 이유를 적어요.'],
  ['assist','도우미 · 한 칸 제안','역할극 없이 문장과 근거를 적어요.'],
  ['partner','친구 · 한 칸 제안','친구의 취향과 한마디를 담아요.'],
  ['friend','친구 PC 작성','자기 취향으로 인물을 고르고 선택 이유를 말해요.'],
  ['review','GM · 검수와 재검수','제작 조건과 이전 설명을 대조하고 판단 근거를 남겨요.']
]

export function responsePanel(c,form,panel,side,{el,field,button,send,render}){
  form.responses??=JSON.parse(JSON.stringify(c.responses||{default:{},tasks:{}}))
  form.scope??='default'
  const scope=form.scope,all=form.responses,connections=form.connections||[]
  const [_,title,hint]=responseScopes.find(row=>row[0]===scope)
  const global=scope==='default',guideKey=global?'common':scope
  const current=global?all.default:(all.tasks[scope]??={})
  const resolved=k=>k==='default'?all.default:responseResolve(all,k)
  const connectionFor=k=>{
    const id=resolved(k).connectionId
    return connections.find(row=>id?row.id===id:row.isDefault)
  }
  const go=k=>{form.scope=k;render()}
  const editor=panel('응답 설정 · '+title)
  editor.classList.add('tt-guide')
  const task=field(editor,'설정할 작업',scope,responseScopes.map(([k,v])=>[k,v]))
  task.onchange=()=>go(task.value)
  editor.append(el('small',global?'모든 작업의 기본값이에요. 공통 지침에는 모두에게 보여도 되는 내용만 적으세요.':
    scope.endsWith('Talk')?'모임 기본 → 준비방 대화 공통 → 답변자 순서로 적용해요.':'비워 둔 설정은 모임 기본값을 사용해요.'))
  const controls=el('div')
  editor.append(controls)
  const choices=[['',global?'Lumiverse 기본 연결':'상위 연결 사용'],...connections.map(row=>[row.id,row.name+(row.isDefault?' · 기본':'')])]
  if(current.connectionId&&!connections.some(row=>row.id===current.connectionId)){
    choices.push([current.connectionId,(form.connections?'목록에 없음 · ':'저장된 연결 · ')+current.connectionId])
  }
  const profile=field(controls,'연결',current.connectionId||'',choices)
  profile.onchange=()=>{
    if(current.connectionId!==profile.value)current.model=''
    current.connectionId=profile.value
    render()
  }
  button(controls,form.connections?'연결 목록 새로고침':'연결 목록 불러오기',()=>send('connectionList'))
  if(form.connections&&!connections.length)controls.append(el('small','연결이 없어요. Lumiverse에서 먼저 추가해 주세요.'))
  const row=connectionFor(scope)
  const model=field(controls,'모델 ID',current.model||'')
  model.maxLength=256
  model.placeholder=global?'비워 두면 연결 설정 사용':'상속 또는 해당 연결의 기본 모델'
  model.oninput=()=>{current.model=model.value.trim();refresh()}
  if(row){
    controls.append(el('small',[row.provider,row.model?'프로필 모델 '+row.model:''].filter(Boolean).join(' · ')))
    if(row.provider!=='model_roulette'){
      button(controls,'모델 목록 불러오기',()=>send('modelList',{connectionId:row.id}))
      const models=form.models?.get(row.id)
      if(models?.length){
        const pick=field(controls,'모델 선택','',[['','목록에서 선택'],...models.map(m=>[m.id,m.label])])
        pick.onchange=()=>{if(pick.value){model.value=pick.value;model.oninput()}}
      }else if(models)controls.append(el('small','조회한 모델이 없어요. 모델 ID를 직접 입력할 수 있어요.'))
    }else controls.append(el('small','모델 룰렛은 모델 ID를 비워 두세요.'))
  }
  controls.append(el('small','모델 목록을 요청하면 해당 공급자에 접속할 수 있어요. 연결을 바꾸면 이 작업의 모델 ID를 비워요.'))
  const grid=el('div',null,'tt-fields')
  editor.append(grid)
  for(const [key,label,min,max,step] of [['maxTokens','최대 출력 토큰',1,65536,1],['temperature','온도',0,2,0.01]]){
    const n=field(grid,label,current[key]??'')
    n.type='number';n.min=min;n.max=max;n.step=step
    if(key==='maxTokens'&&current[key]===0)n.value=''
    n.placeholder='상속'
    n.oninput=()=>{current[key]=n.value===''?null:Number(n.value);refresh()}
  }
  const info=el('div',null,'tt-resolved')
  editor.append(info)
  const guide=field(editor,global?'모임 공통 지침':title+' 추가 지침',form.guides[guideKey]||'',null,true)
  guide.maxLength=global?4000:2000
  guide.placeholder=hint
  guide.oninput=()=>{form.guides[guideKey]=guide.value}
  if(!global)button(editor,'이 작업의 연결·모델·수치 초기화',()=>{delete all.tasks[scope];render()})
  const overview=panel('작업별 응답 설정',side)
  const list=el('div',null,'tt-task-list')
  overview.append(list)
  const summaries=responseScopes.map(([key,label])=>{
    const b=button(list,label,()=>go(key),scope===key)
    const small=el('small')
    b.append(small)
    return [key,small]
  })
  function refresh(){
    const value=resolved(scope)
    const temperature=value.temperature??(scope==='reflect'?0.3:0.7)
    const cap=value.maxTokens||(scope==='reflect'?2600:1600)
    info.replaceChildren(el('strong',(connectionFor(scope)?.name||value.connectionId||'기본 연결')+' · '+(value.model||'연결 설정 사용')),
      el('small',global?'모임 기본 · 최대 '+cap+' 토큰 · 온도 '+temperature+' / 시트 반영 · 최대 '+(value.maxTokens||2600)+' 토큰 · 온도 '+(value.temperature??0.3):
        '적용 예정 · 최대 '+cap+' 토큰 · 온도 '+temperature))
    for(const [key,small] of summaries){
      const r=resolved(key)
      small.textContent=(connectionFor(key)?.name||r.connectionId||'기본 연결')+' · '+(r.model||'자동')
    }
  }
  refresh()
  return overview
}

export function generationNotice(c,type,data,note,body,cancel,{el,button}){
  const previous=c.rooms?.[data.room]?.messages?.at(-1)
  const speaker=type==='regenerate'?previous?.role:data.speaker
  const name=speaker==='gm'?c.gm.name:speaker==='friend'?c.player?.name:'AI 도우미'
  const label={talk:name+' · 답장 작성 중',regenerate:name+' · 새 답장 작성 중',reflect:'시트 변경안 정리 중',
    planReflect:'캠페인과 룰 정리 중',suggest:(data.mode==='partner'?c.player?.name:'도우미')+' · 문장 작성 중',
    review:c.gm.name+' · 시트 검수 중',friend:c.player?.name+' · PC 작성 중'}[type]
  const box=el('div',null,'tt-progress'),details=el('div'),stage=el('small')
  details.append(el('strong',label),stage)
  box.append(el('span',null,'tt-spin'),details)
  const stop=button(box,'중단',()=>{stop.disabled=true;stop.textContent='중단 요청 중';cancel()})
  note.replaceChildren(box)
  const feed=body.querySelector('.tt-feed')
  if(feed&&speaker){
    if(type==='talk'){
      const line=el('div',null,'tt-message tt-mine tt-temp')
      line.append(el('small',c.me.name),el('p',data.text))
      feed.append(line)
    }
    const pending=el('div',null,'tt-pending tt-temp')
    pending.append(el('span',null,'tt-spin'),el('span',label))
    feed.append(pending)
    feed.scrollTop=feed.scrollHeight
  }
  const start=Date.now()
  let status='요청 준비 중'
  const tick=()=>{stage.textContent=status+' · '+Math.floor((Date.now()-start)/1000)+'초'}
  const timer=setInterval(tick,1000)
  tick()
  return {
    progress(p){
      status={prepare:'연결과 지침 확인 중',generate:p.attempt===2?'형식 오류 · 자동 재요청 2/2':'모델 응답 대기 중 · 1/2',
        check:'응답 형식 확인 중',save:'결과 저장 중'}[p.stage]||'처리 중'
      if(p.model)status+=' · '+p.model
      if(p.stage==='save')stop.disabled=true
      tick()
    },
    clear(){
      clearInterval(timer)
      for(const n of body.querySelectorAll('.tt-temp'))n.remove()
    }
  }
}

// frontend.js
const css=responseCss+playbookCss+`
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
  const ui={el,button,field,send,render,hasLocalSheet:()=>Object.values(drafts.get(key())?.values||{}).some(Boolean)}
  const current=()=>ctx.getActiveChat?.()?.chatId||''
  const key=()=>chat+'|'+active
  const aiRequests=new Set(['talk','regenerate','planReflect','reflect','suggest','review','friend'])
  let notice
  const requestKey=()=>'tt-'+Date.now()+'-'+Math.random().toString(36).slice(2)
  function clearRequest(){
    clearTimeout(timer)
    notice?.clear()
    notice=null
    waiting=''
    body.inert=false
    body.removeAttribute('aria-busy')
  }
  function displayFailure(message,packet){
    const box=el('div',null,'tt-failure'),info=el('div')
    info.append(el('strong',message))
    box.append(info)
    if(packet&&aiRequests.has(packet.type)){
      info.append(el('small','이전 답변과 편집 내용은 유지돼요. 다시 요청하면 추가 비용이 들 수 있어요.'))
      const retry=button(box,'다시 시도',()=>{
        if(packet.id===active&&packet.chatId===chat&&!waiting)send(packet.type,{},packet)
      },true)
      const changed=()=>{
        retry.disabled=true
        retry.textContent='수정한 내용으로 다시 요청하세요'
      }
      body.addEventListener('input',changed,{once:true})
      button(box,'응답 설정 열기',()=>{page='응답 설정';render()})
    }
    button(box,'확인',()=>note.replaceChildren())
    note.replaceChildren(box)
  }
  let currentPacket
  function send(type,data={},retry){
    if(waiting)return
    if(current()!==chat)return refresh()
    if(!chat){note.textContent='먼저 본편 채팅을 열어 주세요.';return}
    const c=list.find(x=>x.id===active)
    const isAI=aiRequests.has(type)
    const packet=retry||{requestId:requestKey(),type,chatId:chat,id:active,rev:c?.rev,...data,progress:isAI}
    waiting=packet.requestId
    currentPacket=packet
    pending=type
    body.inert=true
    body.setAttribute('aria-busy','true')
    const cancel=()=>ctx.sendToBackend({requestId:requestKey(),type:'stopGeneration',chatId:chat,id:active,target:packet.requestId})
    if(isAI)notice=generationNotice(c,type,packet,note,body,cancel,ui)
    else note.textContent=type==='modelList'?'모델 목록을 불러오는 중…':'처리 중…'
    const fail=message=>{
      if(!waiting||waiting!==packet.requestId)return
      clearRequest()
      displayFailure(message,packet)
    }
    timer=setTimeout(()=>{
      if(isAI)cancel()
      fail('처리 결과를 확인하지 못했어요. 새로고침으로 저장 상태를 확인할 수 있어요.')
    },isAI?165000:120000)
    try{ctx.sendToBackend(packet)}catch{fail('확장에 요청을 전달하지 못했어요.')}
  }
  function refresh(){
    clearRequest()
    chat=current();list=[];cards=[];active='';page='홈'
    render();send('open')
  }
  const off=ctx.onBackendMessage(msg=>{
    if(!waiting||msg.requestId!==waiting)return
    if(current()!==chat)return refresh()
    if(msg.progress){notice?.progress(msg.progress);return}
    const req=waiting
    clearRequest()
    if(!msg.ok){
      displayFailure(msg.error||'처리에 실패했어요.',currentPacket)
      if(pending==='talk')body.querySelector('.tt-text')?.focus({preventScroll:true})
      return
    }
    note.textContent=''
    if(pending==='connectionList'||pending==='modelList'){
      const form=editing.get(key())
      if(!form)return
      if(pending==='connectionList')form.connections=msg.connections
      else (form.models??=new Map()).set(msg.connectionId,msg.models)
      render()
      return
    }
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
    if(pending==='chooseBuild'){
      drafts.delete(key())
      writing.delete(key())
      desks.get(key()).planning=false
    }
    if(pending==='settings'&&c){
      const last=editing.get(key())
      editing.set(key(),{baseSettings:c.settingsVersion||0,guides:{...c.guides},scope:last?.scope,
        connections:last?.connections,models:last?.models})
    }
    if(pending==='accept')writing.delete(key())
    const desk=desks.get(key())
    if(desk){
      if(pending==='talk')desk.forms[desk.room].text=''
      if(['reflect','applyReflection','planReflect','planApply'].includes(pending))desk.document=true
      if(pending==='editPlan')delete desk.planDraft
    }
    const applied=pending==='applyReflection'&&c&&c.rooms[desk.room].taken.length>0
    const draft=drafts.get(key())
    if(c&&draft){
      if(applied||pending==='accept'||JSON.stringify(c.draft)===JSON.stringify(draft.values))drafts.delete(key())
      else if(previous?.rev===draft.rev && JSON.stringify(c.draft)===JSON.stringify(previous.draft))draft.rev=c.rev
    }
    render()
    if(pending==='talk'||pending==='regenerate'){
      const input=body.querySelector('.tt-text')
      const column=body.querySelector('.tt-desk>div:last-child')
      if(column)column.scrollTop=sheetScroll||0
      input?.focus({preventScroll:true})
    }
    if(pending==='applyReflection')note.textContent=applied?'선택한 칸과 초안을 저장했어요.':'이 방의 요약만 갱신했어요.'
    if(pending==='settings')note.textContent='이 모임의 연결·모델과 지침을 저장했어요.'
    if(pending==='editPlan')note.textContent='캠페인을 저장했어요.'
    if(pending==='chooseBuild')note.textContent='기준 룰과 시트 양식을 확인했어요.'
    if(pending==='planApply')note.textContent=currentPacket.fields.length?'선택한 내용을 모임 전체에 적용했어요.':'이 방의 캠페인 요약만 갱신했어요.'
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
    const overview=responsePanel(c,form,panel,side,ui)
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
    const save=panel('이 모임에 적용',side)
    overview.before(save)
    summary()
    save.append(selected,el('small','연결·모델·지침과 프리셋 선택을 함께 저장해요. 변경 전 미채택 제안은 다시 요청해야 해요.'))
    if(form.baseSettings!==(c.settingsVersion||0)){
      save.append(el('p','다른 창에서 지침이 바뀌었어요. 필요한 입력을 복사한 뒤 편집 취소로 최신 설정을 확인하세요.'))
    }else button(save,'응답 설정 저장',()=>send('settings',{baseSettings:form.baseSettings,guides:form.guides,selection:form.selection,responses:form.responses}),true)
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
    s.append(el('small','비밀 칸을 제외한 현재 시트와 부탁을 보내요. 응답 설정에 따라 최대 2회 호출. 채택하면 현재 입력한 다른 칸도 초안에 저장돼요.'))
    const submit=button(s,pick?'새 제안으로 교체':'제안 받기',()=>{
      const sheet=kit.visible(read())
      send('suggest',{field:target.value,mode:author.value,instruction:ask.value,sheet})
    },true)
    target.onchange=()=>{form.field=target.value;submit.disabled=locks.includes(target.value)}
    target.onchange()
  }
  function render(){
    note.replaceChildren()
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
    if(!c||c.unavailable){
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
    for(const name of ['준비방','홈','내 시트','검수',...(c.player?['친구 PC']:[]),'추억','응답 설정']){
      button(nav,name,()=>{page=name;render()},page===name)
    }
    intro.append(nav)
    if(page==='응답 설정')guidePage(c,panel,side)
    if(page==='홈'){
      const s=panel('준비 현황')
      s.append(el('h4',kit.rule.name+' · '+kit.form.name),el('small',kit.summary))
      if(c.plan?.premise)s.append(el('h4','캠페인 줄거리'),el('p',c.plan.premise))
      if(c.plan?.opening)s.append(el('small','시작 상황'),el('p',c.plan.opening))
      button(s,'GM과 캠페인 의논하기',()=>{
        if(!desks.has(key()))desks.set(key(),{forms:{}})
        Object.assign(desks.get(key()),{room:'gm',planning:true,document:false})
        page='준비방';render()
      })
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
    const deskState=desks.get(key())
    if(page==='준비방'&&deskState?.planning){
      roomDesk(c,kit,deskState,cols,main,side,null,ui)
    }else if(page==='내 시트'||page==='준비방'){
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
        button(guide,'준비방에서 의논하기',()=>{page='준비방';if(deskState)deskState.planning=false;render()},true)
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
        s.append(el('small','저장된 제출판과 비밀을 GM에게 전송합니다. 응답 설정에 따라 최대 2회 호출.'))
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
        s.append(el('p','제작 조건과 승인된 내 시트의 공개 부분을 참고해요. 응답 설정에 따라 최대 2회 호출.'))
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
    clearRequest()
    document.removeEventListener('keydown',escape)
    win.removeEventListener('resize',resize)
    offAction?.();action?.destroy?.();widget?.destroy?.()
    off?.();switchOff?.();unstyle?.();tab.destroy?.()
  }
}
