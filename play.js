// Playing one session: start, the GM's replies, rule moves, corrections,
// closing and growth between sessions.
// Everything that decides the outcome (who waits, dice, chosen questions)
// is saved before a model is asked to describe it, so a failed or repeated
// request never rolls or spends a choice twice.
import {sheetKit} from './rules.js'
import {sessionsOf,linkIds,privateText,focusLabel,storyView} from './scenario.js'
import {debilityList,harmDice,pcStateFrom,carryState,debilityPenalty,stateLine,changeState} from './pc-state.js'
import {fillDice,diceView,diceReader,spendDice} from './dice.js'
import {parseFoes,stepFoe,aimFoe,hitFoe,hitView,foeView} from './foes.js'

const playCheck=(ok,message='진행 상태를 다시 확인해 주세요.')=>{if(!ok)throw Error(message)}
const playText=(v,limit,label)=>{
  playCheck(typeof v==='string'&&v.trim()&&v.length<=limit,label+'은 1~'+limit+'자로 써 주세요.')
  return v.trim()
}
// Model text is shown as plain lines: bold marks and heading marks go.
const plainText=v=>typeof v==='string'?v.replace(/\*\*([^*]+?)\*\*/g,'$1').replace(/__([^_]+?)__/g,'$1').replace(/^#{1,6}\s+/gm,''):v
export const playKeep={feed:400,context:60}

// Moves the table resolves itself, per rule family. A rule without entries
// is played by conversation only: the GM never asks it for a roll.
// Dungeon World SRD basic moves (CC BY 3.0), summarised. 10+ strong, 7-9
// weak, 6- miss: the GM makes a move and the PC marks XP. 위험 무릅쓰기 rolls
// the stat the GM names for how the danger is faced.
const dwStats=['str','dex','con','int','wis','cha']
export const playMoves={
  dw:[
    {id:'discern',label:'상황 파악',stat:'wis',when:'상황이나 사람을 꼼꼼히 살필 때',
      strong:'질문 3개',weak:'질문 1개',asks:{strong:3,weak:1},
      questions:['여기서 최근에 무슨 일이 있었나?','곧 무슨 일이 일어날 것인가?','무엇을 조심해야 하나?',
        '여기서 내게 쓸모 있거나 값진 것은 무엇인가?','여기서 실제로 주도권을 쥔 자는 누구인가?','여기서 겉보기와 다른 것은 무엇인가?'],
      after:'상황 파악의 답에 따라 행동하면 다음 판정 +1'},
    {id:'defy',label:'위험 무릅쓰기',stats:dwStats,when:'위험을 무릅쓰거나 재앙을 피하려 할 때. 근력은 힘으로, 민첩성은 재빠르게, 체력은 버텨서, 지능은 재치로, 지혜는 의지로, 매력은 말과 매력으로',
      strong:'해낸다',weak:'해내지만 GM이 더 나쁜 결과·어려운 선택·대가 중 하나를 제시한다'},
    {id:'hack',label:'대결',stat:'str',damage:true,counter:true,when:'근접한 적과 맞서 공격할 때',
      strong:'피해를 주고 반격을 피한다(또는 피해 +1d6을 더 주고 반격을 받는다)',weak:'피해를 주고 적의 반격을 받는다'},
    {id:'volley',label:'사격',stat:'dex',damage:true,when:'멀리서 노리고 쏘거나 던질 때',
      strong:'명중해 피해를 준다',weak:'명중하되 위험한 위치로 몰리기·탄약 소모·피해 감소 중 하나를 고른다',
      // The shooter's player picks the price before the GM tells the shot.
      open:'명중하되 위험한 위치로 몰리기·탄약 소모 중 하나를 고른다',
      price:{danger:{label:'위험한 위치로 몰리기',text:'쏘느라 위험한 위치로 몰린다'},ammo:{label:'탄약 소모',text:'탄약이나 던진 무기를 하나 더 잃는다'},less:{label:'피해 감소',text:'피해가 1d6 줄어든다'}}},
    {id:'defend',label:'수호',stat:'con',when:'사람이나 물건, 장소를 지킬 때',
      strong:'보호 3점을 얻어 공격 돌리기·대신 받기·반격 등에 쓴다',weak:'보호 1점'},
    {id:'spout',label:'지식 더듬기',stat:'int',when:'쌓아 둔 지식에서 무언가를 떠올릴 때',
      strong:'흥미롭고 바로 쓸모 있는 사실을 안다',weak:'흥미롭지만 어떻게 쓸지는 스스로 찾아야 한다'},
    {id:'parley',label:'협상',stat:'cha',when:'상대가 원하는 것을 지렛대로 무언가를 얻으려 할 때',
      strong:'약속만 해도 요구를 들어준다',weak:'약속에 대한 구체적인 보장을 먼저 요구한다'},
    // Opened by the engine when HP reaches 0; the GM never asks for it.
    {id:'lastBreath',label:'마지막 숨',engine:true,when:'HP가 0이 되었을 때 엔진이 연다',
      strong:'죽음의 문턱에서 돌아온다. HP 1로 버틴다',weak:'죽음이 거래를 내민다. 받아들이면 HP 1로 버티고, 거절하면 죽는다',
      miss:'죽음이 데려간다',results:{strong:'살아남음',weak:'죽음의 거래',miss:'쓰러짐'}}
  ]
}
// End-of-session questions that each give 1 XP (Dungeon World).
export const sessionEndQuestions={dw:['이번 회차에 세상이나 모험에 대해 새롭고 중요한 사실을 알게 됐나요?',
  '내 성향에 맞는 행동을 했나요?','인연 하나를 해소했나요?']}
const familyOf=build=>sheetKit(build).rule.family
const movesFor=c=>playMoves[familyOf(c.build)]||[]
const tierOf=total=>total>=10?'strong':total>=7?'weak':'miss'

export const liveSession=c=>sessionsOf(c).find(s=>s.status==='live')
function playSession(c,id,paused=false){
  const s=sessionsOf(c).find(s=>s.id===id)
  playCheck(s?.status==='live','진행 중인 회차가 아니에요.')
  playCheck(paused||!s.play.paused,'잠시 중단한 회차예요. 이어서 하기를 먼저 눌러 주세요.')
  return s
}
export const pausedCheck=s=>playCheck(!s.play.paused,'잠시 중단한 회차예요. 이어서 하기를 먼저 눌러 주세요.')

// Growth carried between sessions for the user's PC. It belongs to one PC
// (name and job); a new PC starts without it.
const pcKey=sheet=>[sheet?.name,sheet?.job].join('|')
export const levelNeed=level=>level+7
export function growthOf(c){
  const g=c.progress
  return g&&g.pc===pcKey(c.approved)?g:null
}
// PCs that ended their last session fallen: 마지막 숨 lost, or closed at 0 HP
// (a value set by hand never opens 마지막 숨). Each needs a
// choice before the next start: 'rescue' keeps the PC at 1 HP, 'new' waits
// for another sheet. The choice sits beside the record and can be changed.
const endedDown=kept=>!!kept?.state&&(kept.state.down||kept.state.hp===0)
const fallRecord=(c,seat)=>{
  const [kept,sheet]=seat==='me'?[c.progress,c.approved]:[c.friendState,c.friend]
  return sheet&&endedDown(kept)&&kept.pc===pcKey(sheet)?kept:null
}
export const fallenPcs=c=>['me','friend'].flatMap(seat=>{
  const kept=fallRecord(c,seat)
  return kept?[{seat,name:(seat==='me'?c.approved:c.friend).name,after:kept.after||null}]:[]
})
export function chooseAfterFall(c,p){
  playCheck(!liveSession(c),'진행 중인 회차를 마친 뒤 고를 수 있어요.')
  playCheck(['rescue','new'].includes(p.after),'구조와 새 PC 중에서 골라 주세요.')
  const kept=['me','friend'].includes(p.seat)&&fallRecord(c,p.seat)
  playCheck(kept,'쓰러진 PC가 아니에요.')
  kept.after=p.after
}
// A new sheet took the seat: the fallen PC's level, HP and goods end here,
// even when the new PC has the same name and job. Whose place it takes waits
// in c.joined for the next session, where the GM introduces the new PC.
export function seatRenewed(c,seat){
  const key=seat==='me'?'progress':'friendState',kept=c[key],name=fellBefore(c,seat)
  if(!kept)return
  if(name&&(kept.after==='new'||kept.pc!==pcKey(seat==='me'?c.approved:c.friend)))c.joined={...c.joined,[seat]:name}
  else if(c.joined)delete c.joined[seat]
  if(kept.after==='new')delete c[key]
}
// The PC that last held this seat, if it ended fallen.
export function fellBefore(c,seat){
  const kept=seat==='me'?c.progress:c.friendState
  return endedDown(kept)?kept.pc.slice(0,kept.pc.lastIndexOf('|')):undefined
}
const statBonus=(g,key)=>(g?.advances||[]).filter(a=>a.stat===key).length

// What the session used when it started. Later sheet, friend or manuscript
// edits do not change it. The GM notes are copied for the GM only.
export function startSession(c,focus,withFriend=true){
  playCheck(!liveSession(c),'이미 진행 중인 회차가 있어요. 먼저 이어서 하거나 마쳐 주세요.')
  c.sessions=sessionsOf(c)
  const s=c.sessions.find(s=>s.id===focus)
  playCheck(s?.status==='draft','준비 중인 회차만 시작할 수 있어요.')
  playCheck(c.approved,'GM 승인을 받은 내 PC가 있어야 시작할 수 있어요.')
  const kit=sheetKit(c.build)
  const pcs=[{seat:'me',player:c.me.name,sheet:kit.visible(c.approved)}]
  if(c.player&&c.friend&&withFriend!==false)pcs.push({seat:'friend',player:c.player.name,sheet:kit.visible(c.friend)})
  const fell=fallenPcs(c).filter(x=>pcs.some(p=>p.seat===x.seat))
  for(const x of fell){
    playCheck(x.after,x.name+' · 지난 회차에 쓰러졌어요. 구조할지 새 PC로 바꿀지 먼저 골라 주세요.')
    playCheck(x.after==='rescue',x.name+' · 대신 나올 새 PC의 시트가 아직 없어요. 새 시트를 '+(x.seat==='me'?'승인받거나':'받거나')+' 구조로 바꿔 주세요.')
  }
  const growth=growthOf(c)
  for(const pc of pcs){
    const g=pc.seat==='me'?growth:null
    pc.mods=Object.fromEntries(kit.scores.keys.map(k=>{
      const score=Number(pc.sheet[k])+statBonus(g,k)
      return [k,pc.sheet[k]?kit.modifier(String(score))??null:null]
    }))
    if(g)pc.growth={level:g.level,advances:g.advances.map(({level,stat,move})=>({level,stat,move}))}
    // The job's base damage die, rolled by the table on a hit.
    const row=kit.rule.choices?.rows?.find(r=>r.job===pc.sheet.job)
    if(/^d\d+$/.test(row?.damage||''))pc.damage=row.damage
  }
  const parts=c.scenario?.parts||[]
  s.status='live'
  s.started={at:Date.now(),version:c.version,build:structuredClone(c.build),rule:kit.rule.name,
    pcs,opening:s.opening||c.plan?.opening||'',firstQuestion:s.firstQuestion,
    materials:linkIds(s).map(id=>parts.find(p=>p.id===id&&p.audience==='public')).filter(Boolean)
      .map(({id,kind,text})=>({id,kind,text})),
    gm:{adventure:privateText(c,'adventure'),session:privateText(c,s.id)}}
  s.play={seq:0,feed:[],facts:[],actions:[],effects:[],corrections:[],xp:{},wait:'gm',pending:{kind:'opening'},action:null}
  // HP, armor, coin and consumables start from the sheet, then from where
  // the last session left each PC.
  const saved={me:c.progress?.pc===pcKey(c.approved)?c.progress.state:null,
    friend:c.friendState?.pc===pcKey(c.friend)?c.friendState.state:null}
  s.play.state=Object.fromEntries(pcs.map(pc=>{
    const g=pc.seat==='me'?growth:null
    return [pc.seat,carryState(pcStateFrom(kit,pc.sheet,statBonus(g,'con'),statBonus(g,'str')),saved[pc.seat])]
  }).filter(([,v])=>v))
  // The rescue itself is the GM's to tell, in the opening it was going to write.
  for(const {seat} of fell){
    const st=s.play.state[seat]
    st.hp=Math.max(1,st.hp)
    st.down=false
    engineLine(s,seat,{kind:'rescue',text:'지난 회차에 쓰러졌다가 구조됨 · HP '+st.hp+'로 시작'})
    delete fallRecord(c,seat).after
  }
  if(fell.length)s.play.pending.rescued=fell.map(x=>pcLabel(pcs.find(p=>p.seat===x.seat)))
  // The replaced PC stays named for the whole session, so nobody forgets it.
  const joined=pcs.filter(p=>c.joined?.[p.seat])
  if(joined.length)s.started.joined=joined.map(p=>({pc:pcLabel(p),instead:c.joined[p.seat]}))
  for(const {seat} of joined){
    engineLine(s,seat,{kind:'join',text:'쓰러진 '+c.joined[seat]+' 대신 새로 합류함'})
    delete c.joined[seat]
  }
  return s
}
// Sessions started before the engine kept state get one from the sheets.
function stateOf(s,keep=true){
  if(s.play.state)return s.play.state
  const kit=sheetKit(s.started.build)
  const state=Object.fromEntries(s.started.pcs.map(pc=>[pc.seat,pcStateFrom(kit,pc.sheet)]).filter(([,v])=>v))
  if(keep)s.play.state=state
  return state
}

const nextId=(play,prefix)=>prefix+String(++play.seq).padStart(3,'0')
function addFeed(play,entry){
  const item={id:nextId(play,'m'),at:Date.now(),...entry}
  play.feed.push(item)
  if(play.feed.length>playKeep.feed)play.feed.splice(0,play.feed.length-playKeep.feed)
  return item
}
const rollSum=a=>a.dice.join(' + ')+(a.mod<0?' − '+(-a.mod):' + '+a.mod)+(a.bonus?' + '+a.bonus:'')+' = '+a.total
// What the table shows of one engine roll, step by step.
const rollView=a=>({label:a.label,statLabel:a.statLabel,dice:[...a.dice],mod:a.mod,bonus:a.bonus||0,total:a.total,tier:a.tier,
  result:tierText(a),...(a.damage?{damage:{...a.damage}}:{})})
const actionOpen=a=>a&&['roll','pick','choose','deal','answer','result','miss'].includes(a.stage)
const forwardFor=(play,seat)=>(play.effects||[]).find(e=>e.seat===seat&&!e.used)

// The user's line. Table talk is out of character: it never spends a roll
// or a question, and the GM answers it without moving the scene.
export function playSay(c,p){
  const s=playSession(c,p.session),{play}=s
  playCheck(play.wait==='me','GM의 응답을 기다리는 중이에요.')
  const table=p.table===true
  playCheck(table||!stateOf(s).me?.down,'내 PC가 쓰러져 있어 말하거나 행동할 수 없어요. 테이블 이야기는 할 수 있어요.')
  playCheck(table||!['roll','pick','choose','deal'].includes(play.action?.stage),'판정을 먼저 마무리해 주세요. 테이블 이야기는 할 수 있어요.')
  addFeed(play,{role:'me',text:playText(p.text,1000,'발언'),...(table?{table:true}:{})})
  play.wait='gm'
  play.pending={kind:table?'table':'reply'}
  if(!table)delete play.dice
}
// Before the GM is asked, the dice it may read are rolled and saved, so a
// failed or repeated request meets the same ones.
export function readyDice(s,random=Math.random){
  if(!diceKind(s))return false
  const task=s.play.pending,less=task.price==='less'&&!task.less
  if(less)task.less=1+Math.floor(random()*6)
  return fillDice(s.play,random)||less
}
const diceKind=s=>['reply','result','miss'].includes(s.play.pending?.kind)&&!dealOpen(s,s.play.action)&&Object.keys(stateOf(s)).length>0
// A friend's line is settled in the reply to it, its roll included.
const friendReply=play=>play.pending?.kind==='reply'&&play.pending.from==='friend'

// The roll is saved with its tier. A +1 forward is spent only when used.
export function playRoll(c,p,random=Math.random){
  const s=playSession(c,p.session),{play}=s,a=play.action
  playCheck(play.wait==='me'&&a?.stage==='roll','굴릴 판정이 없어요.')
  play.effects??=[]
  const forward=p.forward===true?forwardFor(play,a.who):null
  playCheck(p.forward!==true||forward,'쓸 수 있는 +1 보너스가 없어요.')
  if(forward){forward.used=a.id;a.bonus=1}
  const die=()=>1+Math.floor(random()*6)
  a.dice=[die(),die()]
  settleRoll(s,a)
  // Damage on a hit is the table's roll too: the job's die, once.
  const move=movesFor({build:s.started.build}).find(m=>m.id===a.move)
  const die2=s.started.pcs.find(p=>p.seat===a.who)?.damage
  if(move.damage&&a.tier!=='miss'&&die2){
    const sides=Number(die2.slice(1))
    a.damage={die:die2,roll:1+Math.floor(random()*sides)}
  }
  rollLine(s,a)
  // The foe's HP moves before the GM is asked to tell it, and a price that
  // changes the damage is picked before that.
  if(move.price&&a.tier==='weak'){a.stage='pick';play.wait='me';play.pending=null;return}
  strikeFoe(s,a)
  if(a.move==='lastBreath')breathAfter(s,a)
  nextAfterRoll(s,a)
}
// The user picks what a 7~9 shot costs. The engine settles it, then the GM tells.
export function playPick(c,p,random=Math.random){
  const s=playSession(c,p.session),{play}=s,a=play.action
  playCheck(play.wait==='me'&&a?.stage==='pick','고를 대가가 없어요.')
  playCheck(typeof p.price==='string'&&Object.hasOwn(moveOf(s,a).price,p.price)&&(p.price!=='less'||a.damage),'치를 대가를 다시 골라 주세요.')
  if(p.price==='less')a.less=1+Math.floor(random()*6)
  payPrice(s,a,p.price)
  strikeFoe(s,a)
  nextAfterRoll(s,a)
}
const moveOf=(s,a)=>movesFor({build:s.started.build}).find(m=>m.id===a.move)
function payPrice(s,a,price){
  a.choice=price
  return addFeed(s.play,{role:a.who==='friend'?'friend':'me',action:a.id,text:'사격의 대가 · '+moveOf(s,a).price[price].label})
}
// The damage a roll really deals: a price paid in damage counts on a 7~9 only.
const dealt=a=>a.damage&&{...a.damage,...(a.tier==='weak'&&a.choice==='less'&&a.less?{less:a.less}:{})}
const foesOf=s=>s.play.foes??=[]
const foeLine=(s,foe,text)=>addFeed(s.play,{role:'table',change:{foe:foe.id,kind:'foe'},text:foe.name+' · '+text})
const foeStep=(s,step)=>{const {foe,text}=stepFoe(foesOf(s),step,nextId(s.play,'n'));return foeLine(s,foe,text)}
// A roll's damage on the foe it aimed at, once. Sessions from before 0.14 aim
// at nobody, and their damage stays a number the GM tells.
function strikeFoe(s,a){
  const foe=a.damage&&a.target&&foesOf(s).find(f=>f.id===a.target.id)
  if(!foe||a.hit)return ''
  const {text,...hit}=hitFoe(foe,dealt(a))
  a.hit=hit
  foeLine(s,foe,text)
  return text
}
// A corrected or voided hit gives the foe its HP back.
function unstrikeFoe(s,a){
  const foe=a.hit&&foesOf(s).find(f=>f.id===a.hit.id),h=a.hit
  delete a.hit
  if(!foe||h.from===h.to)return ''
  const from=foe.hp
  foe.hp=Math.min(foe.maxHp,foe.hp+h.from-h.to)
  return foe.name+' HP '+from+' → '+foe.hp
}
function rollLine(s,a){
  const {play}=s
  const sign=a.mod<0?String(a.mod):'+'+a.mod
  // A friend's roll carries its PC's name so the table sees whose it was.
  const pc=a.who==='friend'?s.started.pcs.find(p=>p.seat==='friend')?.sheet?.name:''
  return addFeed(play,{role:'table',action:a.id,roll:{...rollView(a),...(pc?{pc}:{})},text:(pc?pc+' · ':'')+a.label+' · '+a.statLabel+' '+sign+(a.bonus?' · 보너스 +1':'')+'　'+rollSum(a)+'　'+tierText(a)+
    (a.damage?' · 피해 '+a.damage.die+' → '+a.damage.roll:'')})
}
// A last breath ends at once on 10+ or a miss. On 7~9 Death offers a deal,
// and the PC stays at 0 HP until its player answers.
function breathAfter(s,a){
  if(a.tier==='weak')return
  breathEnd(s,a,a.tier!=='miss',a.tier==='miss'?'마지막 숨 실패 · 쓰러짐':'마지막 숨 · HP 1로 버팀')
}
function breathEnd(s,a,lives,text){
  const st=stateOf(s)[a.who]
  if(!st)return
  if(lives)st.hp=Math.max(st.hp,1)
  st.down=!lives
  delete st.falling
  engineLine(s,a.who,{kind:'breath',text})
}
// Sessions from before 0.12.3 already gave the 1 HP back, so they have none.
const dealOpen=(s,a)=>a?.move==='lastBreath'&&a.tier==='weak'&&!a.deal&&stateOf(s)[a.who]?.hp===0
function settleDeal(s,accept){
  const {play}=s,a=play.action
  a.deal=accept?'accept':'refuse'
  breathEnd(s,a,accept,accept?'거래를 받아들임 · HP 1로 버팀':'거래를 거절함 · 쓰러짐')
  a.stage='result'
  play.wait='gm'
  play.pending={kind:'result',tier:a.tier}
}
// The user answers for their own PC only; the friend answers in their turn.
export function playDeal(c,p){
  const s=playSession(c,p.session),{play}=s,a=play.action
  playCheck(play.wait==='me'&&a?.stage==='deal','답할 거래가 없어요.')
  playCheck(a.who==='me','친구 PC의 거래는 친구에게 물어봐 주세요.')
  playCheck(typeof p.accept==='boolean','거래를 받아들일지 골라 주세요.')
  settleDeal(s,p.accept)
}
// One engine line in the record, named by the PC it changed.
function engineLine(s,seat,change){
  const pc=s.started.pcs.find(p=>p.seat===seat)
  const name=pc?.sheet?.name||'PC'
  return addFeed(s.play,{role:'table',change:{seat,kind:change.kind},text:name+' · '+change.text})
}
// Opens 마지막 숨 for the next PC that harm brought to 0 HP, unless a move is
// open. seats covers harm saved before the engine marked who was falling.
function breathCheck(s,seats=[]){
  const {play}=s,st=stateOf(s)
  const seat=Object.keys(st).find(x=>st[x].hp===0&&!st[x].down&&(st[x].falling||seats.includes(x)))
  if(!seat||actionOpen(play.action))return false
  const found=movesFor({build:s.started.build}).find(m=>m.id==='lastBreath')
  if(!found)return false
  play.action={id:nextId(play,'a'),move:found.id,label:found.label,who:seat,stat:null,statLabel:'능력치 없음',mod:0,
    reason:'HP가 0이 됐어요.',results:found.results,stage:'roll'}
  play.wait='me'
  play.pending=null
  return true
}
const tierText=a=>a.results?.[a.tier]?a.results[a.tier]+(a.tier==='miss'?' · 경험치 1':''):a.tier==='miss'?'실패 · 경험치 1':a.asks?'질문 '+a.asks+'개':a.tier==='strong'?'완전한 성공':'부분 성공'
function settleRoll(s,a){
  a.total=a.dice[0]+a.dice[1]+a.mod+(a.bonus||0)
  a.tier=tierOf(a.total)
  const move=movesFor({build:s.started.build}).find(m=>m.id===a.move)
  a.asks=move.asks?.[a.tier]||0
  a.asked??=[]
}
function nextAfterRoll(s,a){
  const {play}=s
  if(a.tier==='miss')play.xp[a.who]=(play.xp[a.who]||0)+1
  if(a.asks){a.stage='choose';play.wait='me';play.pending=null}
  else{a.stage='result';play.wait='gm';play.pending={kind:'result',tier:a.tier}}
}

// A chosen question is spent before its answer is asked for. Stopping early
// gives up the rest.
export function playChoose(c,p){
  const s=playSession(c,p.session),{play}=s,a=play.action
  playCheck(play.wait==='me'&&a?.stage==='choose','고를 질문이 없어요.')
  playCheck(p.question===null||a.asked.length<a.asks,'이 판정의 질문을 모두 썼어요. 질문 그만하기로 마쳐 주세요.')
  const move=movesFor({build:s.started.build}).find(m=>m.id===a.move)
  if(p.question===null){
    a.unused=Math.max(0,a.asks-a.asked.length)
    addFeed(play,{role:'table',action:a.id,text:a.label+' · 남은 질문 '+a.unused+'개를 쓰지 않았어요.'})
    finishAction(play,move)
    return
  }
  playCheck(Number.isInteger(p.question)&&move.questions[p.question]&&!a.asked.includes(p.question),'질문을 다시 골라 주세요.')
  a.asked.push(p.question)
  addFeed(play,{role:a.who==='friend'?'friend':'me',action:a.id,text:'질문 · '+move.questions[p.question]})
  a.stage='answer'
  play.wait='gm'
  play.pending={kind:'answer',question:move.questions[p.question]}
}
function finishAction(play,move){
  const a=play.action
  if(move?.after&&a.asked?.length)(play.effects??=[]).push({id:nextId(play,'e'),seat:a.who,text:move.after,from:a.id})
  a.stage='done'
  a.doneAt=play.seq
  play.actions.push(a)
  play.action=null
  play.wait='me'
  play.pending=null
}

// Models read people by name, never by seat: a PC is “리안(하늘)”, its
// player's name in brackets. Seats stay inside the engine.
const pcLabel=pc=>(pc?.sheet?.name||pc?.player||'PC')+(pc?.player&&pc?.sheet?.name?'('+pc.player+')':'')
function speakers(c,s){
  const pc=seat=>s.started.pcs.find(p=>p.seat===seat)
  return {gm:(c.gm?.name||'GM')+'(GM)',me:pcLabel(pc('me')),friend:pcLabel(pc('friend')),table:'테이블'}
}
const namedPcs=s=>s.started.pcs.map(({seat,...pc})=>{
  const st=stateLine(stateOf(s)[seat])
  return {pc:pcLabel(pc),...pc,...(st?{state:st}:{})}
})
// A model names a PC by label or by sheet name.
function seatOf(c,s,to){
  const who=speakers(c,s)
  const pc=s.started.pcs.find(p=>who[p.seat]===to||p.sheet?.name===to)
  playCheck(pc,'대상 PC를 확인해 주세요: '+String(to).slice(0,40))
  return pc.seat
}
function recentLines(c,s){
  const who=speakers(c,s)
  return s.play.feed.slice(-playKeep.context).map(({role,text,table})=>({who:who[role]||role,text,...(table?{table}:{})}))
}

// Foes come in with the scene or a result, in rules the table rolls for.
const foesOpen=s=>['opening','reply','result','miss'].includes(s.play.pending?.kind)&&movesFor({build:s.started.build}).length>0
// The keys this reply may use, beside say.
function gmKeys(s){
  const {kind}=s.play.pending,dice=diceKind(s)
  return ['say',...(kind==='table'?[]:['facts']),
    ...(kind==='reply'&&movesFor({build:s.started.build}).length?[friendReply(s.play)?'check':'move']:[]),
    ...(foesOpen(s)?['foes']:[]),...(dice?['harm']:[]),...(dice||kind==='harm'?['changes']:[]),'note']
}
// What a PC adds to its dice: modifiers with debilities taken off, its damage
// die and an unspent +1.
function rollerOf(s,seat){
  const {play}=s,pc=s.started.pcs.find(p=>p.seat===seat),forward=forwardFor(play,seat)
  return {mods:Object.fromEntries(Object.entries(pc.mods).map(([k,v])=>[k,(v??0)-debilityPenalty(stateOf(s)[seat],k)])),
    ...(pc.damage?{damage:pc.damage}:{}),...(forward?{forward:forward.text}:{})}
}
const dealText={accept:'받아들임',refuse:'거절'}
// What the GM model reads. GM notes are its own; the friend never gets them.
export function gmInput(c,s){
  const {play,started}=s
  const defs=movesFor({build:started.build})
  const byFriend=friendReply(play)
  // What the friend already chose to pay if a shot comes to 7~9.
  const price=byFriend&&play.pending.price
  const moves=defs.filter(m=>!m.engine).map(({id,label,when,stat,stats,strong,weak,open,price:prices,damage,counter,questions})=>({id,label,when,strong,weak:prices&&byFriend?price?'명중하고, 플레이어가 미리 고른 대가를 치른다: '+prices[price].text:open:weak,...(stats?{stats}:{}),...(damage?{target:true}:{}),
    // The friend's roll is settled in this reply, so its parts come along.
    ...(byFriend?{...(stats?{}:{stat}),...(damage?{damage}:{}),...(counter?{counter}:{}),...(questions?{questions:Object.fromEntries(questions.entries())}:{})}:{})}))
  const a=play.action
  // What the friend's prepared damage would do to each foe, already worked out.
  const die=byFriend&&moves.length&&started.pcs.find(p=>p.seat==='friend')?.damage,first=play.dice?.rows[play.dice.used]
  const foes=foeView(play.foes||[],die&&first?{die,roll:first[die]}:null,play.pending.less)
  // A judgment that just ended stays in view so the GM does not reopen it.
  const last=!a&&play.actions.at(-1)
  const recentDone=last&&!last.void&&last.dice&&play.seq-(last.doneAt??0)<=8
  const def=x=>defs.find(m=>m.id===x.move)
  const who=speakers(c,s)
  // A reply or table question names the PC whose line it answers.
  const {from,harm,price:_,less,...task}=play.pending
  // After harm, the GM gets what the engine rolled and tells it from there.
  if(harm)task.harm=harm.map(({seat,die,roll,bonus,armor,taken,from:hpFrom,to,max,reason})=>({pc:who[seat],die,roll,
    ...(bonus?{bonus}:{}),armor,taken,hp:hpFrom+' → '+to+' / '+max,...(to===0?{fallen:true}:{}),...(taken===0?{blocked:true}:{}),reason}))
  return {session:focusLabel(c,s.id),rule:started.rule,pcs:namedPcs(s),...(started.joined?{joined:started.joined}:{}),opening:started.opening,firstQuestion:started.firstQuestion,
    materials:started.materials,gmNotes:started.gm,previous:previousSessions(c,s.id,true),...(foes.length?{foes}:{}),
    facts:play.facts.map(f=>f.text),recent:recentLines(c,s),
    task:{...task,...(['reply','table','harm'].includes(task.kind)?{from:who[from||'me']}:{}),allowed:gmKeys(s)},moves:play.pending.kind==='reply'?moves:[],
    ...(play.dice&&diceKind(s)?{dice:diceView(play,byFriend&&moves.length>0)}:{}),
    ...(byFriend&&moves.length?{roller:{...rollerOf(s,'friend'),...(price?{price:defs.find(m=>m.price).price[price].label,...(less?{less}:{})}:{})}}:{}),
    ...(a?{action:{move:a.label,stat:a.statLabel,who:who[a.who],reason:a.reason,
      ...(a.dice?{engine:'테이블 엔진이 굴린 값. 바꾸지 않는다.',roll:rollSum(a),total:a.total,tier:a.tier,result:tierText(a)}:{}),
      outcome:a.deal?(a.deal==='accept'?'거래를 받아들여 HP 1로 버틴다':'거래를 거절하고 쓰러진다'):a.choice?'명중하고, 플레이어가 고른 대가를 치른다: '+def(a).price[a.choice].text:a.tier&&a.tier!=='miss'?(a.tier==='weak'&&def(a)?.open)||def(a)?.[a.tier]:undefined,
      ...(a.choice?{choice:def(a).price[a.choice].label}:{}),
      ...(dealOpen(s,a)||a.deal?{deal:a.deal?dealText[a.deal]:a.stage==='deal'?'답을 기다리는 중':'조건 제시'}:{}),
      ...(a.target?{target:a.target.name}:{}),
      ...(a.damage?{damage:Math.max(0,a.damage.roll-(dealt(a).less||0))+' ('+a.damage.die+')'}:{}),...(a.hit?{hit:hitView(a.hit)}:{}),
      ...(a.tier==='weak'&&def(a)?.counter?{counter:true}:{}),
      ...(a.asks?{asked:a.asked.map(i=>def(a).questions[i]),questionsLeft:a.asks-a.asked.length}:{})}}:{}),
    ...(recentDone?{lastAction:{move:last.label,result:tierText(last),...(last.deal?{deal:dealText[last.deal]}:{}),...(last.choice?{choice:def(last).price[last.choice].label}:{}),status:'끝난 판정',
      ...(last.asks?{asked:last.asked.map(i=>def(last).questions[i]),questionsUnused:last.unused||0}:{})}}:{}),
    ...(play.corrections?.length?{corrections:play.corrections.slice(-5).map(({label,reason,text})=>({label,reason,text}))}:{})}
}

export function parseGm(c,s,data){
  const {kind}=s.play.pending
  const keys=Object.keys(data||{})
  playCheck(keys.every(k=>['say','facts','move','check','note','harm','changes','foes'].includes(k)),'GM 응답 형식 오류')
  const say=playText(plainText(data.say),1500,'GM 발언')
  const note=data.note==null||data.note===''?'':playText(plainText(data.note),300,'테이블 메모')
  const facts=data.facts??[]
  playCheck(Array.isArray(facts)&&facts.length<=5&&(kind!=='table'||!facts.length),'사실 목록 오류')
  for(const f of facts)playText(f,300,'사실')
  playCheck(!data.foes?.length||foesOpen(s),'지금은 적을 등록할 수 없어요.')
  const foes=parseFoes(s.play.foes||[],data.foes??[],s.started.pcs.flatMap(p=>[pcLabel(p),p.sheet?.name].filter(Boolean)))
  let move=null
  if(data.move!=null){
    // A move answers what a player just did, never the opening or table talk.
    playCheck(kind==='reply','지금은 판정을 요청할 수 없어요.')
    playCheck(!friendReply(s.play),'친구 PC의 판정은 move가 아니라 check로 이 응답에서 끝내요.')
    const found=movesFor({build:s.started.build}).find(m=>m.id===data.move?.id)
    playCheck(found&&!found.engine,'지원하지 않는 판정이에요.')
    playCheck(Object.keys(data.move).every(k=>['id','reason','stat','target'].includes(k)),'판정 형식 오류')
    const stat=found.stats?data.move.stat:found.stat
    playCheck(found.stats?found.stats.includes(stat):data.move.stat==null||data.move.stat===found.stat,statHint('move',found))
    move={found,stat,reason:playText(data.move.reason,300,'판정 이유'),...(found.damage?{target:aimFoe(foes.known,data.move.target,'move').name}:{})}
  }
  // Lasting facts only: a few per reply, none the table already holds.
  const known=new Set(s.play.facts.map(f=>f.text))
  const kept=[...new Set(facts.map(f=>f.trim()))].filter(f=>!known.has(f)).slice(0,factsPerReply)
  // The dice are spent in the order they are read: the check, then harm.
  const dice=diceReader(s.play)
  const check=data.check==null?null:parseCheck(s,data.check,dice,foes.known)
  const {harm,changes}=parseStateChanges(c,s,data,kind,dice)
  // 7-9 on 대결 always costs a counterattack, even when the foe drops: the
  // model tends to forgive it, so the rule is held here and not by wording.
  const fight=check||(kind==='result'?s.play.action:null)
  if(fight?.tier==='weak'&&stateOf(s)[fight.who]&&movesFor({build:s.started.build}).find(m=>m.id===fight.move)?.counter)
    playCheck(harm.some(h=>h.seat===fight.who),fight.label+' 부분 성공이라 적의 반격이 먼저 들어왔어요. harm에 '+speakers(c,s)[fight.who]+'의 피해를 써요.')
  // My PC's move stops the scene before anything else happens to it.
  playCheck(!harm.length||!move,'move로 판정을 요청한 응답에서는 피해를 함께 쓰지 않아요. 판정 결과가 나온 뒤에 이어 가요.')
  return {say,facts:kept,move,check,harm,changes,foes:foes.steps,spent:dice.log,...(note?{note}:{})}
}
const modText=n=>n<0?'−'+(-n):'+'+n
// A friend PC's finished roll. The GM read the dice and did the sum; anything
// that differs from the engine's own sends the reply back with the right one.
// What the retry needs to hear: which key, and what it may hold.
function statHint(key,found){
  return found.label+'의 '+key+'.stat에는 '+(found.stats||[found.stat]).join('·')+(found.stats?' 중 하나를 꼭 써요.':'를 써요.')
}
function parseCheck(s,x,dice,foes){
  const {play}=s
  playCheck(friendReply(play),'check는 친구 PC의 발언에 답할 때만 써요. 내 PC의 판정은 move로 요청해요.')
  playCheck(Object.keys(x).every(k=>['id','stat','reason','total','tier','forward','damage','asked','target','fallen'].includes(k)),'check 형식 오류')
  const found=movesFor({build:s.started.build}).find(m=>m.id===x.id)
  playCheck(found&&!found.engine,'지원하지 않는 판정이에요.')
  const stat=found.stats?x.stat:found.stat
  playCheck(found.stats?found.stats.includes(stat):x.stat==null||x.stat===found.stat,statHint('check',found))
  const foe=found.damage?aimFoe(foes,x.target,'check'):null
  const a=newAction(s,{found,stat,reason:playText(x.reason,300,'판정 이유')},'friend')
  if(foe)a.target={name:foe.name}
  playCheck(x.forward!==true||forwardFor(play,'friend'),'쓸 수 있는 +1 보너스가 없어요.')
  if(x.forward===true)a.bonus=1
  a.dice=[...dice.take('2d6',a.label)]
  settleRoll(s,a)
  playCheck(x.total===a.total&&x.tier===a.tier,'첫 칸의 2d6은 '+a.dice.join(', ')+'이고 수정치 '+modText(a.mod)+(a.bonus?', 보너스 +1':'')+'이라 total='+a.total+', tier='+a.tier+'예요.')
  if(found.price&&a.tier==='weak'&&play.pending.price){a.choice=play.pending.price;if(play.pending.less)a.less=play.pending.less}
  const die=s.started.pcs.find(p=>p.seat==='friend')?.damage
  if(found.damage&&a.tier!=='miss'&&die){
    a.damage={die,roll:dice.take(die,a.label+' 피해',true)}
    playCheck(x.damage===a.damage.roll,'맞혔으니 2d6을 읽은 첫 칸의 '+die+'를 읽어 damage='+a.damage.roll+'예요.')
    // The engine's own sum decides whether the foe stands.
    const h=hitFoe(foe,dealt(a))
    playCheck((x.fallen===true)===(h.to===0),foe.name+' · '+h.text+'. '+(h.to===0?'쓰러졌으니 check.fallen=true로 쓰고 쓰러지는 장면을 써요.':'아직 서 있으니 check.fallen을 빼고 버티는 장면을 써요.'))
  }
  // A damage value on a miss is a leftover; the engine's own result has none.
  const asked=Array.isArray(x.asked??[])?(x.asked??[]).map(i=>/^\d$/.test(i)?Number(i):i):null
  playCheck(Array.isArray(asked)&&asked.length<=a.asks&&new Set(asked).size===asked.length&&asked.every(i=>Number.isInteger(i)&&found.questions[i]),
    a.asks?'asked에는 questions의 번호를 '+a.asks+'개까지 써요.':'이 판정에는 asked를 쓰지 않아요.')
  a.asked=[...asked]
  return a
}
// Harm and other sheet changes. The GM picks the die for the danger and reads
// it from the next row; the engine works the hit out again and keeps its own
// numbers. All of it is tried on a copy first, in the order it will apply.
const harmLimit=2,changeLimit=4
function parseStateChanges(c,s,data,kind,dice){
  const harm=data.harm??[],changes=data.changes??[]
  playCheck(Array.isArray(harm)&&harm.length<=harmLimit&&Array.isArray(changes)&&changes.length<=changeLimit,'피해·변화 목록 오류')
  if(!harm.length&&!changes.length)return {harm:[],changes:[]}
  playCheck(['reply','result','miss','harm'].includes(kind),'지금은 피해나 수치 변화를 요청할 수 없어요.')
  playCheck(!dealOpen(s,s.play.action),'거래에 답하기 전에는 피해나 수치 변화를 요청할 수 없어요. 조건만 제시해 주세요.')
  playCheck(kind!=='harm'||!harm.length,'엔진이 굴린 피해를 이야기로 옮길 차례예요. 새 피해는 다음 장면에서 요청해요.')
  const states=structuredClone(stateOf(s))
  const int=(v,lo,hi)=>v==null?0:(playCheck(Number.isInteger(v)&&v>=lo&&v<=hi,'수치 범위를 확인해 주세요.'),v)
  const harmOut=harm.map(h=>{
    playCheck(h&&Object.keys(h).every(k=>['to','die','roll','bonus','piercing','ignoreArmor','taken','fallen','reason'].includes(k)),'피해 형식 오류')
    const seat=seatOf(c,s,h.to)
    playCheck(states[seat],'이 PC에는 엔진이 관리하는 HP가 없어요.')
    playCheck(harmDice.includes(h.die),'피해 주사위는 '+harmDice.join('·')+' 중 하나예요.')
    const reason=playText(plainText(h.reason),200,'피해 이유')
    const hit={kind:'harm',die:h.die,roll:dice.take(h.die,'피해 · '+reason),bonus:int(h.bonus,-3,6),piercing:int(h.piercing,0,5),ignoreArmor:h.ignoreArmor===true}
    const r=changeState(states[seat],hit)
    playCheck(h.roll===hit.roll&&h.taken===r.taken&&(!r.from||(h.fallen===true)===(r.to===0)),
      '차례인 칸으로 계산하면 '+r.text+', roll='+hit.roll+', taken='+r.taken+(r.from&&r.to===0?', fallen=true':', fallen 없음')+'이에요.')
    return {seat,...hit,reason}
  })
  const changeOut=changes.map(x=>{
    playCheck(x&&Object.keys(x).every(k=>['to','kind','amount','item','debility','on','reason'].includes(k)),'변화 형식 오류')
    const seat=seatOf(c,s,x.to)
    playCheck(['hp','coin','item','debility'].includes(x.kind),'바꿀 수 있는 건 hp·coin·item·debility예요.')
    // HP goes down only through harm, which the engine rolls.
    if(x.kind==='hp')playCheck(Number.isInteger(x.amount)&&x.amount>0&&x.amount<=30,'HP는 회복만 적어요. 피해는 harm으로 요청해요.')
    if(x.kind==='coin')int(x.amount,-1000,1000)
    if(x.kind==='item')int(x.amount,-10,10)
    const change={seat,kind:x.kind,...(x.amount!=null?{amount:x.amount}:{}),...(x.item!=null?{item:String(x.item)}:{}),
      ...(x.debility!=null?{debility:String(x.debility)}:{}),...(x.on===false?{on:false}:{}),reason:playText(plainText(x.reason),200,'변화 이유')}
    changeState(states[seat],change)
    return change
  })
  return {harm:harmOut,changes:changeOut}
}
export const factsPerReply=3

// A move as it stands before its dice. A debility takes 1 off its ability.
function newAction(s,{found,stat,reason},who){
  const pc=s.started.pcs.find(p=>p.seat===who),weak=debilityPenalty(stateOf(s)[who],stat)
  return {move:found.id,label:found.label,who,stat,
    statLabel:sheetKit(s.started.build).labels[stat]+(weak?' (약화 −1)':''),mod:(pc.mods[stat]??0)-weak,reason}
}
const aimed=(s,name)=>{const f=foesOf(s).find(f=>f.name===name);return {id:f.id,name:f.name}}
// Apply one GM reply. The state before it is kept so 다시 받기 can replace
// the words without touching dice or spent questions. Nothing is rolled here:
// parseGm already read every die from the set saved before the request.
export function applyGm(c,s,reply){
  const {play}=s
  const before={wait:play.wait,pending:play.pending,action:structuredClone(play.action),facts:play.facts.length,
    effects:structuredClone(play.effects??=[]),actions:play.actions.length,feed:play.feed.at(-1)?.id||null,
    state:structuredClone(stateOf(s)),xp:{...play.xp},dice:structuredClone(play.dice),foes:structuredClone(foesOf(s))}
  const kind=play.pending.kind
  const from=play.pending.from
  const who=from==='friend'?'friend':'me'
  // A friend's roll is on the table before the GM tells what came of it.
  const a=reply.check,rolled=[],steps=reply.foes||[]
  if(a){
    a.id=nextId(play,'a')
    for(const x of steps)rolled.push(foeStep(s,x))
    if(a.target)a.target=aimed(s,a.target.name)
    if(a.bonus)forwardFor(play,'friend').used=a.id
    rolled.push(rollLine(s,a))
    if(a.choice)payPrice(s,a,a.choice)
    strikeFoe(s,a)
    const def=movesFor({build:s.started.build}).find(m=>m.id===a.move)
    for(const i of a.asked)addFeed(play,{role:'friend',action:a.id,text:'질문 · '+def.questions[i]})
    if(a.asks)a.unused=a.asks-a.asked.length
    if(a.tier==='miss')play.xp.friend=(play.xp.friend||0)+1
  }
  spendDice(play,reply.spent||[])
  const line=addFeed(play,{role:'gm',text:reply.say,...(kind==='table'?{table:true}:{}),...(reply.note?{note:reply.note}:{})})
  play.undo={...before,line:line.id,first:(rolled[0]||line).id}
  for(const text of reply.facts)play.facts.push({id:nextId(play,'f'),text,from:line.id})
  play.wait='me'
  play.pending=null
  if(!a)for(const x of steps)foeStep(s,x)
  if(reply.move){
    play.action={id:nextId(play,'a'),...newAction(s,reply.move,who),...(reply.move.target?{target:aimed(s,reply.move.target)}:{}),stage:'roll'}
    line.action=play.action.id
  }else if(a){
    play.action=a
    finishAction(play,movesFor({build:s.started.build}).find(m=>m.id===a.move))
  }else if(kind==='answer'){
    const a=play.action
    a.stage='choose'
    if(a.asked.length>=a.asks)finishAction(play,movesFor({build:s.started.build}).find(m=>m.id===a.move))
  }else if(kind==='result'||kind==='miss'){
    // The GM has named Death's terms; now the PC's player decides.
    if(dealOpen(s,play.action)){play.action.stage='deal';play.action.terms=reply.say}
    else finishAction(play)
  }
  // The engine's own numbers for harm and the other changes follow the words,
  // each on its own line.
  const st=stateOf(s)
  for(const h of reply.harm){
    const r=changeState(st[h.seat],h)
    if(r.to===0&&!st[h.seat].down)st[h.seat].falling=true
    engineLine(s,h.seat,{kind:'harm',text:r.text+' · '+h.reason})
  }
  for(const x of reply.changes)engineLine(s,x.seat,{kind:x.kind,text:changeState(st[x.seat],x).text+' · '+x.reason})
  play.undo.last=play.feed.at(-1).id
  // 마지막 숨 opens once the fall is told, and for a second PC once the first
  // is settled. Sessions from 0.12 may still wait for harm to be told.
  if(!actionOpen(play.action))breathCheck(s,kind==='harm'?play.undo.pending.harm.map(h=>h.seat):[])
}
// The last GM reply can be asked again while only engine lines follow it.
function redoOpen(play){
  const u=play.undo
  if(!u||play.wait!=='me')return false
  if(u.last)return play.feed.at(-1)?.id===u.last
  const i=play.feed.findIndex(m=>m.id===u.line)
  return i>=0&&play.feed.slice(i+1).every(m=>m.change)
}

// 다시 받기 for the last GM reply only, before anyone answered it.
export function undoGm(s){
  const {play}=s,u=play.undo
  playCheck(redoOpen(play),'다시 받을 수 있는 건 아직 아무도 답하지 않은 마지막 GM 발언이에요.')
  play.feed.splice(play.feed.findIndex(m=>m.id===(u.first||u.line)))
  if(u.state)play.state=u.state
  if(u.xp)play.xp=u.xp
  if(u.foes)play.foes=u.foes
  play.facts.length=u.facts
  play.wait=u.wait;play.pending=u.pending;play.action=u.action
  // A forward granted by the undone answer goes with it.
  if(Array.isArray(u.effects))play.effects=u.effects
  else if(u.effects!==undefined)play.effects.length=u.effects
  // The same dice wait for the new reply.
  if(u.dice)play.dice=u.dice
  if(u.actions!==undefined)play.actions.length=u.actions
  delete play.undo
}

// The friend speaks for their own PC only, from what was said in the open.
// The friend reads every line by its writer's name, its own PC's included.
export function friendInput(c,s){
  const {play,started}=s
  const pcs=namedPcs(s),mine=pcLabel(started.pcs.find(p=>p.seat==='friend'))
  return {session:focusLabel(c,s.id),rule:started.rule,you:pcs.find(p=>p.pc===mine),
    party:pcs.filter(p=>p.pc!==mine),...(started.joined?{joined:started.joined}:{}),opening:started.opening,previous:previousSessions(c,s.id,false),
    ...(play.foes?.length?{foes:foeView(play.foes)}:{}),facts:play.facts.map(f=>f.text),recent:recentLines(c,s),
    ...(friendDeal(play)?{deal:{move:play.action.label,terms:play.action.terms,accept:'HP 1로 버틴다',refuse:'쓰러진다'}}:pricesFor(s)?{price:Object.fromEntries(Object.entries(pricesFor(s)).map(([k,v])=>[k,v.text]))}:{})}
}
const pricesFor=s=>movesFor({build:s.started.build}).find(m=>m.price)?.price
const friendDeal=play=>play.action?.stage==='deal'&&play.action.who==='friend'
// A friend's line, and its answer when Death is waiting for one.
export function parseFriend(s,data){
  const deal=friendDeal(s.play)
  // A price is worth nothing outside a shot, so a stray one is dropped.
  const {price,...rest}=data||{},prices=!deal&&pricesFor(s)
  playCheck((price===undefined||prices)&&Object.keys(rest).sort().join()===(deal?'deal,say':'say')&&typeof data.say==='string'&&data.say.trim()&&data.say.length<=1000,'친구 발언 형식 오류')
  playCheck(!deal||['accept','refuse'].includes(data.deal),'거래에 대한 답은 accept나 refuse예요.')
  return {...rest,...(prices&&typeof price==='string'&&Object.hasOwn(prices,price)?{price}:{})}
}
export function friendTurn(c,s,{say,deal,price}){
  const {play}=s
  friendCheck(s)
  addFeed(play,{role:'friend',text:playText(plainText(say),1000,'친구 발언')})
  if(friendDeal(play)){settleDeal(s,deal==='accept');return}
  play.wait='gm'
  // A judgment asked for in reply to this line is the friend's PC's own.
  play.pending={kind:'reply',from:'friend',...(price?{price}:{})}
  delete play.dice
}
export function friendCheck(s){
  playCheck(s.play.wait==='me'&&(!actionOpen(s.play.action)||friendDeal(s.play)),'판정 중에는 친구에게 차례를 넘길 수 없어요.')
  playCheck(s.started.pcs.some(p=>p.seat==='friend'),'이 회차에 함께한 친구 PC가 없어요.')
  playCheck(!stateOf(s).friend?.down,'친구 PC가 쓰러져 있어 차례를 넘길 수 없어요.')
}

// Closing keeps the facts and settlement whether or not a recap follows.
// End-of-session XP goes to the user's PC once, here; friends keep theirs
// in the session record only.
export function closeSession(c,p){
  const s=playSession(c,p.session,true),{play}=s
  playCheck(play.wait==='me'&&!actionOpen(play.action),'GM의 응답이나 판정을 먼저 마무리해 주세요.')
  const family=familyOf(s.started.build)
  const questions=sessionEndQuestions[family]||[]
  const answers=p.endQuestions??[]
  playCheck(Array.isArray(answers)&&answers.length<=questions.length&&answers.every(x=>typeof x==='boolean'),'마무리 질문을 다시 확인해 주세요.')
  for(const [seat,x] of Object.entries(play.state||{}))if(x.hp===0&&!x.down)engineLine(s,seat,{kind:'fall',text:'HP 0으로 회차를 마쳐 쓰러짐'})
  const end=answers.filter(Boolean).length
  if(end)play.xp.me=(play.xp.me||0)+end
  s.status='closed'
  delete play.paused
  s.close={at:Date.now(),settle:Object.entries(play.xp).map(([seat,xp])=>({seat,xp})),
    ...(questions.length?{endQuestions:questions.map((q,i)=>({q,yes:!!answers[i]}))}:{})}
  const me=s.started.pcs.find(x=>x.seat==='me').sheet
  const fresh=()=>{if(!c.progress||c.progress.pc!==pcKey(me))c.progress={pc:pcKey(me),level:1,xp:0,advances:[]}}
  if(questions.length&&play.xp.me){
    fresh()
    c.progress.xp+=play.xp.me
    s.close.applied=true
  }
  // HP, coin and consumables go on to the next session of the same PC.
  const st=play.state||{}
  if(st.me){fresh();c.progress.state=structuredClone(st.me)}
  const friend=s.started.pcs.find(x=>x.seat==='friend')
  if(st.friend&&friend)c.friendState={pc:pcKey(friend.sheet),state:structuredClone(st.friend)}
  delete play.undo
  return s
}

// The table may set a value by hand (a purchase, a rest, a correction).
// It never rolls and never opens 마지막 숨; the line says it was by hand.
export function playAdjust(c,p){
  const s=playSession(c,p.session),{play}=s
  playCheck(play.wait==='me'&&!actionOpen(play.action),'GM의 응답이나 판정을 먼저 마무리해 주세요.')
  pausedCheck(s)
  const st=stateOf(s),reason=p.reason==null||p.reason===''?'':playText(p.reason,200,'조정 이유')
  const foe=(play.foes||[]).find(f=>f.id===p.seat)
  if(foe){
    playCheck(p.kind==='hp','적은 HP만 조정할 수 있어요.')
    const r=changeState(foe,{kind:'hp',amount:Number(p.amount)})
    foeLine(s,foe,r.text+(foe.hp===0?' · 쓰러짐':'')+' · 직접 조정'+(reason?' · '+reason:''))
    delete play.undo
    return
  }
  playCheck(['me','friend'].includes(p.seat)&&st[p.seat],'조정할 PC를 확인해 주세요.')
  playCheck(['hp','coin','item','debility'].includes(p.kind),'조정할 항목을 확인해 주세요.')
  const change={kind:p.kind,...(p.amount!=null?{amount:Number(p.amount)}:{}),...(p.item!=null?{item:String(p.item)}:{}),
    ...(p.debility!=null?{debility:String(p.debility)}:{}),...(p.on===false?{on:false}:{})}
  const r=changeState(st[p.seat],change)
  engineLine(s,p.seat,{kind:p.kind,text:r.text+' · 직접 조정'+(reason?' · '+reason:'')})
  delete play.undo
}

// Level up keeps the level-1 sheet as written and records each step.
export function levelUp(c,p){
  playCheck(c.approved&&familyOf(c.build)==='dw','레벨 업은 던전월드 승인 시트에서만 할 수 있어요.')
  const g=growthOf(c)
  playCheck(g&&g.xp>=levelNeed(g.level),'경험치가 '+(g?levelNeed(g.level):8)+' 이상이어야 레벨을 올릴 수 있어요.')
  playCheck(!liveSession(c),'진행 중인 회차를 마친 뒤 레벨을 올릴 수 있어요.')
  playCheck(dwStats.includes(p.stat),'올릴 능력치를 골라 주세요.')
  playCheck(Number(c.approved[p.stat])+statBonus(g,p.stat)<18,'능력치는 18을 넘을 수 없어요.')
  const move=playText(p.move,300,'새 고급 액션')
  g.xp-=levelNeed(g.level)
  g.level++
  g.advances.push({level:g.level,stat:p.stat,move,at:Date.now()})
  return g
}

// Corrections never reroll. They change a modifier or void a move and keep
// the reason next to the original roll. Only damage a corrected hit never had
// is rolled, once. What was already spent stays, and the line says so.
export function playCorrect(c,p,random=Math.random){
  const s=playSession(c,p.session),{play}=s
  playCheck(play.wait==='me','GM의 응답이 끝난 뒤 정정할 수 있어요.')
  const reason=playText(p.reason,300,'정정 이유')
  const current=play.action?.id===p.action
  const a=current?play.action:play.actions.find(x=>x.id===p.action&&!x.void)
  playCheck(a,'정정할 판정을 찾지 못했어요.')
  playCheck(a.move!=='lastBreath','마지막 숨은 정정할 수 없어요. 결과가 정해진 뒤 HP를 ‘수치 직접 조정’에서 고쳐 주세요.')
  const move=movesFor({build:s.started.build}).find(m=>m.id===a.move)
  const wasMiss=a.tier==='miss'
  play.corrections??=[]
  let text
  if(p.kind==='void'){
    if(wasMiss&&play.xp[a.who])play.xp[a.who]--
    for(const e of play.effects||[]){if(e.used===a.id)delete e.used}
    if(play.effects)play.effects=play.effects.filter(e=>e.from!==a.id||e.used)
    a.void=true
    if(current){a.stage='void';play.actions.push(a);play.action=null}
    const back=unstrikeFoe(s,a)
    text=a.label+' 판정을 없던 일로 했어요.'+(back?' · '+back:'')
  }else{
    playCheck(p.kind==='mod'&&Number.isInteger(p.mod)&&p.mod>=-3&&p.mod<=4&&a.dice,'고칠 수정치를 확인해 주세요.')
    playCheck(!current||a.stage==='choose','진행 중인 판정은 질문을 고를 때만 수정치를 고칠 수 있어요.')
    const before={mod:a.mod,total:a.total,tier:a.tier,asks:a.asks}
    a.mod=p.mod
    settleRoll(s,a)
    if(current&&a.asks<a.asked.length){a.mod=before.mod;settleRoll(s,a);playCheck(false,'이미 고른 질문보다 줄일 수 없어요.')}
    if(wasMiss!==(a.tier==='miss'))play.xp[a.who]=Math.max(0,(play.xp[a.who]||0)+(a.tier==='miss'?1:-1))
    const notes=[]
    // A roll of damage is kept aside on a miss, so it is never rolled twice.
    if(a.tier==='miss'){
      if(a.damage){a.heldDamage=a.damage;delete a.damage}
      const back=unstrikeFoe(s,a)
      if(back)notes.push(back)
    }
    else if(move.damage&&!a.damage){
      const die=s.started.pcs.find(p=>p.seat===a.who)?.damage
      a.damage=a.heldDamage||(die?{die,roll:1+Math.floor(random()*Number(die.slice(1)))}:undefined)
      if(a.damage)notes.push('피해 '+a.damage.die+' → '+a.damage.roll)
      else delete a.damage
      strikeFoe(s,a)
    }else if(a.less&&before.tier!==a.tier){
      // The damage given up belongs to the 7~9 only.
      unstrikeFoe(s,a)
      const line=strikeFoe(s,a)
      if(line)notes.push(a.tier==='weak'?'피해 감소를 다시 적용':'피해 감소를 거둠')
    }
    // A current roll that drops to a miss now waits for the GM's move.
    if(current&&a.tier==='miss'){a.stage='result';play.wait='gm';play.pending={kind:'result',tier:'miss'}}
    else if(current&&a.asked.length>=a.asks){finishAction(play,move);notes.push('질문을 모두 써서 판정을 마침')}
    else if(!current&&move.asks)notes.push(...settleAsked(play,a,move,before.asks))
    text=a.label+' · 수정치 '+before.mod+' → '+a.mod+' · '+before.total+' → '+a.total+(before.tier!==a.tier?' ('+tierText(a)+')':'')+notes.map(n=>' · '+n).join('')
  }
  play.corrections.push({id:nextId(play,'c'),action:a.id,label:a.label,kind:p.kind,reason,text,at:Date.now()})
  addFeed(play,{role:'table',action:a.id,text:'정정 · '+text+' — '+reason})
  delete play.undo
}

// A finished 상황 파악 whose result changed: its unspent +1 follows the new
// result, while answers and a spent +1 stay as they happened.
function settleAsked(play,a,move,asksBefore){
  const notes=[],mine=(play.effects??=[]).filter(e=>e.from===a.id)
  a.unused=Math.max(0,a.asks-a.asked.length)
  if(a.tier==='miss'){
    if(mine.some(e=>!e.used)){play.effects=play.effects.filter(e=>e.from!==a.id||e.used);notes.push('쓰지 않은 보너스 +1을 거둠')}
    else if(mine.length)notes.push('이미 쓴 +1은 그대로 둠')
  }else if(a.asked.length&&!mine.length){
    play.effects.push({id:nextId(play,'e'),seat:a.who,text:move.after,from:a.id})
    notes.push('보너스 +1을 돌려줌')
  }
  if(a.asked.length>a.asks)notes.push('이미 받은 답은 그대로 둠')
  const more=a.asks-Math.max(asksBefore,a.asked.length)
  if(more>0)notes.push('끝난 판정이라 늘어난 질문 '+more+'개는 쓰지 않음')
  return notes
}

export function pauseSession(c,p,paused){
  const s=playSession(c,p.session,true),{play}=s
  playCheck(play.wait==='me'||!paused,'GM의 응답을 받은 뒤 잠시 중단할 수 있어요.')
  playCheck(!!play.paused!==paused,paused?'이미 잠시 중단했어요.':'중단한 회차가 아니에요.')
  if(paused)play.paused=Date.now()
  else delete play.paused
  addFeed(play,{role:'table',text:paused?'잠시 중단 · 차례와 남은 선택을 그대로 저장했어요.':'다시 시작'})
  delete play.undo
}

// The recap reads the session as played and the drafts that follow it.
export function recapInput(c,s){
  const drafts=sessionsOf(c).filter(x=>x.status==='draft')
  return {session:focusLabel(c,s.id),pcs:namedPcs(s),opening:s.started.opening,materials:s.started.materials,
    gmNotes:s.started.gm,...(s.play.foes?.length?{foes:foeView(s.play.foes)}:{}),facts:s.play.facts.map(f=>f.text),recent:recentLines(c,s),
    next:drafts.map(x=>({id:x.id,title:focusLabel(c,x.id),opening:x.opening,firstQuestion:x.firstQuestion,
      materials:linkIds(x).map(id=>c.scenario?.parts.find(p=>p.id===id)).filter(Boolean).map(({id,text})=>({id,text}))})),
    targets:recapTargets(c)}
}
function recapTargets(c){
  const list=[]
  for(const x of sessionsOf(c).filter(x=>x.status==='draft'))list.push('session.'+x.id+'.opening','session.'+x.id+'.firstQuestion')
  for(const p of c.scenario?.parts||[])if(p.audience==='public')list.push('scenario.'+p.id)
  return list
}
export function parseRecap(c,data){
  playCheck(Object.keys(data||{}).every(k=>['recap','gmNext','checks'].includes(k)),'회고 형식 오류')
  const recap=playText(plainText(data.recap),1500,'회고'),gmNext=playText(data.gmNext,1500,'다음 준비')
  const checks=data.checks??[]
  const targets=recapTargets(c)
  playCheck(Array.isArray(checks)&&checks.length<=10,'확인 목록 오류')
  for(const x of checks){
    playCheck(targets.includes(x?.target),'확인할 대상이 없어요.')
    playText(x.why,300,'확인 이유')
  }
  return {recap,gmNext,checks:checks.map(x=>({target:x.target,why:x.why.trim()}))}
}
// Flags go on the drafts as 'check again', never as edits.
export function applyRecap(c,s,r){
  s.close.recap=r.recap
  s.close.gmNext=r.gmNext
  for(const x of r.checks){
    const holder=x.target.startsWith('session.')?sessionsOf(c).find(d=>d.id===x.target.split('.')[1]):c.scenario
    holder.checks=[...(holder.checks||[]).filter(k=>k.target!==x.target),{target:x.target,why:x.why,from:s.id}]
  }
}
// Saving a flagged field counts as checking it.
export function clearChecks(c,targets){
  for(const holder of [c.scenario,...sessionsOf(c)])if(holder?.checks){
    holder.checks=holder.checks.filter(k=>!targets.includes(k.target))
    if(!holder.checks.length)delete holder.checks
  }
}

// Closed sessions as the next preparation reads them. gmNext only for the GM.
export function previousSessions(c,before,gm){
  const list=sessionsOf(c)
  const end=before?list.findIndex(s=>s.id===before):list.length
  return list.slice(0,end<0?list.length:end).filter(s=>s.status==='closed').slice(-2).map(s=>({
    session:focusLabel(c,s.id),facts:s.play.facts.map(f=>f.text).slice(-20),...(s.close.recap?{recap:s.close.recap}:{}),
    ...(gm&&s.close.gmNext?{gmNext:s.close.gmNext}:{})}))
}

export function playStoryView(c){
  const v=storyView(c),stored=sessionsOf(c)
  v.sessions=v.sessions.map(x=>({...x,...playView(stored.find(s=>s.id===x.id))}))
  return v
}

// Public projection of a started session. started.gm and close.gmNext stay
// on the server.
export function playView(s){
  if(!s.play)return {}
  const {started,play}=s
  const a=play.action
  return {play:{rule:started.rule,pcs:started.pcs,opening:started.opening,materials:started.materials,
    feed:play.feed,facts:play.facts,xp:play.xp,wait:play.wait,pending:play.pending?{kind:play.pending.kind}:null,
    paused:!!play.paused,effects:(play.effects||[]).filter(e=>!e.used).map(({id,seat,text})=>({id,seat,text})),
    actions:play.actions.filter(x=>x.dice&&!x.void&&x.move!=='lastBreath').slice(-8).map(({id,label,statLabel,mod,dice,total,tier})=>({id,label,statLabel,mod,dice,total,tier})),
    endQuestions:sessionEndQuestions[familyOf(started.build)]||[],
    moves:movesFor({build:started.build}).map(({id,label})=>({id,label})),
    canRedo:redoOpen(play),
    // What was prepared shows only once the turn is over and it can no longer
    // sway a choice.
    ...(play.dice&&play.wait==='me'&&!actionOpen(a)?{dice:play.dice}:{}),
    foes:play.foes||[],state:stateOf(s,false),debilities:debilityList.map(({id,label,stat})=>({id,label,stat})),
    action:a?{id:a.id,label:a.label,who:a.who,statLabel:a.statLabel,...(a.target?{target:a.target}:{}),mod:a.mod,bonus:a.bonus,tier:a.tier,reason:a.reason,stage:a.stage,dice:a.dice,total:a.total,terms:a.terms,
      damage:a.damage,...(a.stage==='pick'?{prices:Object.entries(moveOf(s,a).price).filter(([k])=>k!=='less'||a.damage).map(([id,v])=>({id,...v}))}:{}),bands:(({strong,weak,miss,damage})=>({strong,weak,...(miss?{miss}:{}),...(damage?{damage:started.pcs.find(p=>p.seat===a.who)?.damage}:{})}))(movesFor({build:started.build}).find(m=>m.id===a.move)),
      asks:a.asks,asked:a.asked,questions:a.stage==='choose'?movesFor({build:started.build}).find(m=>m.id===a.move).questions:undefined}:null},
    ...(s.close?{close:{at:s.close.at,settle:s.close.settle,...(s.close.endQuestions?{endQuestions:s.close.endQuestions}:{}),
      ...(s.close.recap?{recap:s.close.recap}:{})}}:{})}
}
