import {roomBatch,roomOptions} from './rooms.js'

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
