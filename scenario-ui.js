import {storyFields,storyView,partKinds,focusLabel,firstFocus} from './scenario.js'
import {fallenPcs} from './play.js'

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
.tt-table .tt-story .tt-fallen{margin:10px 0;padding:10px 12px;border:1px solid #8a5a4e;border-radius:9px;background:#2d2624}
.tt-table .tt-story .tt-fallen h4{margin:0 0 4px;color:#f39a8a}
.tt-table .tt-story .tt-fallen small{display:block}
`

// Public inputs keep just the changed fields across page/room renders. The
// separate GM editor is never collected by a public save or reflection.
export function storyDocument(c,state,side,{el,field,button,send,render,confirm,openPage}){
  const {sessions,scenario}=c.sessions?c:storyView(c)
  // A deleted or started session falls back to the first draft.
  if(state.focus!=='adventure'&&!sessions.some(s=>s.id===state.focus&&s.status==='draft'))state.focus=firstFocus(c)
  const focus=state.focus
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
  // What the last finished session left: its public recap and facts.
  const played=sessions.filter(s=>s.status==='closed')
  const last=played.at(-1)
  if(last){
    const past=el('details',null,'tt-lead')
    past.open=focus!=='adventure'&&!!session
    past.append(el('summary','지난 회차 · '+last.number+'회차'))
    if(last.close?.recap)past.append(el('p',last.close.recap))
    else button(past,'회고 다시 받기',()=>send('recap',{session:last.id})).title='확정한 사실은 이미 남아 있어요. 회고만 다시 정리해요.'
    if(last.play?.facts.length)past.append(el('small','확정된 사실'),el('p',last.play.facts.map(f=>'· '+f.text).join('\n')))
    box.append(past)
  }
  const edits=new Map((state.storyDraft?.changes||[]).map(x=>[x.target,x]))
  const blank=Object.keys(fields).find(t=>t.startsWith('scenario.new.')&&edits.has(t))
  const local={},removers=[]
  let generate,regenerate,starter,waiting=()=>false
  function update(target,value,locked,force=false){
    const f=fields[target],old=edits.get(target)
    const base=old?.base??f.value,wasLocked=old?.wasLocked??f.locked
    if(!force&&JSON.stringify(value)===JSON.stringify(base)&&locked===wasLocked)edits.delete(target)
    else edits.set(target,{target,value,locked,base,wasLocked})
    track()
  }
  function track(){
    if(edits.size)state.storyDraft={focus,changes:[...edits.values()]}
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
  function input(parent,target,label,hint,remove){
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
    if(f.check)line.append(el('small','다시 확인 · '+f.check+' 고쳐 저장하면 표시가 사라져요.','tt-warning'))
    if(remove)removers.push(confirm(line,'지우기','연결한 회차에서도 빠져요. 되돌릴 수 없어요.',remove))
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
      // Linked material is read as it is now; play start (stage 2) keeps the
      // text a session actually used.
      const t=prefix+'materials',f=fields[t],edit=edits.get(t)
      const list=edit?.value??f.value
      const checks=[]
      for(const part of scenario.parts){
        const n=checkRow(material,partKinds[part.kind]+' · '+part.text,list.includes(part.id))
        n.value=part.id;n.disabled=f.locked
        checks.push(n)
      }
      const change=()=>update(t,checks.filter(n=>n.checked).map(n=>n.value),f.locked)
      for(const n of checks)n.onchange=change
    }
    box.append(el('small',c.approved?'내 PC · '+c.approved.name:'시트 승인 전에도 회차를 준비할 수 있어요.'))
    // Starting freezes today's sheets, rule and manuscript for this session.
    const live=sessions.find(s=>s.status==='live')
    // Who joins is decided now, at the start, for this session only.
    let join
    if(c.player&&c.friend){
      const row=el('label',null,'tt-check');join=el('input');join.type='checkbox';join.checked=true;join.dataset.seat='friend'
      row.append(join,el('span',c.player.name+'의 PC '+c.friend.name+'도 이번 회차에 참여'));box.append(row)
    }
    // A fallen PC in this session needs a choice first; the server checks too.
    const fell=live?[]:fallenPcs(c)
    const cards=fell.map(x=>{
      const card=el('div',null,'tt-fallen')
      card.dataset.seat=x.seat
      card.append(el('h4',x.name+' · 지난 회차에 쓰러졌어요'),el('small','다음 회차를 어떻게 시작할지 골라 주세요. 시작하기 전까지 바꿀 수 있어요.'))
      const row=el('div',null,'tt-row')
      card.append(row)
      for(const [after,label] of [['rescue','구조됨'],['new','새 PC로 교체']]){
        const on=x.after===after
        const b=button(row,(on?'✓ ':'')+label,()=>{if(!on)send('afterFall',{seat:x.seat,after})})
        b.classList.toggle('on',on)
        b.setAttribute('aria-pressed',String(on))
      }
      if(x.after==='rescue')card.append(el('small','같은 PC가 HP 1로 시작해요. 레벨·경험치·소지품은 그대로예요. 구조된 이야기는 '+c.gm.name+'가 첫 장면에 넣어요.'))
      if(x.after==='new'){
        const mine=x.seat==='me'
        card.append(el('small',(mine?'내 시트를 새로 써서 GM 승인을 받으면':'친구 PC를 다시 받거나 보관한 판을 고르면')+' 레벨 1, 새 HP와 소지품으로 시작해요. 이름과 직업이 같아도 새 PC예요. 그때 '+x.name+'의 레벨과 수치는 사라져요.'))
        button(card,mine?'내 시트 열기':'친구 PC 열기',()=>openPage(mine?'내 시트':'친구 PC'),true)
      }
      box.append(card)
      return [x,card]
    })
    const joins=x=>x.seat==='me'||!!join?.checked
    waiting=()=>cards.some(([x])=>joins(x)&&x.after!=='rescue')
    if(join)join.onchange=()=>{for(const [x,card] of cards)card.hidden=!joins(x);sync()}
    starter=confirm(box,session.number+'회차 시작','지금의 승인 시트·룰·원고로 이 회차를 고정하고 플레이를 시작해요.',()=>send('startSession',{focus,friend:join?join.checked:false}))
    starter.classList.add('on')
    const recheck=Object.values(fields).filter(f=>f.check).length
    if(recheck)box.append(el('small','다시 확인할 곳이 '+recheck+'개 남아 있어요. 그대로 시작할 수도 있어요.','tt-warning'))
    if(!c.approved||live)box.append(el('small',live?focusLabel(c,live.id)+'이 진행 중이에요. 마친 뒤 시작할 수 있어요.':'GM 승인을 받은 내 시트가 있어야 시작할 수 있어요.'))
    if(sessions.indexOf(session)>0)removers.push(confirm(box,'이 회차 지우기','첫 장면·첫 질문·GM 원고가 함께 지워져요. 되돌릴 수 없어요.',()=>send('deleteSession',{focus})))
  }else{
    box.append(el('small','공개 원고를 부분별로 작성해요. 열린 질문은 답을 정하지 않고 남겨 두세요.'))
    for(const p of scenario.parts)input(box,'scenario.'+p.id,fields['scenario.'+p.id].label,'모험에 쓸 공개 재료',
      p.locked?null:()=>send('deletePart',{part:p.id}))
    const entry=el('div',null,'tt-line')
    box.append(entry)
    const kind=field(entry,'새 재료',blank?.slice('scenario.new.'.length)||'intro',Object.entries(partKinds))
    kind.dataset.kind='part'
    const target=()=> 'scenario.new.'+kind.value
    const text=field(entry,'내용',edits.get(target())?.value||'',null,true)
    text.placeholder='같은 막배가 두 번 나루에 닿았다.'
    text.maxLength=1200;text.dataset.part='new'
    let key=target()
    const change=()=>{
      edits.delete(key);key=target()
      update(key,text.value,false)
    }
    kind.onchange=text.oninput=change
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
    if(ready){
      button(drawer,'내용 보기',()=>send('readGmNote',{focus}))
      regenerate=confirm(drawer,'다시 맡기기','지금 GM 원고를 보지 않고 새 원고로 바꿔요. 이전 원고는 남지 않아요.',()=>send('gmPrep',{focus,again:true}))
    }else{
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
    for(const n of [generate,regenerate,...removers])if(n)n.disabled=dirty||!!state.planDraft
    if(starter)starter.disabled=dirty||!c.approved||waiting()||sessions.some(s=>s.status==='live')
    local.update?.()
  }
  sync()
  return local
}
