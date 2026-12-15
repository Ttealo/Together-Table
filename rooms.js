import {storyTarget,storyFields,storyScope,storyValue,storyContext,storyDescription,assembleStory,saveStory,focusLabel,openFocus} from './scenario.js'
import {previousSessions,clearChecks} from './play.js'
import {houseOptions} from './packs.js'
import {buildSheet,sheetKit} from './rules.js'

// Each room owns its transcript and a summary. A conversation by itself never
// changes a PC or the campaign. One reflection reads the room's unreflected
// messages and may propose changes to every shared document at once:
//   sheet.<field>   a public sheet field          (string)
//   pick.<group>    a starting choice group       (array of option ids or texts)
//   plan.<key>      the public campaign document  (string)
//   option.<id>     a rule variant                (boolean)
//   scenario.*      a shared manuscript part      (string)
//   session.*       a selected session field      (string or linked IDs)
// The user picks which changes to keep and sees the result before saving.
export const roomBatch = 20
export const roomKeep = 200
export const planLabels={
  premise:'캠페인 줄거리',
  tone:'분위기',
  opening:'시작 상황',
  agreements:'합의한 하우스 룰 메모'
}
function roomCheck(ok,message){
  if(!ok)throw Error(message)
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const publicPlan=c=>Object.fromEntries(Object.keys(planLabels).map(k=>[k,c.plan?.[k]??'']))

export function roomOptions(c){
  const rooms=[{id:'gm',label:'GM · '+c.gm.name,speakers:['gm']}]
  if(c.player){
    rooms.unshift({id:'group',label:'전체방',speakers:['gm','friend']})
    rooms.push({id:'friend',label:'친구 · '+c.player.name,speakers:['friend']})
  }
  rooms.push({id:'helper',label:'AI 도우미',speakers:['helper']})
  return rooms
}

// Rooms saved before 0.7.0 kept separate sheet and campaign cursors and
// proposals. Keep the transcript and summaries; re-read anything either
// document had not yet consumed and drop proposals in the old format.
export function normalizeRoom(r){
  if(!r)return {messages:[],cursor:0,summary:''}
  if(r.plan){
    r.cursor=Math.min(r.cursor||0,r.plan.cursor||0)
    if(r.plan.summary)r.summary=[r.summary,'캠페인 정리 · '+r.plan.summary].filter(Boolean).join('\n')
  }
  for(const key of ['plan','accepted','taken','deferred','note'])delete r[key]
  if(r.proposal&&r.proposal.format!==2)delete r.proposal
  r.lastApplied=(r.lastApplied||[]).filter(e=>e.target||e.field).map(e=>e.target?e:
    {target:'sheet.'+e.field,label:e.field,value:null,reason:e.reason,at:e.at,version:e.version})
  r.cursor??=0
  r.summary??=''
  return r
}

// Replacing a blank sheet's rules is reversible. Once anything was written,
// submitted or shared, a new rule set would reinterpret the values.
export function blankForBuild(c){
  return c.status==='작성 중'&&c.version===1&&!c.friend&&!c.approved&&!c.history?.length&&!c.preparation&&
    !Object.values(c.draft).some(v=>typeof v==='string'?v:v&&Object.keys(v).length)&&!c.locks?.length&&
    !Object.values(c.rooms||{}).some(room=>room.proposal)
}
export function changeBlankBuild(c,p){
  roomCheck(blankForBuild(c),'시트가 비어 있고 고정한 칸이나 미처리 제안이 없을 때만 룰을 바꿀 수 있어요.')
  roomCheck(typeof p.ruleId==='string','사용할 룰을 선택해 주세요.')
  const next=buildSheet(p.ruleId,p.changes??[])
  if(same(c.build,next))return false
  c.build=next
  c.draft=Object.fromEntries(sheetKit(next).fields.map(f=>[f.key,'']))
  return true
}
// Variants change calculations, so they stay open only before the first
// submission and before a friend's PC exists.
export function canChangeRules(c){
  return !!c.build&&c.status==='작성 중'&&c.version===1&&!c.history?.length&&!c.approved&&!c.friend&&!c.preparation&&
    houseOptions.some(o=>o.base===c.build.ruleId)
}

function planValue(value,label,limit=1200,empty=false){
  roomCheck(typeof value==='string' && value.length<=limit && (empty||value.trim()),
    label+' 항목은 '+(empty?'': '한 글자 이상, ')+limit+'자 이내로 작성해 주세요.')
  return value.trim()
}
// Direct edit of the campaign document. Text is a public note; only known
// variant ids change calculations.
export function savePlan(c,fields,ids){
  roomCheck(fields&&typeof fields==='object'&&!Array.isArray(fields)&&Object.keys(fields).every(k=>Object.hasOwn(planLabels,k)),
    '캠페인 항목을 확인해 주세요.')
  const current=publicPlan(c),next={...current}
  for(const [k,v] of Object.entries(fields))next[k]=planValue(v,planLabels[k],1200,true)
  let changed=false
  if(ids!==undefined&&!same([...ids].sort(),[...c.build.options].sort())){
    roomCheck(canChangeRules(c),'첫 제출이나 친구 PC 작성 이후에는 변형을 바꿀 수 없어요.')
    c.build=buildSheet(c.build.ruleId,ids)
    changed=true
  }
  if(!same(next,current)){c.plan=next;changed=true}
  return changed
}

// ---- reflection targets -------------------------------------------------

function snapshot(c,kit,sheet,focus){
  return {sheet:kit.visible(sheet)||{},plan:publicPlan(c),options:[...c.build.options],
    ...(focus?{story:storyScope(c,focus).story}:{})}
}
function valueAt(state,target){
  if(storyTarget(target))return state.story?.[target]?.value??''
  const [kind,key]=splitTarget(target)
  if(kind==='sheet')return state.sheet[key]??''
  if(kind==='pick')return state.sheet.picks?.[key]??[]
  if(kind==='plan')return state.plan[key]??''
  return state.options.includes(key)
}
function splitTarget(target){
  const i=typeof target==='string'?target.indexOf('.'):-1
  return i>0?[target.slice(0,i),target.slice(i+1)]:['','']
}
function pickGroups(kit,sheet){
  return kit.start?kit.start.view(sheet).groups:[]
}

// What the editor may touch in this room, given locks and the table state.
// Groups the GM decides (a paladin's vows) are open only where the GM talks.
export function reflectionScope(c,kit,sheet,withGm=true,focus){
  const locks=c.locks||[]
  const scope={sheet:Object.fromEntries(Object.entries(kit.editable).filter(([k])=>!locks.includes(k))),
    picks:{},plan:planLabels,options:{}}
  for(const g of pickGroups(kit,sheet)){
    if(g.manual&&!withGm)continue
    scope.picks[g.key]={label:g.label,min:g.min,max:g.max,...(g.manual?{decidedBy:'gm'}:{}),
      options:g.text?'직접 입력':Object.fromEntries(g.options.map(o=>[o.id,o.label]))}
  }
  if(canChangeRules(c))for(const o of houseOptions.filter(o=>o.base===kit.rule.id))scope.options[o.id]=o.label
  if(focus)scope.story=storyScope(c,focus).editable
  return scope
}
function allowed(scope,target){
  if(storyTarget(target))return !!scope.story&&Object.hasOwn(scope.story,target)
  const [kind,key]=splitTarget(target)
  const map={sheet:scope.sheet,pick:scope.picks,plan:scope.plan,option:scope.options}[kind]
  return !!map&&Object.hasOwn(map,key)
}

export function targetLabel(kit,target){
  const [kind,key]=splitTarget(target)
  if(kind==='sheet')return kit.labels[key]||key
  if(kind==='plan')return planLabels[key]||key
  if(kind==='option')return houseOptions.find(o=>o.id===key)?.label||key
  if(kind==='pick'){
    const group=kit.start&&findGroup(kit,key)
    return group?.label||key
  }
  return target
}
// What a pick proposal assumed besides its own value: the job, race and the
// choices it depends on. A GM-decided group also depends on its siblings
// (a vow on the quest's purpose and target).
function pickContext(kit,sheet,key){
  const groups=pickGroups(kit,sheet)
  const g=groups.find(x=>x.key===key)||findGroup(kit,key)
  const keys=new Set([g?.when?.key,g?.countBy?.key,g?.excludeKey].filter(Boolean))
  if(g?.manual&&g.when?.key)for(const x of groups)if(x.when?.key===g.when.key&&x.key!==key)keys.add(x.key)
  const picks=sheet.picks||{}
  return {job:sheet.job||'',race:sheet.race||'',picks:Object.fromEntries([...keys].sort().map(k=>[k,picks[k]||[]]))}
}
function findGroup(kit,key){
  const data=kit.start?.data
  if(!data)return null
  for(const source of [data.moves,data.spells,data.gear])
    for(const job of Object.values(source||{}))for(const g of job?.groups||[])if(g.key===key)return g
  return null
}
export function describeValue(kit,sheet,target,value){
  const [kind,key]=splitTarget(target)
  if(kind==='option')return value?'사용':'사용 안 함'
  if(kind==='pick'){
    if(!value?.length)return '선택 없음'
    const group=pickGroups(kit,sheet).find(g=>g.key===key)||findGroup(kit,key)
    if(group?.text)return value.join(', ')
    return value.map(id=>group?.options?.find(o=>o.id===id)?.label||id).join(', ')
  }
  return value||'빈칸'
}

// Apply the given changes to a snapshot. Side effects follow the editor:
// a new job clears its old choices, a new race drops what no longer fits.
// Returns the next state; throws when the combination is not allowed.
export function project(c,kit,state,changes,focus){
  const sheet={...state.sheet,...(state.sheet.picks?{picks:{...state.sheet.picks}}:{})}
  const plan={...state.plan}
  let options=[...state.options]
  const effects=[]
  const picks=changes.filter(x=>splitTarget(x.target)[0]==='pick')
  for(const {target,value} of changes){
    const [kind,key]=splitTarget(target)
    if(kind==='sheet')sheet[key]=value
    if(kind==='plan')plan[key]=value
    if(kind==='option')options=value?[...new Set([...options,key])]:options.filter(id=>id!==key)
  }
  let nextKit=kit
  if(!same([...options].sort(),[...state.options].sort())){
    nextKit=sheetKit(buildSheet(c.build.ruleId,houseOptions.filter(o=>options.includes(o.id)).map(o=>o.id)))
  }
  if(kit.start){
    const jobChanged=sheet.job!==state.sheet.job
    if(jobChanged){
      roomCheck(!picks.length,'직업을 바꾸는 제안과 이전 직업의 선택 제안은 함께 반영할 수 없어요. 직업만 먼저 반영해 주세요.')
      if(Object.keys(sheet.picks||{}).length)effects.push('직업이 바뀌어 이전 직업의 선택과 장비를 비워요.')
      delete sheet.picks
    }else{
      for(const {target,value} of picks){
        const key=splitTarget(target)[1]
        sheet.picks??={}
        if(value.length)sheet.picks[key]=value
        else delete sheet.picks[key]
      }
      if(sheet.race!==state.sheet.race&&sheet.picks){
        const kept=kit.start.prune(sheet)
        if(JSON.stringify(kept)!==JSON.stringify(sheet.picks))effects.push('새 종족에 맞지 않는 선택을 해제해요.')
        sheet.picks=kept
      }
      if(sheet.picks&&!Object.keys(sheet.picks).length)delete sheet.picks
    }
    if(sheet.picks){
      const groups=pickGroups(kit,sheet)
      for(const key of Object.keys(sheet.picks)){
        const g=groups.find(x=>x.key===key)
        roomCheck(g&&!g.invalid,(g?.issue||targetLabel(kit,'pick.'+key)+' · 지금 시트에서 고를 수 없어요.')+
          ' 함께 바뀌어야 하는 항목도 체크해 주세요.')
      }
    }
  }
  for(const [key,value] of Object.entries(sheet)){
    if(key==='picks'||value===state.sheet[key])continue
    const options=nextKit.values(key,sheet)
    roomCheck(!options||!value||options.includes(value),nextKit.labels[key]+' · 허용되지 않은 값이에요.')
    roomCheck(!nextKit.rule.unique.includes(key)||!value||c.friend?.[key]!==value,
      nextKit.labels[key]+' · '+value+'은 다른 PC가 이미 골랐어요.')
  }
  const choice=nextKit.rule.choices
  if(choice&&sheet[choice.key]!==state.sheet[choice.key]&&
    choice.depends.some(k=>sheet[k]&&!nextKit.values(k,sheet).includes(sheet[k])))
    effects.push('새 '+nextKit.labels[choice.key]+'에서 고를 수 없는 '+choice.depends.map(k=>nextKit.labels[k]).join('·')+'은 시트에서 다시 골라야 해요.')
  const manuscript=changes.filter(x=>storyTarget(x.target))
  const updates=manuscript.length?assembleStory(c,focus,manuscript):null
  return {state:{sheet,plan,options},kit:nextKit,effects,updates}
}

// Shared by the review screen and the save path, so what the user sees is
// exactly what gets stored.
// What the user saw before pressing apply. If the server's preview differs
// (the sheet or campaign changed meanwhile), the apply stops and redraws.
export const previewKey=view=>JSON.stringify([view.error,view.changes,view.effects,view.stats])
export function previewReflection(c,kit,sheet,proposal,selected,confirmed=[]){
  const now=snapshot(c,kit,sheet)
  const chosen=proposal.changes.filter(x=>selected.includes(x.target))
  let fields={},storyError=''
  if(proposal.focus){
    try{
      fields=storyFields(c,proposal.focus)
      now.story=storyScope(c,proposal.focus).story
      for(const x of chosen)if(storyTarget(x.target)){
        const context=storyContext(c,proposal.focus,x.target,x.value)
        roomCheck(same(context,proposal.context?.[x.target]),'참고한 원고나 첫 장면이 바뀌었어요. 이 항목은 다시 제안받아 주세요.')
      }
    }catch(e){
      if(chosen.some(x=>storyTarget(x.target)))storyError=e.message
    }
  }
  const labelFor=t=>fields[t]?.label||targetLabel(kit,t)
  const display=(s,t,v)=>storyTarget(t)?storyDescription(fields,t,v):describeValue(kit,s,t,v)
  // GM-decided values need the GM's quoted words and a separate check by the
  // user. Proposals saved before quotes existed can't be confirmed at all.
  const byGm=chosen.filter(x=>splitTarget(x.target)[0]==='pick'&&findGroup(kit,splitTarget(x.target)[1])?.manual)
  const unsourced=byGm.filter(x=>!x.quote).map(x=>targetLabel(kit,x.target))
  const unconfirmed=byGm.filter(x=>x.quote&&!confirmed.includes(x.target)).map(x=>targetLabel(kit,x.target))
  const stale=chosen.filter(x=>!same(valueAt(now,x.target),proposal.base[x.target])).map(x=>labelFor(x.target))
  const moved=chosen.filter(x=>x.target.startsWith('pick.')&&proposal.context?.[x.target]&&
    !same(pickContext(kit,now.sheet,splitTarget(x.target)[1]),proposal.context[x.target])).map(x=>targetLabel(kit,x.target))
  const locked=chosen.filter(x=>{const [kind,key]=splitTarget(x.target);return kind==='sheet'&&c.locks?.includes(key)})
    .map(x=>targetLabel(kit,x.target))
  const closed=chosen.filter(x=>splitTarget(x.target)[0]==='option'&&!canChangeRules(c)).map(x=>targetLabel(kit,x.target))
  let error=storyError?storyError:unsourced.length?unsourced.join(', ')+' · GM이 정했다는 근거가 없는 이전 제안이에요. 체크를 풀거나 제안을 다시 받아 주세요.':
    unconfirmed.length?unconfirmed.join(', ')+' · GM이 정한 값이 맞는지 GM 발언을 보고 따로 확인해 주세요.':
    stale.length?stale.join(', ')+' · 제안 이후 바뀌었어요. 체크를 풀거나 제안을 다시 받아 주세요.':
    moved.length?moved.join(', ')+' · 제안 이후 직업이나 앞선 선택이 바뀌었어요. 이 항목은 체크를 풀거나 제안을 다시 받아 주세요.':
    locked.length?locked.join(', ')+' · 고정한 칸이에요.':
    closed.length?closed.join(', ')+' · 지금은 변형을 바꿀 수 없어요.':''
  let result=null
  if(!error){
    try{result=project(c,kit,now,chosen,proposal.focus)}catch(e){error=e.message}
  }
  const changes=chosen.map(x=>({target:x.target,label:labelFor(x.target),
    before:display(now.sheet,x.target,valueAt(now,x.target)),
    after:display(result?.state.sheet||now.sheet,x.target,x.value)}))
  const stats=[]
  if(result&&chosen.some(x=>['sheet','pick','option'].includes(splitTarget(x.target)[0]))){
    const before=kit.derived(now.sheet),after=result.kit.derived(result.state.sheet)
    for(const stat of after){
      const old=before.find(x=>x.label===stat.label)
      if(String(old?.value)!==String(stat.value))stats.push(stat.label+' · '+(old?.value??'–')+' → '+stat.value)
    }
  }
  return {now,result,changes,effects:result?.effects||[],stats,error}
}

// ---- model output ---------------------------------------------------------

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
// A value the GM decides needs the GM's own words from this batch. Without
// them the change is held back and named, not proposed.
function parseReflection(data,c,kit,state,scope,messages=[],focus){
  roomShape(data,['changes','summary'])
  roomCheck(Array.isArray(data.changes)&&data.changes.length<=40,'제안 목록을 확인해 주세요.')
  const seen=new Set(),held=[]
  const gmSaid=messages.filter(m=>m.role==='gm').map(m=>m.text)
  const changes=data.changes.map(item=>{
    const byGm=typeof item?.target==='string'&&splitTarget(item.target)[0]==='pick'&&
      scope.picks[splitTarget(item.target)[1]]?.decidedBy==='gm'
    roomShape(item,byGm&&Object.hasOwn(item,'quote')?['target','value','reason','quote']:['target','value','reason'])
    const {target}=item
    roomCheck(typeof target==='string'&&allowed(scope,target)&&!seen.has(target),
      '고정된 항목, 허용되지 않은 항목 또는 중복된 제안이 있어요.')
    seen.add(target)
    const [kind,key]=splitTarget(target)
    let value=item.value
    if(storyTarget(target))value=storyValue(target,value)
    else if(kind==='sheet'){
      if(kit.scores.keys.includes(key)&&Number.isInteger(value))value=String(value)
      roomCheck(typeof value==='string'&&value.length<=600,'시트 값은 600자 이내 문자열이에요.')
      value=value.trim()
    }else if(kind==='plan')value=planValue(value,planLabels[key])
    else if(kind==='option')roomCheck(typeof value==='boolean','변형은 true 또는 false로 제안해 주세요.')
    else{
      roomCheck(Array.isArray(value)&&value.length<=16&&value.every(v=>typeof v==='string'&&v.trim()&&v.length<=600),
        '선택은 ID 배열로 제안해 주세요.')
      value=[...new Set(value.map(v=>v.trim()))]
    }
    roomCheck(!same(value,valueAt(state,target)),'현재 값과 같은 제안이 있어요.')
    const change={target,value,reason:roomText(item.reason,'이유',600)}
    if(!byGm)return change
    const quote=typeof item.quote==='string'?item.quote.trim():''
    const said=quote.length>=2?gmSaid.filter(t=>t.includes(quote)):[]
    if(!said.length){
      held.push(target)
      return null
    }
    return {...change,quote,said:said.slice(-3),decidedBy:'gm'}
  }).filter(Boolean)
  // Every proposal must be adoptable as a whole. Users may still pick a part.
  project(c,kit,state,changes,focus)
  return {changes,summary:roomText(data.summary,'요약'),...(held.length?{held}:{})}
}

// ---- room actions ---------------------------------------------------------

function trimRoom(r){
  const drop=Math.min(r.messages.length-roomKeep,r.cursor)
  if(drop<=0)return
  r.messages.splice(0,drop)
  r.cursor-=drop
  r.trimmed=(r.trimmed||0)+drop
}

function memory(c,kit,r){
  const state=snapshot(c,kit,c.draft)
  const stories=new Map()
  return (r.lastApplied||[]).slice(-12).map(e=>{
    let current
    if(storyTarget(e.target)){
      if(!stories.has(e.focus)){
        const open=e.focus==='adventure'||c.sessions?.some(s=>s.id===e.focus&&s.status==='draft')
        stories.set(e.focus,open?storyFields(c,e.focus):{})
      }
      current=stories.get(e.focus)[e.target]?.value
    }else current=valueAt(state,e.target)
    const changed=e.value!==null&&!same(current,e.value)
    return {item:e.label,reason:e.reason,...(changed?{later:'이후 다른 곳에서 바뀜'}:{})}
  })
}
// Proposed but not adopted: held back for lack of the GM's words, or left
// unchecked. The summary may still read as if they were settled.
const notAdopted=r=>(r.notAdopted||[]).slice(-12).map(e=>({item:e.label,why:e.why}))

export async function roomAction(c,p,model,tools){
  const option=roomOptions(c).find(item=>item.id===p.room)
  roomCheck(option,'참여할 수 있는 방을 골라 주세요.')
  const r=normalizeRoom(c.rooms?.[option.id])
  if(p.type==='discardReflection'){
    roomCheck(r.proposal,'버릴 제안이 없어요.')
    delete r.proposal
    c.rooms[option.id]=r
    return
  }
  if(p.type==='applyReflection')return roomApply(c,p,r,option,tools)
  const again=p.type==='reflect'&&p.again===true
  roomCheck(!r.proposal||again,'이 방의 제안을 먼저 반영하거나 버려 주세요.')
  if(['deleteMessage','pickAnswer'].includes(p.type)){
    editMessages(r,p)
    c.rooms[option.id]=r
    return
  }
  const actors={gm:c.gm,friend:c.player,helper:null}
  const participants={me:c.me.name}
  for(const role of option.speakers)participants[role]=actors[role]?.name||'AI 도우미'
  // Who plays whom: people and their PCs are named apart. A friend's PC
  // that exists is shared in its public form.
  const mine=c.approved||c.draft
  const party=[{player:c.me.name,pc:mine?.name?{name:mine.name,...(mine.job?{job:mine.job}:{})}:null}]
  if(c.player)party.push({player:c.player.name,pc:c.friend?tools.visible(c.friend):null})
  const context={room:option.id,participants,party,summary:r.summary,applied:memory(c,tools,r),
    ...(r.notAdopted?.length?{notAdopted:notAdopted(r)}:{})}
  // A reflection covers the scenario its messages were about, whichever
  // document is open now: the latest still-open focus tagged in the batch,
  // else the scenario shown. A deleted session is no longer a focus.
  const open=f=>f&&openFocus(c,f)?f:undefined
  const batchFocus=()=>r.messages.slice(r.cursor,r.cursor+roomBatch).map(m=>m.focus).reverse().find(open)
  const focus=again?open(r.proposal?.focus):p.type==='regenerate'?open(r.messages.at(-1)?.focus):
    p.type==='reflect'?batchFocus()||open(p.focus):p.focus
  if(focus){
    const info=storyScope(c,focus)
    context.preparing=info.title
    if(p.type!=='reflect')context.story=info.story
    // What earlier sessions established, in public. Drafts must not contradict it.
    const previous=previousSessions(c,focus==='adventure'?undefined:focus,false)
    if(previous.length)context.previous=previous
  }
  if(p.type==='talk'||p.type==='regenerate'){
    const retry=p.type==='regenerate'
    const last=r.messages.at(-1)
    if(retry)roomCheck(r.messages.length>=2 && r.messages.at(-2).role==='me' && r.cursor<=r.messages.length-2,
      '이미 반영한 답변은 다시 받을 수 없어요.')
    const speaker=retry?last.role:p.speaker
    roomCheck(option.speakers.includes(speaker),'이 방에 있는 답변자를 골라 주세요.')
    // Resending an edited message replaces it and everything after it, but
    // only once the new answer has arrived: a failed request changes nothing.
    const from=p.replaceFrom
    if(from!==undefined){
      roomCheck(!retry&&Number.isInteger(from)&&from>=r.cursor&&from<r.messages.length&&
        r.messages[from].role==='me'&&r.messages[from].text===p.replaceText,
        '고치려던 메시지가 바뀌었거나 이미 반영됐어요. 다시 골라 주세요.')
    }
    const text=roomText(retry?r.messages.at(-2).text:p.text,'대화')
    const history=retry?r.messages.slice(0,-2):from!==undefined?r.messages.slice(0,from):r.messages
    const latest={...context,speaker,messages:history.slice(-roomBatch).map(plain),text}
    if(retry)latest.previousAnswer=last.text
    if(option.id==='gm')latest.sheetStatus=c.status
    const answer=await model('talk',actors[speaker],latest,data=>{
      roomShape(data,['text'])
      return roomText(data.text,'답변')
    })
    if(retry){
      last.alts=[last.text,...(last.alts||[])].slice(0,answerKeep-1)
      last.text=answer
    }else{
      if(from!==undefined)r.messages.splice(from)
      const scope=focus?{focus,preparing:focusLabel(c,focus)}:{}
      r.messages.push({role:'me',text,...scope},{role:speaker,text:answer,...scope})
      trimRoom(r)
    }
  }else{
    roomCheck(p.type==='reflect','지원하지 않는 대화 작업이에요.')
    const from=r.cursor,to=Math.min(r.messages.length,from+roomBatch)
    roomCheck(from<to,'아직 정리하지 않은 대화가 없어요.')
    const sheet=tools.read(p.sheet??c.draft)
    const state=snapshot(c,tools,sheet,focus)
    // GM-decided groups open only when the GM actually spoke in this batch.
    const scope=reflectionScope(c,tools,sheet,r.messages.slice(from,to).some(m=>m.role==='gm'),focus)
    const latest={...context,speaker:'helper',current:{...state,...(tools.start?{starting:tools.start.lines(state.sheet)}:{})},
      editable:scope,unavailable:Object.fromEntries(tools.rule.unique.map(k=>[k,c.friend?[c.friend[k]]:[]])),
      ...(c.legacy?.draft?{retiredNotes:Object.fromEntries(c.legacy.draft)}:{}),
      messages:r.messages.slice(from,to).map(plain)}
    const answer=await model('reflect',null,latest,data=>parseReflection(data,c,tools,state,scope,r.messages.slice(from,to),focus))
    const base={}
    const assumed={}
    for(const x of answer.changes){
      base[x.target]=valueAt(state,x.target)
      const [kind,key]=splitTarget(x.target)
      if(kind==='pick')assumed[x.target]=pickContext(tools,state.sheet,key)
      if(storyTarget(x.target))assumed[x.target]=storyContext(c,focus,x.target,x.value)
    }
    const labels=Object.fromEntries(answer.changes.filter(x=>storyTarget(x.target)).map(x=>[x.target,scope.story[x.target]]))
    r.proposal={format:2,...answer,from,to,base,context:assumed,...(focus?{focus,labels}:{})}
  }
  c.rooms??={}
  c.rooms[option.id]=r
}

export const answerKeep=5
// What a model sees of a message: who said it and the answer now shown.
// Answers set aside with 다시 받기 stay in storage only.
const plain=m=>({role:m.role,text:m.text,...(m.preparing?{preparing:m.preparing}:{})})
// Editing a room never touches what was already reflected: those messages
// only live on as the room's summary. Deleting one keeps the cursor aligned.
function editMessages(r,p){
  const i=p.index
  roomCheck(Number.isInteger(i)&&i>=0&&i<r.messages.length,'메시지를 찾지 못했어요.')
  if(p.type==='deleteMessage'){
    r.messages.splice(i,1)
    if(i<r.cursor)r.cursor--
    return
  }
  // Answers rotate: the shown one goes to the back, so repeated presses cycle.
  // A reflected answer is part of the room's summary and stays as it is.
  roomCheck(i>=r.cursor,'이미 반영한 답변은 바꿀 수 없어요.')
  const m=r.messages[i]
  roomCheck(i===r.messages.length-1&&m.role!=='me'&&m.alts?.length,'고를 수 있는 이전 답변이 없어요.')
  const [text,...rest]=m.alts
  m.alts=[...rest,m.text]
  m.text=text
}

async function roomApply(c,p,r,option,tools){
  const candidate=r.proposal
  roomCheck(candidate,'먼저 이 방의 대화를 정리해 주세요.')
  const fields=p.fields
  roomCheck(Array.isArray(fields)&&new Set(fields).size===fields.length&&
    fields.every(t=>candidate.changes.some(x=>x.target===t)),'제안에 있는 항목만 선택해 주세요.')
  const confirmed=p.confirmed??[]
  roomCheck(Array.isArray(confirmed)&&confirmed.every(t=>fields.includes(t)),'확인한 항목을 다시 골라 주세요.')
  const sheet=tools.read(p.sheet??c.draft)
  const view=previewReflection(c,tools,sheet,candidate,fields,confirmed)
  roomCheck(!view.error,view.error)
  roomCheck((p.seen===undefined&&!view.result.updates)||p.seen===previewKey(view),'미리보기 이후 바뀐 내용이 있어요. 새 미리보기를 확인한 뒤 다시 눌러 주세요.')
  const labelFor=t=>view.changes.find(x=>x.target===t)?.label||candidate.labels?.[t]||targetLabel(tools,t)
  const chosen=candidate.changes.filter(x=>fields.includes(x.target))
  if(chosen.length){
    const {state}=view.result
    const added=view.result.updates?saveStory(c,candidate.focus,view.result.updates):null
    if(added)clearChecks(c,chosen.map(x=>x.target))
    if(!same(state.options,c.build.options))c.build=buildSheet(c.build.ruleId,state.options)
    if(!same(state.plan,publicPlan(c)))c.plan=state.plan
    // The sheet is saved only when a sheet or pick change was chosen. A
    // campaign or variant change leaves the draft, status and version alone.
    if(chosen.some(x=>['sheet','pick'].includes(splitTarget(x.target)[0]))){
      const next={...sheet,...state.sheet}
      if(!state.sheet.picks)delete next.picks
      await tools.save(tools.read(next))
    }
    const at=Date.now()
    const entries=chosen.map(x=>{
      const id=x.target.startsWith('scenario.new.')&&added?.get(x.target.slice('scenario.'.length))
      const target=id?'scenario.'+id:x.target
      const value=x.target.endsWith('.materials')?x.value.map(ref=>added.get(ref)||ref):x.value
      return {target,label:labelFor(x.target),value,reason:x.reason,at,version:c.version,
        ...(storyTarget(x.target)?{focus:candidate.focus}:{})}
    })
    r.lastApplied=[...(r.lastApplied||[]),...entries].slice(-40)
    const labels=chosen.map(x=>labelFor(x.target)).join(', ')
    c.log.push({text:option.label+' · 대화 반영 · '+labels,kind:'contribution',at,version:c.version})
    const sheetHelp=chosen.filter(x=>/^(sheet|pick)\./.test(x.target))
    if(option.id==='friend'&&sheetHelp.length)c.lastHelp=sheetHelp.map(x=>labelFor(x.target)).join(', ')
  }
  const when=Date.now()
  const skipped=[...(candidate.held||[]).map(target=>({target,why:'GM이 정한 발언을 찾지 못해 제안에서 뺌'})),
    ...candidate.changes.filter(x=>!fields.includes(x.target)).map(x=>({target:x.target,why:'사용자가 반영하지 않음'}))]
  r.notAdopted=[...(r.notAdopted||[]).filter(e=>!chosen.some(x=>x.target===e.target)&&!skipped.some(x=>x.target===e.target)),
    ...skipped.map(x=>({...x,label:labelFor(x.target),at:when}))].slice(-20)
  if(!r.notAdopted.length)delete r.notAdopted
  r.summary=candidate.summary
  r.cursor=candidate.to
  delete r.proposal
  c.rooms[option.id]=r
  return chosen.length>0
}

export function updatePreparation(c,tools){
  if(!['제출','보완 요청','승인'].includes(c.status))return
  const sheet=tools.visible(c.draft)
  const lines=[c.me.name+'의 PC · '+sheet.name+(sheet.job?' ('+sheet.job+')':''),tools.rule.name+(tools.changes.length?' · '+tools.changes.join(' / '):'')]
  for(const [key,label] of Object.entries(tools.editable)){
    if(['name','job'].includes(key)||tools.scores.keys.includes(key))continue
    if(sheet[key])lines.push(label+' · '+sheet[key])
  }
  if(tools.scores.keys.length)lines.push(tools.scores.keys.map(k=>tools.labels[k]+' '+sheet[k]).join(' / '))
  const computed=tools.derived(sheet)
  if(computed.length)lines.push(computed.map(x=>x.label+' '+x.value).join(' / '))
  if(tools.start)for(const [key,value] of tools.start.lines(sheet))lines.push(key+' · '+value)
  c.preparation={session:1,version:c.version,status:c.status,summary:lines.join('\n')}
}
