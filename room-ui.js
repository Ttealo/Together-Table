import {storyTarget,focusLabel,openFocus,firstFocus} from './scenario.js'
import {storyDocument} from './scenario-ui.js'
import {buildPicker} from './sheet-ui.js'
import {versionPanel} from './version-ui.js'
import {houseOptions} from './packs.js'
import {roomBatch,roomOptions,planLabels,canChangeRules,blankForBuild,previewReflection,previewKey,targetLabel} from './rooms.js'

// The room sits beside one document view. One
// reflection covers both; the review shows every change and its result.
export function roomDesk(c,kit,state,cols,main,side,read,ui){
  const {el,button,field,send,render,confirm}=ui
  const rooms=roomOptions(c)
  const room=rooms.find(x=>x.id===state.room)||rooms[0]
  const id=state.room=room.id
  const r=c.rooms?.[id]||{messages:[],cursor:0}
  const showPlan=state.doc==='plan',showStory=state.doc==='story'
  if(showStory&&!openFocus(c,state.focus))state.focus=firstFocus(c)
  const focus=showStory?state.focus:undefined
  const pending=r.messages.length-r.cursor
  const pick=r.proposal
  const offset=r.trimmed||0
  const controls=el('div',null,'tt-choose-doc')
  function switchDoc(value){state.doc=value;state.document=true;render()}
  button(controls,'내 시트',()=>switchDoc('sheet'),!showPlan&&!showStory)
  button(controls,'캠페인·룰',()=>switchDoc('plan'),showPlan)
  button(controls,'시나리오',()=>switchDoc('story'),showStory)
  const planState=showStory?storyDocument(c,state,side,ui):showPlan?planDocument(c,kit,state,side,!!pick,ui):null
  side.prepend(controls)
  const names={me:c.me.name,gm:c.gm.name,friend:c.player?.name,helper:'AI 도우미'}
  const local=state.forms[id]??={speaker:room.speakers[0],text:''}
  // Editing a sent message happens only on screen until 보내기 succeeds.
  const editing=local.editing
  if(editing&&(r.messages[editing.index]?.text!==editing.text||editing.index<r.cursor)){
    local.text=editing.saved;delete local.editing
  }
  const rail=el('div',null,'tt-rail'),tabs=el('div',null,'tt-mobile-tabs')
  cols.classList.add('tt-desk')
  cols.prepend(rail)
  function pane(doc){
    state.document=doc
    cols.classList.toggle('tt-document',!!doc)
    for(const [i,b] of [...tabs.children].entries())b.classList.toggle('on',!!i===!!doc)
  }
  rail.append(el('strong','준비 대화'))
  const live=c.sessions?.find(s=>s.status==='live')
  if(live)button(rail,focusLabel(c,live.id)+' 진행으로 돌아가기',()=>{delete state.prep;render()},true)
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
  button(tabs,pick?'반영 검토':showStory?focusLabel(c,focus)+' 원고':showPlan?'캠페인·룰':'내 시트 · '+c.status,()=>pane(true))
  pane(state.document)
  const meta=el('div',null,'tt-meta')
  meta.append(el('small','연결된 자료'),el('strong','내 시트 v'+c.version+' · 캠페인'),el('p',kit.rule.name))
  if(kit.changes.length)meta.append(el('small','모임 변형'),el('p',kit.changes.join('\n')))
  if(c.rules)meta.append(el('small','제작 조건'),el('p',c.rules))
  if(c.preparation)meta.append(el('small','1회차 준비 기억'),el('p','시트 v'+c.preparation.version+' · '+c.preparation.status))
  rail.append(choices,tabs,meta)
  const chat=el('section',null,'tt-chat'),head=el('div',null,'tt-room-head')
  if(focus)head.append(el('span',focusLabel(c,focus)+' 준비','tt-badge'))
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
    const line=el('div',null,'tt-message'+(m.role==='me'?' tt-mine':'')+(local.editing&&i>=local.editing.index?' tt-replacing':''))
    line.append(el('small',names[m.role]+(m.preparing?' · '+m.preparing:'')),el('p',m.text))
    feed.append(line)
    if(pick)continue
    const tools=el('div',null,'tt-message-tools')
    line.append(tools)
    const last=i===r.messages.length-1
    if(last&&m.role!=='me'&&i>=r.cursor&&r.messages[i-1]?.role==='me')
      button(tools,'다시 받기',()=>send('regenerate',{room:id,focus})).title='새 답변에 성공하면 바꿔요. 이전 답변은 남아요. 최대 2회 호출.'
    if(last&&i>=r.cursor&&m.alts?.length)button(tools,'다른 답변 '+(m.alts.length+1)+'개 중 넘기기',()=>send('pickAnswer',{room:id,index:i}))
    if(m.role==='me'&&i>=r.cursor&&!local.editing)button(tools,'고쳐 보내기',()=>{
      local.editing={index:i,text:m.text,saved:local.text}
      local.text=m.text
      render()
    }).title='입력창에서 고친 뒤 보내면 이 메시지부터 뒤의 대화를 새 대화로 바꿔요.'
    confirm(tools,'지우기',i<r.cursor?'이미 반영한 내용은 시트와 기억 요약에 그대로 남아요.':'이 메시지만 지워요.',
      ()=>send('deleteMessage',{room:id,index:i}))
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
    const edit=local.editing
    const post=()=>{if(input.value.trim())send('talk',{room:id,focus,speaker:local.speaker,text:input.value,
      ...(edit?{replaceFrom:edit.index,replaceText:edit.text}:{})})}
    const submit=button(actions,'보내기',post,true)
    input.oninput()
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();post()}
    }
    actions.prepend(input)
    if(edit){
      const banner=el('div',null,'tt-editing')
      banner.append(el('small','고쳐 보내는 중 · 이 메시지부터 대화 '+(r.messages.length-edit.index)+'개를 새 대화로 바꿔요. 보내서 답을 받기 전에는 아무것도 지워지지 않아요.'))
      button(banner,'고치기 취소',()=>{local.text=edit.saved;delete local.editing;render()})
      compose.append(banner)
    }
    compose.append(row,actions)
    const foot=el('div',null,'tt-reflect')
    foot.append(el('small','미반영 대화 '+pending+'개'+(pending>roomBatch?' · 앞에서 '+roomBatch+'개씩':'')))
    const trigger=button(foot,'지금까지 대화 반영',()=>send('reflect',{room:id,focus,sheet:kit.visible(read())}))
    // An unsaved campaign edit blocks reflection whichever document is shown.
    const hint=el('small')
    const refresh=()=>{
      trigger.disabled=!pending||!!state.planDraft||!!state.storyDraft
      hint.textContent=state.planDraft?'저장하지 않은 캠페인 편집이 있어요. 캠페인·룰에서 저장하거나 취소해 주세요.':
        state.storyDraft?'시나리오에서 공개 원고를 저장하거나 취소해 주세요.':
        focus?focusLabel(c,focus)+' 공개 원고와 시트·캠페인을 함께 정리해요. 최대 2회 호출.':
        '시트·직업 선택·캠페인·룰 변형을 한 번에 정리해요. 공개 칸만 보내요. 최대 2회 호출.'
    }
    if(planState)planState.update=refresh
    refresh()
    compose.append(foot,hint)
  }
  chat.append(head,feed,compose)
  main.append(chat)
  feed.scrollTop=feed.scrollHeight
  if(pick){
    const review=reflectionReview(c,kit,r,pick,id,read,ui,state)
    controls.after(review)
    if(planState){const before=planState.update;planState.update=()=>{before?.();review.refresh()}}
  }
}

function reflectionReview(c,kit,r,pick,room,read,{el,button,send,watchSheet},state){
  const review=el('section',null,'tt-reflection')
  const offset=r.trimmed||0
  review.append(el('h3','대화 반영 · '+(offset+pick.from+1)+'~'+(offset+pick.to)+'번째'),el('p',pick.summary))
  if(!pick.changes.length)review.append(el('p','바꿀 내용은 없었어요. 반영하면 이 구간의 요약만 남겨요.'))
  if(pick.held?.length)review.append(el('small','GM이 정한 발언을 찾지 못해 제안에서 뺐어요 · '+pick.held.map(t=>targetLabel(kit,t)).join(', '),'tt-warning'))
  const boxes=[],sure=[]
  const sheet=read()
  const first=previewReflection(c,kit,sheet,pick,pick.changes.map(x=>x.target))
  for(const item of pick.changes){
    const box=el('input'),label=el('label',null,'tt-check')
    const row=first.changes.find(x=>x.target===item.target)
    box.type='checkbox';box.value=item.target;box.checked=true
    label.append(box,el('strong',row.label))
    const diff=el('div',null,'tt-proposal')
    if(storyTarget(item.target))label.append(el('small','모임 공개'))
    diff.append(label,el('small','지금'),el('p',row.before),el('small','바꿀 내용'),el('p',row.after),el('small',item.reason))
    // GM-decided values: show the GM's words and ask for a check of its own.
    if(item.decidedBy==='gm'){
      const check=el('input'),line=el('label',null,'tt-check')
      check.type='checkbox';check.value=item.target
      line.append(check,el('span','GM이 이 값으로 정한 게 맞아요'))
      // The whole message, with the quoted part marked: a cut quote can read
      // as approval when the GM went on to refuse or postpone.
      diff.append(el('small',item.said?.length?'GM 발언 전체 · 인용한 부분 표시':'GM 발언 · 인용'))
      for(const text of item.said||['“'+item.quote+'”']){
        const p=el('p'),parts=text.split(item.quote)
        parts.forEach((part,i)=>{
          p.append(part)
          if(i<parts.length-1)p.append(el('mark',item.quote))
        })
        diff.append(p)
      }
      diff.append(line)
      sure.push(check)
    }
    review.append(diff)
    boxes.push(box)
  }
  const confirmed=()=>sure.filter(n=>n.checked).map(n=>n.value)
  const result=el('div',null,'tt-preview')
  result.setAttribute('aria-live','polite')
  review.append(result)
  let seen=''
  const apply=button(review,'선택 반영 후 저장',()=>{
    const fields=boxes.filter(n=>n.checked).map(n=>n.value)
    send('applyReflection',{room,sheet:read(),fields,confirmed:confirmed().filter(t=>fields.includes(t)),seen})
  },true)
  // Redrawn on every check and every sheet edit on this screen, so what is
  // shown is what will be saved.
  function update(){
    const fields=boxes.filter(n=>n.checked).map(n=>n.value)
    const view=previewReflection(c,kit,read(),pick,fields,confirmed())
    seen=previewKey(view)
    // A campaign draft holds the whole variant list: applying a plan or
    // variant change now would be undone when that draft is saved.
    const blocked=state.planDraft&&fields.some(t=>/^(plan|option)\./.test(t))
    if(state.storyDraft&&fields.some(storyTarget)&&!view.error)view.error='시나리오에서 편집 중인 원고를 먼저 저장하거나 취소해 주세요.'
    if(blocked&&!view.error)view.error='저장하지 않은 캠페인·룰 편집이 있어요. 캠페인·룰에서 저장하거나 취소한 뒤 반영하거나, 캠페인·룰 항목의 체크를 풀어 주세요.'
    result.replaceChildren(el('strong',fields.length?'반영하면 이렇게 바뀌어요':'요약만 반영해요'))
    if(view.error){
      result.append(el('p',view.error,'tt-warning'))
    }else{
      const groups={sheet:[],plan:[],story:[]}
      for(const x of view.changes)(storyTarget(x.target)?groups.story:x.target.startsWith('plan.')||x.target.startsWith('option.')?groups.plan:groups.sheet)
        .push(x.label+' · '+x.before+' → '+x.after)
      if(groups.sheet.length)result.append(el('small','내 시트 · 초안으로 저장'),el('p',groups.sheet.join('\n')))
      if(groups.plan.length)result.append(el('small','캠페인·룰 · 모임 전체에 공개'),el('p',groups.plan.join('\n')))
      if(groups.story.length)result.append(el('small','시나리오 · 모임 전체에 공개'),el('p',groups.story.join('\n')))
      if(view.stats.length)result.append(el('small','다시 계산되는 값'),el('p',view.stats.join('\n')))
      for(const effect of view.effects)result.append(el('p',effect,'tt-warning'))
      if(groups.sheet.length){
        // The sheet is saved as shown on screen, so name the other edits too.
        const local=read(),saved=kit.read(c.draft||{})
        const changed=new Set(view.changes.map(x=>x.target.split('.')[1]))
        const other=Object.keys(kit.labels).filter(k=>!changed.has(k)&&(local[k]??'')!==(saved[k]??'')).map(k=>kit.labels[k])
        if(!fields.some(t=>t.startsWith('pick.'))&&JSON.stringify(local.picks||{})!==JSON.stringify(saved.picks||{}))other.push('직업 선택')
        if(other.length)result.append(el('small','화면에서 고친 다른 칸도 함께 저장해요 · '+other.join(', ')))
        if(c.status!=='작성 중')result.append(el('small','제출·승인된 시트는 새 판 초안이 되고, 다시 제출해 검수받아야 해요.'))
      }else if(fields.length)result.append(el('small','내 시트는 바뀌지 않아요. 저장하지 않은 시트 편집도 화면에 그대로 남아요.'))
    }
    apply.disabled=!!view.error
    apply.textContent=fields.length?'선택 반영 후 저장':'요약만 반영'
  }
  for(const box of [...boxes,...sure])box.onchange=update
  update()
  review.refresh=update
  watchSheet?.(update)
  button(review,'제안 다시 받기',()=>send('reflect',{room,again:true,sheet:kit.visible(read())})).title=
    '새 제안이 검사를 통과한 뒤에만 바꿔요. 최대 2회 호출.'
  button(review,'제안 버리기',()=>send('discardReflection',{room}))
  if(pick.to<r.messages.length)review.append(el('small','다음에 정리할 대화 '+(r.messages.length-pick.to)+'개'))
  return review
}

function planDocument(c,kit,state,side,pending,ui){
  const {el,field,button,send,render,hasLocalSheet}=ui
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
    const input=field(s,label,draft?.plan?.[k]??c.plan?.[k]??'',null,true)
    input.dataset.plan=k
    input.maxLength=1200
    input.disabled=pending
    input.oninput=change
    inputs[k]=input
  }
  s.append(el('small','메모에 쓴 룰은 GM과 직접 확인해요. 체크한 변형만 자동 계산에 반영돼요.'))
  const status=el('small',null,'tt-review-note')
  s.append(status)
  // The draft keeps only the fields edited here, with the value each had
  // then. Saved values that changed meanwhile (a reflection) stay unless
  // the same field was edited; that clash is shown before saving.
  const clashes=Object.keys(draft?.plan||{}).filter(k=>(draft.base?.[k]??'')!==(c.plan?.[k]??''))
  if(clashes.length)s.append(el('p','편집하는 동안 저장된 값도 바뀐 칸 · '+clashes.map(k=>planLabels[k]).join(', ')+
    '\n저장하면 지금 입력한 내용으로 덮어써요. 저장된 값을 보려면 편집 취소를 누르세요.','tt-warning'))
  const save=button(s,'캠페인 저장',()=>send('editPlan',{plan:state.planDraft.plan,
    ...(state.planDraft.changes?{changes:state.planDraft.changes}:{})}),true)
  const discard=button(s,'편집 취소',()=>{delete state.planDraft;render()})
  versionPanel(s,c,'plan',kit,ui,{warning:'저장하지 않은 캠페인 편집은 사라져요.',
    blocked:pending?'검토 중인 반영 제안을 먼저 처리해 주세요.':''})
  function sync(){
    status.textContent=pending?'검토 중인 반영 제안을 먼저 처리해 주세요.':local.dirty?'편집 중 · 대화를 반영하기 전에 저장해 주세요.':''
    save.disabled=pending||!local.dirty
    if(swap)swap.disabled=local.dirty
    discard.hidden=!local.dirty
    local.update?.()
  }
  function change(){
    const base={...(state.planDraft?.base||{})},plan={}
    for(const [k,n] of Object.entries(inputs)){
      const was=k in base?base[k]:c.plan?.[k]??''
      if(n.value!==was||k in (state.planDraft?.plan||{})){plan[k]=n.value;base[k]=was}
    }
    const changes=ruleControls.filter(n=>n.checked).map(n=>n.value)
    const optionsChanged=mutable&&JSON.stringify([...changes].sort())!==JSON.stringify([...c.build.options].sort())
    if(!Object.keys(plan).length&&!optionsChanged)delete state.planDraft
    else state.planDraft={plan,base,...(optionsChanged?{changes}:{})}
    local.dirty=!!state.planDraft
    sync()
  }
  sync()
  return local
}
