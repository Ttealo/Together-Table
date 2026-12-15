import {focusLabel} from './scenario.js'
import {levelNeed} from './play.js'

export const playCss=`
.tt-table .tt-play-table p{background:transparent;border:1px dashed #6f8f80;color:#cfe0d4;font-size:14px}
.tt-table .tt-play-roll p{background:#3a3424;border-left:3px solid #efce8e;color:#f7e6bf;font-variant-numeric:tabular-nums}
.tt-table .tt-play-state{display:flex;flex-direction:column;gap:6px}
.tt-table .tt-play-state .tt-play-wait{color:#f4ce89;font-weight:600}
.tt-table .tt-questions{display:flex;flex-direction:column;gap:4px}
.tt-table .tt-questions button{text-align:left;margin:0}
.tt-table .tt-facts li{margin:2px 0}
`

// The session table: the same room layout, with the play record in the
// middle and what the table waits for on the right.
export function playDesk(c,kit,s,state,cols,main,side,{el,button,field,send,render,confirm}){
  const {play}=s
  const title=focusLabel(c,s.id)
  const pcs=Object.fromEntries(play.pcs.map(p=>[p.seat,p]))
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

  const chat=el('section',null,'tt-chat'),head=el('div',null,'tt-room-head')
  head.append(el('span',title,'tt-badge'),el('h3','플레이'),el('small',[names.gm+' · GM',names.me,...(pcs.friend?[names.friend]:[])].join(' · ')))
  const feed=el('div',null,'tt-feed')
  feed.setAttribute('role','log')
  for(const m of play.feed){
    const roll=m.role==='table'
    const line=el('div',null,'tt-message'+(m.role==='me'?' tt-mine':'')+(m.table?' tt-play-table':'')+(roll?' tt-play-roll':''))
    line.append(el('small',roll?'테이블 · 판정':names[m.role]+(m.table?' · 테이블 이야기':'')),el('p',m.text))
    feed.append(line)
  }
  if(play.canRedo){
    const tools=el('div',null,'tt-message-tools')
    button(tools,'다시 받기',()=>send('playGm',{session:s.id,again:true})).title='마지막 GM 말만 새로 받아요. 굴린 주사위와 고른 질문은 그대로예요.'
    feed.lastElementChild?.append(tools)
  }
  const compose=el('div',null,'tt-compose')
  const local=state.playText??=''
  if(play.paused){
    compose.append(el('small','잠시 중단한 회차예요. 차례와 남은 선택은 그대로 저장돼 있어요.'))
    button(compose,'이어서 하기',()=>send('resumeSession',{session:s.id}),true)
  }else if(play.wait==='gm'){
    compose.append(el('small',names.gm+'의 응답을 기다리고 있어요. 실패했다면 다시 받을 수 있어요.'))
    button(compose,'GM 응답 받기',()=>send('playGm',{session:s.id}),true)
  }else{
    const input=el('textarea',null,'tt-text')
    input.rows=2;input.maxLength=1000;input.value=local
    input.setAttribute('aria-label','내 PC의 말과 행동')
    input.placeholder=names.me+'의 말이나 행동   ·   Shift + Enter로 줄바꿈'
    const actions=el('div',null,'tt-chat-actions')
    const blocked=['roll','choose'].includes(play.action?.stage)
    const say=button(actions,'말하기',()=>{if(input.value.trim())send('playSay',{session:s.id,text:input.value})},true)
    const table=button(actions,'테이블 이야기',()=>{if(input.value.trim())send('playSay',{session:s.id,text:input.value,table:true})})
    table.title='플레이 밖의 질문이나 이의예요. 판정이나 질문을 쓰지 않아요.'
    input.oninput=()=>{state.playText=input.value;say.disabled=blocked||!input.value.trim();table.disabled=!input.value.trim()}
    input.oninput()
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();say.click()}}
    actions.prepend(input)
    compose.append(actions)
    const foot=el('div',null,'tt-reflect')
    if(blocked)foot.append(el('small','판정을 마무리하면 장면을 이어 갈 수 있어요.'))
    if(pcs.friend&&!play.action){
      button(foot,names.friend+'에게 차례 넘기기',()=>send('playFriend',{session:s.id})).title=c.player.name+'가 자기 PC의 행동 하나를 정해요. 최대 2회 호출.'
    }
    button(foot,'잠시 중단',()=>send('pauseSession',{session:s.id})).title='차례와 남은 선택을 저장해 둬요. 준비방은 계속 쓸 수 있어요.'
    if(!play.action){
      // End-of-session questions: each yes is 1 XP for my PC.
      const end=el('details',null,'tt-play-end')
      end.append(el('summary','회차 마치기'))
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

  const box=el('section',null,'tt-play-state')
  side.append(box)
  box.append(el('h3','지금 테이블'))
  const a=play.action
  const waiting=play.wait==='gm'?names.gm+' · 응답 차례':a?.stage==='roll'?names.me+' · 판정 굴림 차례':a?.stage==='choose'?names.me+' · 질문을 고를 차례':names.me+' · 말하거나 행동할 차례'
  box.append(el('p',waiting,'tt-play-wait'))
  if(a){
    const sign=a.mod<0?String(a.mod):'+'+a.mod
    box.append(el('h4',a.label+' · '+a.statLabel+' '+sign),el('small','발동 이유 · '+a.reason))
    const forward=play.effects.find(e=>e.seat===a.who)
    if(a.stage==='roll'){
      let use
      if(forward){
        const row=el('label',null,'tt-check');use=el('input');use.type='checkbox'
        row.append(use,el('span','보너스 +1 쓰기 · '+forward.text));box.append(row)
      }
      button(box,'2d6 굴리기',()=>send('playRoll',{session:s.id,forward:!!use?.checked}),true).title='서버에서 한 번만 굴려 저장해요.'
    }
    const tier={strong:'완전한 성공',weak:'부분 성공',miss:'실패 · 경험치 1'}[a.tier]
    if(a.dice)box.append(el('p',a.dice.join(' + ')+(a.mod<0?' − '+(-a.mod):' + '+a.mod)+(a.bonus?' + 1':'')+' = '+a.total+' · '+
      (a.asks?'질문 '+(a.asks-a.asked.length)+'개 남음':tier)))
    if(a.stage==='choose'){
      const list=el('div',null,'tt-questions')
      for(const [i,q] of a.questions.entries())if(!a.asked.includes(i))button(list,q,()=>send('playChoose',{session:s.id,question:i}))
      box.append(list)
      confirm(box,'질문 그만하기','남은 질문을 쓰지 않고 판정을 끝내요.',()=>send('playChoose',{session:s.id,question:null}))
    }
  }
  if(play.facts.length){
    box.append(el('h4','확정된 사실'))
    const ul=el('ul',null,'tt-facts')
    for(const f of play.facts)ul.append(el('li',f.text))
    box.append(ul)
  }
  if(play.effects.length&&!a)box.append(el('small','남은 보너스 · '+play.effects.map(e=>names[e.seat]+' '+e.text).join(', ')))
  // Corrections keep the dice: fix a modifier or void a move, with a reason.
  const fixable=[...play.actions,...(a?.dice?[a]:[])]
  if(fixable.length&&play.wait==='me'&&!play.paused){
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
  const xp=Object.entries(play.xp||{})
  if(xp.length)box.append(el('small','경험치 · '+xp.map(([seat,n])=>names[seat]+' '+n).join(', ')))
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
