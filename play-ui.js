import {focusLabel} from './scenario.js'
import {levelNeed} from './play.js'
import {foeStands} from './foes.js'

export const playCss=`
.tt-table .tt-play-table p{background:transparent;border:1px dashed #6f8f80;color:#cfe0d4;font-size:14px}
.tt-table .tt-play-roll p{background:#3a3424;border-left:3px solid #efce8e;color:#f7e6bf;font-variant-numeric:tabular-nums}
.tt-table .tt-play-note{display:block;margin-top:4px;padding:3px 8px;border:1px dashed #6f8f80;border-radius:6px;color:#cfe0d4}
.tt-table .tt-play-state{display:flex;flex-direction:column;gap:6px}
.tt-table .tt-play-state .tt-play-wait{color:#f4ce89;font-weight:600}
.tt-table .tt-questions{display:flex;flex-direction:column;gap:4px}
.tt-table .tt-questions button{text-align:left;margin:0}
.tt-table .tt-facts li{margin:2px 0}
.tt-table .tt-play-change p{background:#2a3430;border-left:3px solid #8fc7a6;color:#d8efe0}
.tt-table .tt-pc-card{padding:8px 10px;border:1px solid #4f6d60;border-radius:10px;background:#1f302a;display:flex;flex-direction:column;gap:4px}
.tt-table .tt-pc-card h4{margin:0;color:#f4ce89}
.tt-table .tt-foe-card{border-color:#7d5a4a;background:#2b2826}
.tt-table .tt-foe-card h4{color:#f0b59e;overflow-wrap:anywhere}
.tt-table .tt-hp{height:8px;border-radius:4px;background:#3b2a2a;overflow:hidden}
.tt-table .tt-hp span{display:block;height:100%;background:#d9785f}
.tt-table .tt-hp.ok span{background:#7fbf8f}
.tt-table .tt-pc-card .tt-chips{display:flex;flex-wrap:wrap;gap:4px}
.tt-table .tt-pc-card .tt-chip{padding:1px 6px;border-radius:8px;background:#5b3434;color:#f3d6d0;font-size:12px}
.tt-table .tt-pc-card .tt-down{color:#f39a8a;font-weight:600}
.tt-table .tt-fall-note{margin:0 0 8px;padding:8px 10px;border-left:3px solid #f39a8a;background:#2d2624;border-radius:6px}
.tt-table .tt-pc-card ul{margin:0;padding-left:16px;font-size:13px}
.tt-table .tt-roll{margin:6px 0;padding:10px 12px;border:1px solid #947244;border-radius:12px;background:radial-gradient(ellipse at top,#2c4a3f,#18302a 85%);color:#ffefce;text-align:center;font-variant-numeric:tabular-nums}
.tt-table .tt-roll>small{display:block;letter-spacing:1px;color:#e8c681}
.tt-table .tt-dice{display:flex;justify-content:center;gap:12px;margin:8px 0}
.tt-table .tt-die{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:9px;background:#fff6e2;color:#2b2112;font-size:22px;font-weight:700;box-shadow:inset 0 -3px 0 #d8c39a,0 2px 4px #0006}
.tt-table .tt-die.rolling{animation:tt-tumble .36s linear infinite alternate}
.tt-table .tt-die.small{width:28px;height:28px;font-size:15px;border-radius:6px}
.tt-table .tt-roll-sum{margin:2px 0;font-size:15px}
.tt-table .tt-roll-tier{display:inline-block;margin-top:4px;padding:2px 12px;border-radius:999px;font-weight:700}
.tt-table .tt-roll.strong .tt-roll-tier{background:#2f6b4a;color:#e6ffe9}
.tt-table .tt-roll.weak .tt-roll-tier{background:#7a5a1f;color:#fff0cc}
.tt-table .tt-roll.miss .tt-roll-tier{background:#6b2f2f;color:#ffe3e3}
.tt-table .tt-roll .tt-hidden{visibility:hidden}
.tt-table .tt-roll.compact{display:flex;align-items:center;gap:8px;flex-wrap:wrap;text-align:left;padding:6px 10px}
.tt-table .tt-roll.compact .tt-dice{margin:0;gap:4px}
.tt-table .tt-roll.compact>small{letter-spacing:0}
.tt-table .tt-judge{padding:10px 12px;border:1px solid #947244;border-radius:12px;background:#22362e}
.tt-table .tt-judge h4{margin:0 0 4px;color:#f4ce89}
.tt-table .tt-judge .tt-terms{margin:6px 0;padding:6px 10px;border-left:3px solid #efce8e;white-space:pre-wrap}
.tt-table .tt-play-dice ol{margin:4px 0;padding-left:22px;font-size:13px;font-variant-numeric:tabular-nums}
.tt-table .tt-play-dice .tt-unused{opacity:.6}
.tt-table .tt-judge ul{margin:6px 0;padding-left:18px}
.tt-table .tt-judge li{margin:2px 0}
@keyframes tt-tumble{0%{transform:rotate(-14deg) translateY(0)}50%{transform:rotate(9deg) translateY(-6px)}100%{transform:rotate(16deg) translateY(0)}}
@media(prefers-reduced-motion:reduce){.tt-table .tt-die.rolling{animation:none}}
`

// An engine roll is shown in steps before anything after it: the dice
// tumble (2.4s), land, add up, then the result stays on screen for 2s.
// Only then does the GM's reaction appear, even if it arrived during the
// show. Reduced motion keeps the same pace: the faces change without
// shaking.
const rollSteps=[2400,3300,4300,6300]
const rollFx=new Map()
function rollShow(s,state,render){
  const rolls=s.play.feed.filter(m=>m.roll)
  let fx=rollFx.get(s.id)
  if(!fx){fx={seen:new Set(rolls.map(m=>m.id)),now:null};rollFx.set(s.id,fx)}
  const fresh=rolls.find(m=>!fx.seen.has(m.id))
  if(fresh&&!fx.now){
    fx.seen.add(fresh.id)
    const steps=rollSteps
    fx.now={id:fresh.id,step:0}
    const shuffle=setInterval(()=>{
      for(const n of globalThis.document?.querySelectorAll?.('.tt-roll .tt-die.rolling')||[])n.textContent=String(1+Math.floor(Math.random()*6))
    },110)
    steps.forEach((ms,i)=>setTimeout(()=>{
      if(fx.now?.id!==fresh.id)return
      if(i===0)clearInterval(shuffle)
      if(i===steps.length-1)fx.now=null
      else fx.now.step=i+1
      render()
    },ms))
  }
  return fx.now
}
const rollSigned=n=>n<0?' − '+(-n):' + '+n
function rollCard(el,r,step,compact){
  const box=el('div',null,'tt-roll '+(step>=3||compact?r.tier:'')+(compact?' compact':''))
  box.append(el('small',(compact?'':'엔진 판정 · ')+(r.pc?r.pc+' · ':'')+r.label+' · '+r.statLabel+(r.mod<0?' '+r.mod:' +'+r.mod)+(r.bonus?' · 보너스 +'+r.bonus:'')))
  const dice=el('div',null,'tt-dice')
  for(const d of r.dice)dice.append(el('span',step>=1||compact?String(d):'?','tt-die'+(compact?' small':step<1?' rolling':'')))
  box.append(dice)
  const sum=el('span',r.dice.join(' + ')+rollSigned(r.mod)+(r.bonus?' + '+r.bonus:'')+' = '+r.total,'tt-roll-sum'+(step<2&&!compact?' tt-hidden':''))
  const tier=el('strong',r.result,'tt-roll-tier'+(step<3&&!compact?' tt-hidden':''))
  if(compact)box.append(sum,tier)
  else box.append(el('div',null),sum,el('div',null),tier)
  if(r.damage){
    const dmg=el(compact?'span':'p','피해 '+r.damage.die+' → '+r.damage.roll,step<3&&!compact?'tt-hidden':'')
    box.append(dmg)
  }
  return box
}

// The session table: the same room layout, with the play record in the
// middle and what the table waits for on the right.
export function playDesk(c,kit,s,state,cols,main,side,{el,button,field,send,render,confirm,busy=()=>false}){
  const {play}=s
  const title=focusLabel(c,s.id)
  const pcs=Object.fromEntries(play.pcs.map(p=>[p.seat,p]))
  const down=seat=>!!play.state?.[seat]?.down
  const names={gm:c.gm.name,me:(pcs.me?.sheet.name||c.me.name),friend:pcs.friend?.sheet.name||c.player?.name,table:'테이블'}
  const rail=el('div',null,'tt-rail'),tabs=el('div',null,'tt-mobile-tabs')
  cols.classList.add('tt-desk')
  cols.prepend(rail)
  function pane(doc){
    state.playSide=doc
    cols.classList.toggle('tt-document',!!doc)
    for(const [i,b] of [...tabs.children].entries())b.classList.toggle('on',!!i===!!doc)
  }
  rail.append(el('strong',title+' 진행 중'),el('small',play.rule))
  button(rail,'준비 대화 보기',()=>{state.prep=true;render()}).title='진행 위치는 그대로예요. 다음 회차 원고를 고칠 수 있어요.'
  button(tabs,'진행',()=>pane(false))
  button(tabs,play.action?'판정':'상황·시트',()=>pane(true))
  pane(state.playSide)
  rail.append(tabs)

  const show=rollShow(s,state,render)
  const chat=el('section',null,'tt-chat'),head=el('div',null,'tt-room-head')
  head.append(el('span',title,'tt-badge'),el('h3','플레이'),el('small',[names.gm+' · GM',names.me,...(pcs.friend?[names.friend]:[])].join(' · ')))
  const feed=el('div',null,'tt-feed')
  feed.setAttribute('role','log')
  for(const m of play.feed){
    const table=m.role==='table'
    const line=el('div',null,'tt-message'+(m.role==='me'?' tt-mine':'')+(m.table?' tt-play-table':'')+(table&&!m.roll?' tt-play-roll':''))
    if(m.change)line.classList.add('tt-play-change')
    line.append(el('small',table?(m.action?'테이블 · 판정':m.change?'테이블 · 엔진':'테이블'):names[m.role]+(m.table?' · 테이블 이야기':'')))
    if(m.roll)line.append(rollCard(el,m.roll,show?.id===m.id?show.step:3,show?.id!==m.id))
    else line.append(el('p',m.text))
    if(m.note)line.append(el('small','테이블 메모 · '+m.note,'tt-play-note'))
    feed.append(line)
    // Nothing after a roll shows until its result is on the table.
    if(show?.id===m.id)break
  }
  // While the GM's answer is on its way, say so in the record.
  if(!show&&busy()&&play.wait==='gm'){
    const line=el('div',null,'tt-pending')
    line.append(el('span',null,'tt-spin'),el('span',names.gm+' · 진행 중'))
    feed.append(line)
  }
  if(play.canRedo&&!show){
    const tools=el('div',null,'tt-message-tools')
    button(tools,'다시 받기',()=>send('playGm',{session:s.id,again:true})).title='마지막 GM 말만 새로 받아요. 굴린 주사위와 고른 질문은 그대로예요.'
    feed.lastElementChild?.append(tools)
  }
  const compose=el('div',null,'tt-compose')
  const local=state.playText??=''
  const a=play.action
  if(show){
    compose.append(el('small','테이블 엔진이 주사위를 굴리는 중이에요. 결과가 나오면 '+names.gm+'가 이어서 답해요.'))
  }else if(play.paused){
    compose.append(el('small','잠시 중단한 회차예요. 차례와 남은 선택은 그대로 저장돼 있어요.'))
    button(compose,'이어서 하기',()=>send('resumeSession',{session:s.id}),true)
  }else if(play.wait==='gm'&&busy()){
    compose.append(el('small',names.gm+'가 이어서 답하는 중이에요.'))
  }else if(play.wait==='gm'){
    compose.append(el('small',names.gm+'의 응답을 기다리고 있어요. 실패했다면 다시 받을 수 있어요.'))
    button(compose,'GM 응답 받기',()=>send('playGm',{session:s.id}),true)
  }else if(a&&['roll','pick','choose','deal'].includes(a.stage)){
    // The judgment card: what the GM asked for and what each band means.
    const card=el('div',null,'tt-judge')
    const sign=a.mod<0?String(a.mod):'+'+a.mod
    const forFriend=a.who==='friend'
    card.append(el('h4','판정 요청 · '+(forFriend?names.friend+' · ':'')+a.label+' · '+a.statLabel+' '+sign),el('small',names.gm+' · '+a.reason))
    const aim=a.target&&(play.foes||[]).find(f=>f.id===a.target.id)
    if(aim)card.append(el('p','대상 · '+aim.name+' · HP '+aim.hp+' / '+aim.maxHp+' · 장갑 '+aim.armor,'tt-aim'))
    // The friend's PC rolls with its own sheet; the table presses the button and picks with them.
    if(forFriend)card.append(el('p',names.friend+'의 판정이에요. '+(a.stage==='roll'?names.friend+'의 능력치로 테이블이 굴려요.':a.stage==='deal'?'거래에는 '+names.friend+'가 직접 답해요.':'남은 질문은 '+names.friend+'와 함께 골라요.')))
    if(a.stage==='roll'){
      const bands=el('ul')
      bands.append(el('li','10+ · '+(a.bands?.strong||'완전한 성공')),el('li','7~9 · '+(a.bands?.weak||'부분 성공')),
        el('li','6 이하 · '+(a.bands?.miss||names.gm+'가 상황을 움직여요')+' · 경험치 1'))
      if(a.bands?.damage)bands.append(el('li','맞히면 피해 '+a.bands.damage+'도 테이블이 굴려'+(aim?' 적의 HP에서 빼요.':'요.')))
      card.append(bands)
      const forward=play.effects.find(e=>e.seat===a.who)
      let use
      if(forward){
        const row=el('label',null,'tt-check');use=el('input');use.type='checkbox'
        row.append(use,el('span','보너스 +1 쓰기 · '+forward.text));card.append(row)
      }
      button(card,'2d6 굴리기',()=>send('playRoll',{session:s.id,forward:!!use?.checked}),true).title='테이블 엔진이 서버에서 한 번만 굴려 저장해요.'
    }else if(a.stage==='pick'){
      card.append(el('p',a.dice.join(' + ')+rollSigned(a.mod)+(a.bonus?' + '+a.bonus:'')+' = '+a.total+' · 부분 성공'+(a.damage?' · 피해 '+a.damage.die+' → '+a.damage.roll:'')),
        el('small','명중했어요. 치를 대가를 하나 고르면 테이블이 피해를 계산하고 '+names.gm+'가 묘사해요.'))
      const list=el('div',null,'tt-questions')
      for(const x of a.prices)button(list,x.label+' · '+x.text,()=>send('playPick',{session:s.id,price:x.id}))
      card.append(list)
    }else if(a.stage==='deal'){
      // Death's terms stay on the card while the table talks them over.
      card.append(el('p',a.terms,'tt-terms'),el('small','받아들이면 HP 1로 버티고, 거절하면 쓰러져요. 답하기 전까지는 HP 0이에요.'))
      if(forFriend)button(card,names.friend+'에게 물어보기',()=>send('playFriend',{session:s.id}),true).title=c.player.name+'가 받아들일지 거절할지 정해요. 최대 2회 호출.'
      else{
        confirm(card,'거래 받아들이기','조건을 치르고 HP 1로 돌아와요. 되돌릴 수 없어요.',()=>send('playDeal',{session:s.id,accept:true}))
        confirm(card,'거래 거절하기','조건을 물리치고 쓰러져요. 되돌릴 수 없어요.',()=>send('playDeal',{session:s.id,accept:false}))
      }
    }else{
      card.append(el('p',a.dice.join(' + ')+rollSigned(a.mod)+(a.bonus?' + '+a.bonus:'')+' = '+a.total+' · 질문 '+(a.asks-a.asked.length)+'개 남음'))
      const list=el('div',null,'tt-questions')
      for(const [i,q] of a.questions.entries())if(!a.asked.includes(i))button(list,q,()=>send('playChoose',{session:s.id,question:i}))
      card.append(list)
      confirm(card,'질문 그만하기','남은 질문을 쓰지 않고 판정을 끝내요.',()=>send('playChoose',{session:s.id,question:null}))
    }
    compose.append(card)
    const foot=el('div',null,'tt-reflect')
    const table=el('textarea',null,'tt-text')
    table.rows=1;table.maxLength=1000;table.value=local
    table.placeholder='판정 중 테이블 이야기 (플레이 밖 질문이나 이의)'
    const send2=button(foot,'테이블 이야기',()=>{if(table.value.trim())send('playSay',{session:s.id,text:table.value,table:true})})
    table.oninput=()=>{state.playText=table.value;send2.disabled=!table.value.trim()}
    table.oninput()
    foot.prepend(table)
    button(foot,'잠시 중단',()=>send('pauseSession',{session:s.id})).title='차례와 남은 선택을 저장해 둬요. 준비방은 계속 쓸 수 있어요.'
    compose.append(foot)
  }else{
    // A fallen PC neither speaks nor acts; its player still talks at the table.
    const alone=down('me')&&(!pcs.friend||down('friend'))
    if(down('me'))compose.append(el('p',alone?(pcs.friend?'두 PC가 모두 쓰러졌어요.':names.me+' · 쓰러졌어요.')+' 회차를 마치면, 다음 회차를 시작할 때 구조와 새 PC 중에서 고를 수 있어요.':
      names.me+' · 쓰러져서 말하거나 행동할 수 없어요. '+names.friend+'에게 차례를 넘겨 이어 가거나 회차를 마칠 수 있어요.','tt-fall-note'))
    const input=el('textarea',null,'tt-text')
    input.rows=2;input.maxLength=1000;input.value=local
    input.setAttribute('aria-label','내 PC의 말과 행동')
    input.placeholder=down('me')?'테이블 이야기 (플레이 밖 질문이나 이의)':names.me+'의 말이나 행동   ·   Shift + Enter로 줄바꿈'
    const actions=el('div',null,'tt-chat-actions')
    const say=button(actions,'말하기',()=>{if(input.value.trim())send('playSay',{session:s.id,text:input.value})},true)
    const table=button(actions,'테이블 이야기',()=>{if(input.value.trim())send('playSay',{session:s.id,text:input.value,table:true})})
    table.title='플레이 밖의 질문이나 이의예요. 판정이나 질문을 쓰지 않아요.'
    input.oninput=()=>{state.playText=input.value;say.disabled=down('me')||!input.value.trim();table.disabled=!input.value.trim()}
    input.oninput()
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();(down('me')?table:say).click()}}
    actions.prepend(input)
    compose.append(actions)
    const foot=el('div',null,'tt-reflect')
    if(pcs.friend&&!a&&!down('friend')){
      button(foot,names.friend+'에게 차례 넘기기',()=>send('playFriend',{session:s.id}),down('me')).title=c.player.name+'가 자기 PC의 행동 하나를 정해요. 최대 2회 호출.'
    }
    button(foot,'잠시 중단',()=>send('pauseSession',{session:s.id})).title='차례와 남은 선택을 저장해 둬요. 준비방은 계속 쓸 수 있어요.'
    if(!a){
      // End-of-session questions: each yes is 1 XP for my PC.
      const end=el('details',null,'tt-play-end')
      end.append(el('summary','회차 마치기'))
      end.open=alone
      // 0 HP by hand is not 마지막 숨 lost, but the session cannot end standing.
      const zero=['me','friend'].filter(seat=>play.state?.[seat]?.hp===0&&!down(seat)).map(seat=>names[seat])
      if(zero.length)end.append(el('small',zero.join(', ')+' · HP가 0이에요. 이대로 마치면 쓰러진 것으로 남아, 다음 회차 전에 구조와 새 PC 중에서 골라야 해요. 계속 쓰려면 먼저 HP를 올려 주세요.','tt-warning'))
      const checks=play.endQuestions.map(q=>{
        const row=el('label',null,'tt-check'),box=el('input')
        box.type='checkbox';row.append(box,el('span',q));end.append(row)
        return box
      })
      if(checks.length)end.append(el('small','‘예’마다 경험치 1. 친구 PC는 이 회차의 기록에만 남아요.'))
      confirm(end,'이 회차 마치기','확정한 사실과 경험치를 남기고 이 회차를 끝내요. 다시 열 수 없어요.',
        ()=>send('closeSession',{session:s.id,endQuestions:checks.map(b=>b.checked)}))
      foot.append(end)
    }
    compose.append(foot)
  }
  chat.append(head,feed,compose)
  main.append(chat)
  feed.scrollTop=feed.scrollHeight

  // A friend's roll arrives with all that came of it. The numbers beside the
  // record stay as they were until the dice have landed.
  if(!show)state.settled={id:s.id,state:play.state,xp:play.xp,facts:play.facts,effects:play.effects,foes:play.foes}
  const seen=show&&state.settled?.id===s.id?{...play,...state.settled}:play
  const box=el('section',null,'tt-play-state')
  side.append(box)
  box.append(el('h3','지금 테이블'))
  const waiting=show?'테이블 · 판정 굴림':play.wait==='gm'?names.gm+' · 응답 차례':a?.stage==='roll'?names.me+' · 판정 굴림 차례':a?.stage==='pick'?names.me+' · 대가를 고를 차례':a?.stage==='choose'?names.me+' · 질문을 고를 차례':a?.stage==='deal'?names[a.who]+' · 거래에 답할 차례':!down('me')?names.me+' · 말하거나 행동할 차례':pcs.friend&&!down('friend')?names.friend+'에게 차례를 넘길 차례':'회차를 마칠 차례'
  box.append(el('p',waiting,'tt-play-wait'))
  if(a){
    const sign=a.mod<0?String(a.mod):'+'+a.mod
    box.append(el('h4',a.label+' · '+a.statLabel+' '+sign),el('small','발동 이유 · '+a.reason))
    const tier={strong:'완전한 성공',weak:'부분 성공',miss:'실패 · 경험치 1'}[a.tier]
    if(a.dice&&!show)box.append(el('p',a.dice.join(' + ')+rollSigned(a.mod)+(a.bonus?' + '+a.bonus:'')+' = '+a.total+' · '+
      (a.asks?'질문 '+(a.asks-a.asked.length)+'개 남음':tier)+(a.damage?' · 피해 '+a.damage.die+' → '+a.damage.roll:'')))
    if(['roll','pick','choose','deal'].includes(a.stage))box.append(el('small','판정 카드는 진행 칸 아래에 있어요.'))
  }
  if(seen.facts.length){
    box.append(el('h4','확정된 사실'))
    const ul=el('ul',null,'tt-facts')
    for(const f of seen.facts)ul.append(el('li',f.text))
    box.append(ul)
  }
  if(seen.effects.length&&!a)box.append(el('small','남은 보너스 · '+seen.effects.map(e=>names[e.seat]+' '+e.text).join(', ')))
  // Corrections keep the dice: fix a modifier or void a move, with a reason.
  const fixable=[...play.actions,...(a?.stage==='choose'?[a]:[])]
  if(fixable.length&&play.wait==='me'&&!play.paused&&!show){
    const d=el('details',null,'tt-play-fix')
    d.open=!!state.fixing
    d.ontoggle=()=>{state.fixing=d.open}
    d.append(el('summary','판정 정정'))
    const pick=field(d,'정정할 판정',fixable.at(-1).id,fixable.slice().reverse().map(x=>[x.id,x.label+' · '+x.total+(x.statLabel?' ('+x.statLabel+' '+(x.mod<0?x.mod:'+'+x.mod)+')':'')]))
    const kind=field(d,'정정 내용','mod',[['mod','수정치 고치기 · 주사위는 그대로'],['void','판정 취소 · 없던 일로']])
    const mod=field(d,'고친 수정치',String(fixable.at(-1).mod),[-3,-2,-1,0,1,2,3,4].map(v=>[String(v),v<0?String(v):'+'+v]))
    const why=field(d,'이유',state.fixWhy||'',null,true)
    why.maxLength=300
    why.oninput=()=>{state.fixWhy=why.value}
    kind.onchange=()=>{mod.disabled=kind.value==='void'}
    button(d,'정정 남기기',()=>send('playCorrect',{session:s.id,action:pick.value,kind:kind.value,mod:Number(mod.value),reason:why.value}))
    d.append(el('small','결과는 테이블 기록에 이유와 함께 남고 GM에게도 전해져요. 다시 굴리지 않아요.'))
    box.append(d)
  }
  if(!show)diceNote(play,box,el)
  const xp=Object.entries(seen.xp||{})
  if(xp.length)box.append(el('small','경험치 · '+xp.map(([seat,n])=>names[seat]+' '+n).join(', ')))
  pcStatePanel(seen,names,box,{el,field,button,send,state,s,open:play.wait==='me'&&!play.paused&&!(a&&['roll','pick','choose','deal','answer','result','miss'].includes(a.stage))&&!show})
  for(const pc of play.pcs){
    const d=el('details')
    d.append(el('summary',(pc.sheet.name||'PC')+' · '+pc.player+(pc.growth?' · 레벨 '+pc.growth.level:'')))
    for(const adv of pc.growth?.advances||[])d.append(el('small','레벨 '+adv.level+' · '+kit.labels[adv.stat]+' +1 · '+adv.move))
    for(const f of kit.shared)if(pc.sheet[f.key])d.append(el('small',f.label),el('p',pc.sheet[f.key]))
    const mods=Object.entries(pc.mods||{}).filter(([,v])=>v!=null)
    if(mods.length)d.append(el('small','수정치'),el('p',mods.map(([k,v])=>kit.labels[k]+' '+(v<0?v:'+'+v)).join(' · ')))
    box.append(d)
  }
  box.append(el('small','시작할 때의 시트예요. 그 뒤 고친 시트는 다음 회차에 쓰여요.'))
}

// The dice prepared for the last reply, spent or not, so the table can see
// that a roll was neither skipped nor swapped. Shown after the turn only.
function diceNote(play,box,el){
  if(!play.dice?.rows.length)return
  const d=el('details',null,'tt-play-dice'),{rows,log}=play.dice
  d.append(el('summary','미리 굴린 주사위 · '+rows.length+'칸 중 '+new Set(log.map(x=>x.slot)).size+'칸 씀'))
  const list=el('ol')
  for(const [i,row] of rows.entries()){
    const used=log.filter(x=>x.slot===i),face=k=>k==='2d6'?row[k].join(' + '):row[k]
    list.append(el('li',used.length?used.map(x=>x.formula+' → '+face(x.formula)+' · '+x.label).join(' / '):'쓰지 않음 · '+Object.keys(row).map(k=>k+' '+face(k)).join(', '),used.length?'':'tt-unused'))
  }
  d.append(list,el('small','친구 PC의 판정과 PC가 받는 피해에 앞 칸부터 써요. 내 판정은 여기서 쓰지 않아요. 다음 행동 때 새로 굴려요.'))
  box.append(d)
}

// The sheet values the engine keeps, always in view: HP, armor, damage,
// coin, load, consumables and debilities. Changing one by hand is logged.
function pcStatePanel(play,names,box,{el,field,button,send,state,s,open}){
  const st=play.state||{}
  const seats=play.pcs.map(p=>p.seat).filter(seat=>st[seat])
  if(!seats.length)return
  for(const seat of seats){
    const x=st[seat],pc=play.pcs.find(p=>p.seat===seat)
    const card=el('div',null,'tt-pc-card')
    card.append(el('h4',names[seat]+' · '+pc.player))
    const bar=el('div',null,'tt-hp'+(x.hp*2>x.maxHp?' ok':'')),fill=el('span')
    fill.style.width=Math.round(100*x.hp/Math.max(1,x.maxHp))+'%'
    bar.append(fill)
    bar.setAttribute('role','meter');bar.setAttribute('aria-label','HP '+x.hp+' / '+x.maxHp)
    card.append(el('strong','HP '+x.hp+' / '+x.maxHp),bar)
    if(x.down)card.append(el('small','마지막 숨에 실패해 쓰러졌어요.','tt-down'))
    card.append(el('small','장갑 '+x.armor+(pc.damage?' · 피해 '+pc.damage:'')+' · 소지금 '+x.coin+'닢 · 짐 '+x.weight+' / '+x.load))
    if(x.debilities.length){
      const chips=el('div',null,'tt-chips')
      for(const id of x.debilities){const d=play.debilities.find(d=>d.id===id);if(d)chips.append(el('span',d.label+' −1','tt-chip'))}
      card.append(chips)
    }
    if(x.items.length){
      const ul=el('ul')
      for(const i of x.items)ul.append(el('li',i.name+' '+i.left+' / '+i.max+i.unit))
      card.append(ul)
    }
    box.append(card)
  }
  foePanel(play,box,el)
  if(!open)return
  // By hand: a purchase, a rest or a fix. The engine logs it as such.
  const d=el('details',null,'tt-play-fix')
  d.open=!!state.adjusting
  d.ontoggle=()=>{state.adjusting=d.open}
  d.append(el('summary','수치 직접 조정'))
  const targets=[...seats.map(seat=>[seat,names[seat]]),...(play.foes||[]).map(f=>[f.id,'적 · '+f.name])]
  const who=field(d,'대상',targets.some(([id])=>id===state.adjustSeat)?state.adjustSeat:seats[0],targets)
  const kind=field(d,'항목',state.adjustKind||'hp',[['hp','HP'],['coin','소지금'],['item','소모품'],['debility','약화']])
  const amount=field(d,'바꿀 양 (예: -3, 5)',state.adjustAmount||'')
  const item=field(d,'소모품','',[])
  // The consumables follow the chosen PC.
  const fillItems=()=>{
    item.replaceChildren()
    for(const i of st[who.value]?.items||[]){const o=el('option',i.name+' '+i.left+'/'+i.max+i.unit);o.value=i.id;item.append(o)}
  }
  fillItems()
  const deb=field(d,'약화',play.debilities[0].id,play.debilities.map(x=>[x.id,x.label]))
  const on=field(d,'약화를','on',[['on','생기게'],['off','풀기']])
  const why=field(d,'이유',state.adjustWhy||'',null,true)
  why.maxLength=200
  const sync=()=>{
    // A foe has only HP to change.
    kind.disabled=!st[who.value]
    if(kind.disabled)kind.value='hp'
    state.adjustSeat=who.value;state.adjustKind=kind.value;state.adjustAmount=amount.value;state.adjustWhy=why.value
    amount.disabled=kind.value==='debility';item.disabled=kind.value!=='item';deb.disabled=on.disabled=kind.value!=='debility'
  }
  who.addEventListener('change',fillItems)
  for(const f of [who,kind,amount,why])f.oninput=f.onchange=sync
  sync()
  button(d,'조정 남기기',()=>send('playAdjust',{session:s.id,seat:who.value,kind:kind.value,
    ...(kind.value==='debility'?{debility:deb.value,on:on.value==='on'}:{amount:Math.trunc(Number(amount.value))}),
    ...(kind.value==='item'?{item:item.value}:{}),reason:why.value}))
  d.append(el('small','기록에 ‘직접 조정’으로 남아요. 주사위는 굴리지 않고 마지막 숨도 열지 않아요.'))
  box.append(d)
}

// Foes the GM named, with the numbers the engine keeps. Those out of the
// fight stay as one short line.
function foePanel(play,box,el){
  const foes=play.foes||[],standing=foes.filter(foeStands),rest=foes.filter(f=>!foeStands(f))
  if(!foes.length)return
  box.append(el('h4','적'))
  for(const f of standing){
    const card=el('div',null,'tt-pc-card tt-foe-card'),bar=el('div',null,'tt-hp'),fill=el('span')
    fill.style.width=Math.round(100*f.hp/f.maxHp)+'%'
    bar.append(fill)
    bar.setAttribute('role','meter');bar.setAttribute('aria-label',f.name+' HP '+f.hp+' / '+f.maxHp)
    card.append(el('h4',f.name),el('strong','HP '+f.hp+' / '+f.maxHp+' · 장갑 '+f.armor),bar)
    box.append(card)
  }
  if(rest.length)box.append(el('small',rest.map(f=>f.name+(f.hp?' · 빠짐':' · 쓰러짐')).join(', '),'tt-foes-out'))
}

// Growth between sessions for my PC: XP from closed sessions and level ups.
// The level-1 sheet stays as approved; each level adds one step here.
export function growthPanel(c,kit,parent,{el,button,field,send,confirm}){
  const g=c.progress&&c.approved&&c.progress.pc===[c.approved.name,c.approved.job].join('|')?c.progress:null
  if(kit.rule.family!=='dw'||!g)return
  const box=el('section',null,'tt-growth')
  parent.append(box)
  const need=levelNeed(g.level)
  box.append(el('h3','성장 · 레벨 '+g.level),el('p','경험치 '+g.xp+' / '+need))
  for(const adv of g.advances)box.append(el('small','레벨 '+adv.level+' · '+kit.labels[adv.stat]+' +1 · '+adv.move))
  if(g.xp<need){box.append(el('small','회차를 마칠 때 실패한 판정과 마무리 질문으로 경험치를 얻어요.'));return}
  if(c.sessions?.some(s=>s.status==='live')){box.append(el('small','진행 중인 회차를 마친 뒤 레벨을 올릴 수 있어요.'));return}
  const stats=kit.scores.keys.filter(k=>Number(c.approved[k])+g.advances.filter(a=>a.stat===k).length<18)
  const stat=field(box,'올릴 능력치',stats[0],stats.map(k=>[k,kit.labels[k]+' '+(Number(c.approved[k])+g.advances.filter(a=>a.stat===k).length)]))
  const move=field(box,'새 고급 액션 (룰북의 2~5레벨 목록에서 골라 적기)','',null,true)
  move.maxLength=300
  confirm(box,'레벨 '+(g.level+1)+'로 올리기','경험치 '+need+'을 쓰고 능력치 +1과 고급 액션을 기록해요. 다음 회차부터 반영돼요.',
    ()=>send('levelUp',{stat:stat.value,move:move.value}))
}
