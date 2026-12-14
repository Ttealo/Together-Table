import {planLabels,canChangeRules,blankForBuild} from './planning.js'
import {buildPicker} from './sheet-ui.js'
import {houseOptions} from './packs.js'
import {roomBatch,roomOptions} from './rooms.js'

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
    if(!planning&&kit.start&&pick.base.picks&&oldValue!==newValue&&['job','race'].includes(item.field)){
      diff.append(el('small',item.field==='job'?'직업을 바꾸면 이전 직업의 선택과 장비가 초기화돼요.':'새 종족으로 유지할 수 없는 선택은 해제돼요.','tt-warning'))
    }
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
