import {buildPicker} from './sheet-ui.js'
import {houseOptions} from './packs.js'
import {roomBatch,roomOptions,planLabels,canChangeRules,blankForBuild,previewReflection} from './rooms.js'

// The room sits beside one document view (my sheet or the campaign). One
// reflection covers both; the review shows every change and its result.
export function roomDesk(c,kit,state,cols,main,side,read,ui){
  const {el,button,field,send,render}=ui
  const rooms=roomOptions(c)
  const room=rooms.find(x=>x.id===state.room)||rooms[0]
  const id=state.room=room.id
  const r=c.rooms?.[id]||{messages:[],cursor:0}
  const showPlan=state.doc==='plan'
  const pending=r.messages.length-r.cursor
  const pick=r.proposal
  const offset=r.trimmed||0
  const controls=el('div',null,'tt-choose-doc')
  function switchDoc(value){state.doc=value;state.document=true;render()}
  button(controls,'내 시트',()=>switchDoc('sheet'),!showPlan)
  button(controls,'캠페인·룰',()=>switchDoc('plan'),showPlan)
  const planState=showPlan?planDocument(c,kit,state,side,!!pick,ui):null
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
    if(row?.proposal)b.dataset.hint='검토'
    else if(row?.messages.length>(row?.cursor||0))b.dataset.hint=String(row.messages.length-row.cursor)
  }
  button(tabs,'대화',()=>pane(false))
  button(tabs,pick?'반영 검토':showPlan?'캠페인·룰':'내 시트 · '+c.status,()=>pane(true))
  pane(state.document)
  const meta=el('div',null,'tt-meta')
  meta.append(el('small','연결된 자료'),el('strong','내 시트 v'+c.version+' · 캠페인'),el('p',kit.rule.name))
  if(kit.changes.length)meta.append(el('small','모임 변형'),el('p',kit.changes.join('\n')))
  if(c.rules)meta.append(el('small','제작 조건'),el('p',c.rules))
  if(c.preparation)meta.append(el('small','1회차 준비 기억'),el('p','시트 v'+c.preparation.version+' · '+c.preparation.status))
  rail.append(choices,tabs,meta)
  const chat=el('section',null,'tt-chat'),head=el('div',null,'tt-room-head')
  head.append(el('h3',room.label),el('small',[names.me,...room.speakers.map(role=>names[role])].join(' · ')))
  const feed=el('div',null,'tt-feed')
  feed.setAttribute('role','log')
  feed.setAttribute('aria-label',room.label+' 대화')
  if(r.summary||r.lastApplied?.length){
    const memory=el('details',null,'tt-memory')
    memory.append(el('summary','이 방의 기억 · '+(offset+r.cursor)+'개 반영'))
    if(r.summary)memory.append(el('p',r.summary))
    for(const item of (r.lastApplied||[]).slice(-8))memory.append(el('small','v'+item.version+' · '+item.label),el('p',item.reason))
    feed.append(memory)
  }
  if(offset)feed.append(el('small','오래전에 반영한 대화 '+offset+'개는 기억 요약으로만 남아 있어요.','tt-divider'))
  if(!r.messages.length){
    const empty=el('div',null,'tt-empty')
    empty.append(el('strong','어떤 모험을 해 볼까요?'),
      el('p',id==='helper'?'배경이나 인연, 룰 변형을 의논해 보세요.\n도우미는 캐릭터를 연기하지 않아요.':
        '“이번엔 어떤 캠페인을 해 볼까?”\n이야기 소재, 룰, 내 캐릭터까지 한꺼번에 의논해도 좋아요.'),
      el('small','대화는 이 방에만 남아요. 반영할 때 시트와 캠페인에 어떻게 바뀌는지 먼저 보여 드려요.'))
    feed.append(empty)
  }
  for(const [i,m] of r.messages.entries()){
    if(r.cursor&&i===r.cursor)feed.append(el('small','여기부터 미반영 대화','tt-divider'))
    const line=el('div',null,'tt-message'+(m.role==='me'?' tt-mine':''))
    line.append(el('small',names[m.role]),el('p',m.text))
    feed.append(line)
  }
  if(!pick&&r.messages.length>=2&&r.cursor<=r.messages.length-2){
    const regen=button(feed,'답변 다시 받기',()=>send('regenerate',{room:id}))
    regen.classList.add('tt-small-btn')
    regen.title='새 답변에 성공하면 직전 답변을 교체해요. 최대 2회 호출.'
  }
  const compose=el('div',null,'tt-compose')
  if(pick){
    compose.append(el('small','반영할 내용을 고르거나 버린 뒤 대화를 이어 갈 수 있어요.'))
    button(compose,'반영 검토하기',()=>{pane(true);side.scrollTop=0},true)
  }else{
    const row=el('div',null,'tt-recipient')
    if(room.speakers.length>1){
      const select=field(row,'답할 사람',local.speaker,room.speakers.map(role=>[role,names[role]+(role==='gm'?' · GM':'')]))
      select.onchange=()=>{local.speaker=select.value}
    }else row.append(el('small',names[local.speaker]+'와 대화'))
    row.append(el('small','최근 '+roomBatch+'개와 이 방의 기억 참고 · 최대 2회 호출'))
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
    const foot=el('div',null,'tt-reflect')
    foot.append(el('small','미반영 대화 '+pending+'개'+(pending>roomBatch?' · 앞에서 '+roomBatch+'개씩':'')))
    const trigger=button(foot,'지금까지 대화 반영',()=>send('reflect',{room:id,sheet:kit.visible(read())}))
    trigger.disabled=!pending||!!planState?.dirty
    if(planState)planState.update=()=>{trigger.disabled=!pending||planState.dirty}
    compose.append(foot,el('small',planState?.dirty?'캠페인 편집을 먼저 저장하거나 취소해 주세요.':
      '시트·직업 선택·캠페인·룰 변형을 한 번에 정리해요. 공개 칸만 보내요. 최대 2회 호출.'))
  }
  chat.append(head,feed,compose)
  main.append(chat)
  feed.scrollTop=feed.scrollHeight
  if(pick)controls.after(reflectionReview(c,kit,r,pick,id,read,ui))
}

function reflectionReview(c,kit,r,pick,room,read,{el,button,send}){
  const review=el('section',null,'tt-reflection')
  const offset=r.trimmed||0
  review.append(el('h3','대화 반영 · '+(offset+pick.from+1)+'~'+(offset+pick.to)+'번째'),el('p',pick.summary))
  if(!pick.changes.length)review.append(el('p','바꿀 내용은 없었어요. 반영하면 이 구간의 요약만 남겨요.'))
  const boxes=[]
  const sheet=read()
  const first=previewReflection(c,kit,sheet,pick,pick.changes.map(x=>x.target))
  for(const item of pick.changes){
    const box=el('input'),label=el('label',null,'tt-check')
    const row=first.changes.find(x=>x.target===item.target)
    box.type='checkbox';box.value=item.target;box.checked=true
    label.append(box,el('strong',row.label))
    const diff=el('div',null,'tt-proposal')
    diff.append(label,el('small','지금'),el('p',row.before),el('small','바꿀 내용'),el('p',row.after),el('small',item.reason))
    review.append(diff)
    boxes.push(box)
  }
  const result=el('div',null,'tt-preview')
  result.setAttribute('aria-live','polite')
  review.append(result)
  const apply=button(review,'선택 반영 후 저장',()=>send('applyReflection',{
    room,sheet:read(),fields:boxes.filter(n=>n.checked).map(n=>n.value)
  }),true)
  function update(){
    const fields=boxes.filter(n=>n.checked).map(n=>n.value)
    const view=previewReflection(c,kit,read(),pick,fields)
    result.replaceChildren(el('strong',fields.length?'반영하면 이렇게 바뀌어요':'요약만 반영해요'))
    if(view.error){
      result.append(el('p',view.error,'tt-warning'))
    }else{
      const groups={sheet:[],plan:[]}
      for(const x of view.changes)(x.target.startsWith('plan.')||x.target.startsWith('option.')?groups.plan:groups.sheet)
        .push(x.label+' · '+x.before+' → '+x.after)
      if(groups.sheet.length)result.append(el('small','내 시트 · 초안으로 저장'),el('p',groups.sheet.join('\n')))
      if(groups.plan.length)result.append(el('small','캠페인·룰 · 모임 전체에 공개'),el('p',groups.plan.join('\n')))
      if(view.stats.length)result.append(el('small','다시 계산되는 값'),el('p',view.stats.join('\n')))
      for(const effect of view.effects)result.append(el('p',effect,'tt-warning'))
      if(groups.sheet.length&&c.status!=='작성 중')result.append(el('small','제출·승인된 시트는 새 판 초안이 되고, 다시 제출해 검수받아야 해요.'))
    }
    apply.disabled=!!view.error
    apply.textContent=fields.length?'선택 반영 후 저장':'요약만 반영'
  }
  for(const box of boxes)box.onchange=update
  update()
  button(review,'제안 버리기',()=>send('discardReflection',{room}))
  if(pick.to<r.messages.length)review.append(el('small','다음에 정리할 대화 '+(r.messages.length-pick.to)+'개'))
  return review
}

function planDocument(c,kit,state,side,pending,{el,field,button,send,render,hasLocalSheet}){
  const draft=state.planDraft
  const local={dirty:!!draft}
  const s=el('section',null,'tt-plan')
  side.append(s)
  s.append(el('h3','캠페인·룰 · 모임 전체 공개'),el('strong',kit.rule.name),el('small',kit.summary))
  s.append(el('p','직접 고치거나, 대화한 뒤 「지금까지 대화 반영」으로 시트와 함께 정리할 수 있어요.'))
  let swap
  if(blankForBuild(c)&&!hasLocalSheet()){
    const menu=el('details')
    menu.append(el('summary','기준 룰 다시 선택'),el('small','대화와 캠페인 메모는 유지해요. 적용하면 새 룰의 빈 시트가 열려요.'))
    const selected=buildPicker(menu,{el,field},c.build)
    swap=button(menu,'이 룰로 변경',()=>send('chooseBuild',selected()))
    s.append(menu)
  }
  const ruleControls=[],inputs={}
  const mutable=canChangeRules(c)
  const options=draft?.changes||c.build.options
  for(const o of houseOptions.filter(o=>o.base===kit.rule.id)){
    const line=el('label',null,'tt-check')
    const box=el('input')
    box.type='checkbox';box.value=o.id;box.checked=options.includes(o.id)
    box.disabled=!mutable||pending;box.onchange=change
    ruleControls.push(box)
    line.append(box,el('span',o.label));s.append(line)
  }
  if(ruleControls.length)s.append(el('small',mutable?'첫 제출이나 친구 PC 작성 전까지 바꿀 수 있어요.':'제출한 시트를 보호하기 위해 변형은 고정돼요.'))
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
    status.textContent=pending?'검토 중인 반영 제안을 먼저 처리해 주세요.':local.dirty?'편집 중 · 대화를 반영하기 전에 저장해 주세요.':''
    save.disabled=pending||!local.dirty
    if(swap)swap.disabled=local.dirty
    discard.hidden=!local.dirty
    local.update?.()
  }
  function change(){
    state.planDraft={plan:Object.fromEntries(Object.entries(inputs).map(([k,n])=>[k,n.value])),
      ...(mutable?{changes:ruleControls.filter(n=>n.checked).map(n=>n.value)}:{})}
    local.dirty=true
    sync()
  }
  sync()
  return local
}
