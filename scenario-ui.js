import {storyFields,storyView,partKinds,focusLabel} from './scenario.js'

export const scenarioCss=`
.tt-table .tt-choose-doc{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px}
.tt-table .tt-choose-doc button{margin:0;flex:1 0 auto}
.tt-table .tt-story-head{display:flex;align-items:end;gap:8px}
.tt-table .tt-story-head label{flex:1;margin:0}
.tt-table .tt-story .tt-line{border-top:1px solid #41574e;margin-top:13px;padding-top:9px}
.tt-table .tt-story .tt-caption{display:flex;justify-content:space-between;align-items:center;gap:6px}
.tt-table .tt-caption .tt-check{background:transparent;padding:2px;margin:0}
.tt-table .tt-story .tt-caption strong{color:#f4ce89;font-size:14px}
.tt-table .tt-story textarea{min-height:72px}
.tt-table .tt-story textarea:read-only{border-style:dashed;color:#bdccbf}
.tt-table .tt-story .tt-lead{font-size:14px;padding:9px 12px;border-left:2px solid #8fba99;background:#162e26;margin:10px 0}
.tt-table .tt-story .tt-gm{padding:12px;border:1px solid #796545;border-radius:9px;background:#242d24}
.tt-table .tt-story .tt-gm textarea{min-height:145px}
`

// Public inputs keep just the changed fields across page/room renders. The
// separate GM editor is never collected by a public save or reflection.
export function storyDocument(c,state,side,{el,field,button,send,render,confirm}){
  const {sessions,scenario}=c.sessions?c:storyView(c)
  const focus=state.focus??='s01'
  const session=sessions.find(s=>s.id===focus)
  const fields=storyFields(c,focus)
  const box=el('section',null,'tt-story')
  side.append(box)
  const head=el('div',null,'tt-story-head')
  box.append(head)
  const select=field(head,'준비할 범위',focus,[['adventure','모험 전체'],...sessions.filter(s=>s.status==='draft').map(s=>[s.id,s.number+'회차 초안'])])
  select.dataset.focus='story'
  select.onchange=()=>{state.focus=select.value;render()}
  const add=button(head,'회차 추가',()=>send('addSession'))
  const title=focusLabel(c,focus)
  if(c.plan?.premise||c.plan?.opening){
    const lead=el('div',null,'tt-lead')
    lead.append(el('small','캠페인 · 모임 전체 공개'),el('p',c.plan.premise||c.plan.opening))
    box.append(lead)
  }else box.append(el('small','모임 전체에 공개돼요. 첫 장면이나 질문부터 적어 보세요.'))
  const edits=new Map((state.storyDraft?.changes||[]).map(x=>[x.target,x]))
  let friendSeat=state.storyDraft?.friendSeat
  const blank=Object.keys(fields).find(t=>t.startsWith('scenario.new.')&&edits.has(t))
  const local={}
  function update(target,value,locked,force=false){
    const f=fields[target],old=edits.get(target)
    const base=old?.base??f.value,wasLocked=old?.wasLocked??f.locked
    if(!force&&JSON.stringify(value)===JSON.stringify(base)&&locked===wasLocked)edits.delete(target)
    else edits.set(target,{target,value,locked,base,wasLocked})
    track()
  }
  function track(){
    if(edits.size||friendSeat!==undefined)state.storyDraft={focus,changes:[...edits.values()],friendSeat}
    else delete state.storyDraft
    sync()
  }
  function checkRow(parent,name,checked){
    const row=el('label',null,'tt-check'),check=el('input')
    check.type='checkbox';check.checked=checked
    row.append(check,el('span',name))
    parent.append(row)
    return check
  }
  function input(parent,target,label,hint){
    const f=fields[target],edit=edits.get(target)
    const line=el('div',null,'tt-line'),bar=el('div',null,'tt-caption')
    bar.append(el('strong',label))
    const locked=checkRow(bar,'고정',edit?.locked??f.locked)
    locked.setAttribute('aria-label',label+' 고정')
    const n=el('textarea')
    n.setAttribute('aria-label',label)
    n.value=edit?.value??f.value
    n.dataset.story=target
    n.placeholder=hint;n.maxLength=1200;n.rows=2
    n.readOnly=f.locked
    const change=()=>update(target,n.value,locked.checked)
    n.oninput=change;locked.onchange=change
    line.append(bar,n)
    if(f.locked)line.append(el('small','먼저 고정을 풀고 저장하면 수정할 수 있어요.'))
    parent.append(line)
  }

  if(session){
    const prefix='session.'+focus+'.'
    input(box,prefix+'opening','첫 장면',c.plan?.opening||'지금 PC들 눈앞에 무엇이 보이나요?')
    input(box,prefix+'firstQuestion','첫 질문','이 자리에서 누구에게 무엇을 물어볼까요?')
    const material=el('div',null,'tt-line')
    box.append(material)
    material.append(el('h4','챙겨 갈 재료'))
    if(!scenario.parts.length){
      material.append(el('small','모험 전체에서 인물이나 단서를 적어 두면 여기서 골라 쓸 수 있어요.'))
    }else{
      const t=prefix+'materials',f=fields[t],edit=edits.get(t)
      const list=edit?.value??f.value
      const checks=[],stale=session.links.filter(l=>scenario.parts.some(p=>p.id===l.id&&p.rev!==l.rev))
      let renew=!!edit
      for(const part of scenario.parts){
        const n=checkRow(material,partKinds[part.kind]+' · '+part.text,list.includes(part.id))
        n.value=part.id;n.disabled=f.locked
        checks.push(n)
        if(stale.some(l=>l.id===part.id))material.append(el('small','연결한 뒤 바뀐 원고예요. 이번 회차에도 쓸지 확인해 주세요.','tt-warning'))
      }
      const lock=checkRow(material,'재료 목록 고정',edit?.locked??f.locked)
      const change=()=>update(t,checks.filter(n=>n.checked).map(n=>n.value),lock.checked,renew&&!!stale.length)
      for(const n of [...checks,lock])n.onchange=change
      if(stale.length&&!f.locked)button(material,'바뀐 재료 확인',()=>{renew=true;change()})
    }
    box.append(el('small',c.approved?'내 PC · '+c.approved.name:'시트 승인 전에도 회차를 준비할 수 있어요.'))
    if(c.player){
      const invited=session.seats.includes('friend')
      const join=checkRow(box,c.player.name+'의 PC도 참여'+(c.friend?' · '+c.friend.name:''),friendSeat??invited)
      join.dataset.seat='friend'
      join.onchange=()=>{friendSeat=join.checked===invited?undefined:join.checked;track()}
    }
  }else{
    box.append(el('small','공개 원고를 부분별로 작성해요. 열린 질문은 답을 정하지 않고 남겨 두세요.'))
    for(const p of scenario.parts)input(box,'scenario.'+p.id,fields['scenario.'+p.id].label+' · '+p.rev+'판','모험에 쓸 공개 재료')
    const entry=el('div',null,'tt-line')
    box.append(entry)
    const kind=field(entry,'새 재료',blank?.slice('scenario.new.'.length)||'intro',Object.entries(partKinds))
    kind.dataset.kind='part'
    const target=()=> 'scenario.new.'+kind.value
    const text=field(entry,'내용',edits.get(target())?.value||'',null,true)
    text.placeholder='같은 막배가 두 번 나루에 닿았다.'
    text.maxLength=1200;text.dataset.part='new'
    const lock=checkRow(entry,'새 재료 고정',edits.get(target())?.locked||false)
    let key=target()
    const change=()=>{
      edits.delete(key);key=target()
      update(key,text.value,!!text.value.trim()&&lock.checked)
    }
    kind.onchange=text.oninput=lock.onchange=change
  }
  const status=el('small',null,'tt-review-note')
  const actions=el('div',null,'tt-actions')
  box.append(status,actions)
  const save=button(actions,'원고 저장',()=>send('editStory',state.storyDraft),true)
  const discard=button(actions,'원고 편집 취소',()=>{delete state.storyDraft;render()})

  const drawer=el('div',null,'tt-line tt-gm')
  const ready=session?session.gmReady:scenario.gmReady
  drawer.append(el('h4','GM 원고 · '+(ready?'준비됨':'비공개')))
  box.append(drawer)
  const notes=state.notes??=new Map()
  const note=notes.get(focus)
  let generate
  if(note){
    const n=field(drawer,title+' · 편집자만 열람',note.text,null,true)
    n.maxLength=3000;n.dataset.gm='note'
    n.placeholder='숨은 이유, 상황이 달라질 조건과 가능한 반응'
    const write=button(drawer,'GM 원고 저장',()=>send('saveGmNote',{focus,noteRev:note.rev,text:n.value}),true)
    n.oninput=()=>{note.text=n.value;write.disabled=!n.value.trim()}
    n.oninput()
    const close=()=>{notes.delete(focus);render()}
    confirm(drawer,'원고 닫기','저장하지 않은 비공개 편집은 사라져요.',close)
  }else{
    drawer.append(el('small','내용을 열면 반전을 알 수 있어요. PC와 준비방 대화에는 공개되지 않아요.'))
    if(ready)button(drawer,'내용 보기',()=>send('readGmNote',{focus}))
    else{
      generate=button(drawer,'GM에게 빈칸 맡기기',()=>send('gmPrep',{focus}))
      button(drawer,'직접 쓰기',()=>{notes.set(focus,{rev:0,text:''});render()})
      drawer.append(el('small','저장한 자료와 모험 전체의 GM 원고를 참고해요. 최대 2회 호출.'))
    }
  }
  function sync(){
    const dirty=!!state.storyDraft
    select.disabled=add.disabled=dirty
    save.disabled=!dirty;discard.hidden=!dirty
    status.textContent=dirty?'다른 회차로 가거나 대화를 반영하기 전에 원고를 저장하거나 취소해 주세요.':''
    if(generate)generate.disabled=dirty||!!state.planDraft
    local.update?.()
  }
  sync()
  return local
}
