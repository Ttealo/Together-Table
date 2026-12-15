// Playing one session: start, the GM's replies, rule moves, corrections,
// closing and growth between sessions.
// Everything that decides the outcome (who waits, dice, chosen questions)
// is saved before a model is asked to describe it, so a failed or repeated
// request never rolls or spends a choice twice.
import {sheetKit} from './rules.js'
import {sessionsOf,privateText,focusLabel,storyView} from './scenario.js'

const playCheck=(ok,message='진행 상태를 다시 확인해 주세요.')=>{if(!ok)throw Error(message)}
const playText=(v,limit,label)=>{
  playCheck(typeof v==='string'&&v.trim()&&v.length<=limit,label+'은 1~'+limit+'자로 써 주세요.')
  return v.trim()
}
// Model text is shown as plain lines: bold marks and heading marks go.
const plainText=v=>typeof v==='string'?v.replace(/\*\*([^*]+?)\*\*/g,'$1').replace(/__([^_]+?)__/g,'$1').replace(/^#{1,6}\s+/gm,''):v
export const playKeep={feed:400,context:40}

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
    {id:'hack',label:'대결',stat:'str',damage:true,when:'근접한 적과 맞서 공격할 때',
      strong:'피해를 주고 반격을 피한다(또는 피해 +1d6을 더 주고 반격을 받는다)',weak:'피해를 주고 적의 반격을 받는다'},
    {id:'volley',label:'사격',stat:'dex',damage:true,when:'멀리서 노리고 쏘거나 던질 때',
      strong:'명중해 피해를 준다',weak:'명중하되 위험한 위치로 몰리기·탄약 소모·피해 감소 중 하나를 고른다'},
    {id:'defend',label:'수호',stat:'con',when:'사람이나 물건, 장소를 지킬 때',
      strong:'보호 3점을 얻어 공격 돌리기·대신 받기·반격 등에 쓴다',weak:'보호 1점'},
    {id:'spout',label:'지식 더듬기',stat:'int',when:'쌓아 둔 지식에서 무언가를 떠올릴 때',
      strong:'흥미롭고 바로 쓸모 있는 사실을 안다',weak:'흥미롭지만 어떻게 쓸지는 스스로 찾아야 한다'},
    {id:'parley',label:'협상',stat:'cha',when:'상대가 원하는 것을 지렛대로 무언가를 얻으려 할 때',
      strong:'약속만 해도 요구를 들어준다',weak:'약속에 대한 구체적인 보장을 먼저 요구한다'}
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
    materials:s.links.map(id=>parts.find(p=>p.id===id&&p.audience==='public')).filter(Boolean)
      .map(({id,kind,text})=>({id,kind,text})),
    gm:{adventure:privateText(c,'adventure'),session:privateText(c,s.id)}}
  s.play={seq:0,feed:[],facts:[],actions:[],effects:[],corrections:[],xp:{},wait:'gm',pending:{kind:'opening'},action:null}
  return s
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
const actionOpen=a=>a&&['roll','choose','answer','result','miss'].includes(a.stage)
const forwardFor=(play,seat)=>(play.effects||[]).find(e=>e.seat===seat&&!e.used)

// The user's line. Table talk is out of character: it never spends a roll
// or a question, and the GM answers it without moving the scene.
export function playSay(c,p){
  const s=playSession(c,p.session),{play}=s
  playCheck(play.wait==='me','GM의 응답을 기다리는 중이에요.')
  const table=p.table===true
  playCheck(table||!['roll','choose'].includes(play.action?.stage),'판정을 먼저 마무리해 주세요. 테이블 이야기는 할 수 있어요.')
  addFeed(play,{role:'me',text:playText(p.text,1000,'발언'),...(table?{table:true}:{})})
  play.wait='gm'
  play.pending={kind:table?'table':'reply'}
}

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
  const sign=a.mod<0?String(a.mod):'+'+a.mod
  // A friend's roll carries its PC's name so the table sees whose it was.
  const pc=a.who==='friend'?s.started.pcs.find(p=>p.seat==='friend')?.sheet?.name:''
  addFeed(play,{role:'table',action:a.id,roll:{...rollView(a),...(pc?{pc}:{})},text:(pc?pc+' · ':'')+a.label+' · '+a.statLabel+' '+sign+(a.bonus?' · 보너스 +1':'')+'　'+rollSum(a)+'　'+tierText(a)+
    (a.damage?' · 피해 '+a.damage.die+' → '+a.damage.roll:'')})
  nextAfterRoll(s,a)
}
const tierText=a=>a.tier==='miss'?'실패 · 경험치 1':a.asks?'질문 '+a.asks+'개':a.tier==='strong'?'완전한 성공':'부분 성공'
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
  const move=movesFor({build:s.started.build}).find(m=>m.id===a.move)
  if(p.question===null){
    a.unused=a.asks-a.asked.length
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
const namedPcs=s=>s.started.pcs.map(({seat,...pc})=>({pc:pcLabel(pc),...pc}))
function recentLines(c,s){
  const who=speakers(c,s)
  return s.play.feed.slice(-playKeep.context).map(({role,text,table})=>({who:who[role]||role,text,...(table?{table}:{})}))
}

// What the GM model reads. GM notes are its own; the friend never gets them.
export function gmInput(c,s){
  const {play,started}=s
  const defs=movesFor({build:started.build})
  const moves=defs.map(({id,label,when,stats,strong,weak})=>({id,label,when,strong,weak,...(stats?{stats}:{})}))
  const a=play.action
  // A judgment that just ended stays in view so the GM does not reopen it.
  const last=!a&&play.actions.at(-1)
  const recentDone=last&&!last.void&&last.dice&&play.seq-(last.doneAt??0)<=8
  const def=x=>defs.find(m=>m.id===x.move)
  const who=speakers(c,s)
  // A reply or table question names the PC whose line it answers.
  const {from,...task}=play.pending
  return {session:focusLabel(c,s.id),rule:started.rule,pcs:namedPcs(s),opening:started.opening,firstQuestion:started.firstQuestion,
    materials:started.materials,gmNotes:started.gm,previous:previousSessions(c,s.id,true),
    facts:play.facts.map(f=>f.text),recent:recentLines(c,s),
    task:{...task,...(['reply','table'].includes(task.kind)?{from:who[from||'me']}:{})},moves:play.pending.kind==='reply'?moves:[],
    ...(a?{action:{move:a.label,stat:a.statLabel,who:who[a.who],reason:a.reason,
      ...(a.dice?{engine:'테이블 엔진이 굴린 값. 바꾸지 않는다.',roll:rollSum(a),total:a.total,tier:a.tier,result:tierText(a)}:{}),
      outcome:a.tier&&a.tier!=='miss'?def(a)?.[a.tier]:undefined,
      ...(a.damage?{damage:a.damage.roll+' ('+a.damage.die+')'}:{}),
      ...(a.asks?{asked:a.asked.map(i=>def(a).questions[i]),questionsLeft:a.asks-a.asked.length}:{})}}:{}),
    ...(recentDone?{lastAction:{move:last.label,result:tierText(last),status:'끝난 판정',
      ...(last.asks?{asked:last.asked.map(i=>def(last).questions[i]),questionsUnused:last.unused||0}:{})}}:{}),
    ...(play.corrections?.length?{corrections:play.corrections.slice(-5).map(({label,reason,text})=>({label,reason,text}))}:{})}
}

export function parseGm(c,s,data){
  const {kind}=s.play.pending
  const keys=Object.keys(data||{})
  playCheck(keys.every(k=>['say','facts','move','note'].includes(k)),'GM 응답 형식 오류')
  const say=playText(plainText(data.say),1500,'GM 발언')
  const note=data.note==null||data.note===''?'':playText(plainText(data.note),300,'테이블 메모')
  const facts=data.facts??[]
  playCheck(Array.isArray(facts)&&facts.length<=5&&(kind!=='table'||!facts.length),'사실 목록 오류')
  for(const f of facts)playText(f,300,'사실')
  let move=null
  if(data.move!=null){
    // A move answers what a player just did, never the opening or table talk.
    playCheck(kind==='reply','지금은 판정을 요청할 수 없어요.')
    const found=movesFor({build:s.started.build}).find(m=>m.id===data.move?.id)
    playCheck(found,'지원하지 않는 판정이에요.')
    playCheck(Object.keys(data.move).every(k=>['id','reason','stat'].includes(k)),'판정 형식 오류')
    const stat=found.stats?data.move.stat:found.stat
    playCheck(found.stats?found.stats.includes(stat):data.move.stat==null||data.move.stat===found.stat,'판정에 쓸 능력치를 확인해 주세요.')
    move={found,stat,reason:playText(data.move.reason,300,'판정 이유')}
  }
  // Lasting facts only: a few per reply, none the table already holds.
  const known=new Set(s.play.facts.map(f=>f.text))
  const kept=[...new Set(facts.map(f=>f.trim()))].filter(f=>!known.has(f)).slice(0,factsPerReply)
  return {say,facts:kept,move,...(note?{note}:{})}
}
export const factsPerReply=3

// Apply one GM reply. The state before it is kept so 다시 받기 can replace
// the words without touching dice or spent questions.
export function applyGm(c,s,reply){
  const {play}=s
  const before={wait:play.wait,pending:play.pending,action:structuredClone(play.action),facts:play.facts.length,
    effects:(play.effects??=[]).length,actions:play.actions.length,feed:play.feed.at(-1)?.id||null}
  const kind=play.pending.kind
  const who=play.pending.from==='friend'?'friend':'me'
  const line=addFeed(play,{role:'gm',text:reply.say,...(kind==='table'?{table:true}:{}),...(reply.note?{note:reply.note}:{})})
  play.undo={...before,line:line.id}
  for(const text of reply.facts)play.facts.push({id:nextId(play,'f'),text,from:line.id})
  play.wait='me'
  play.pending=null
  if(reply.move){
    const pc=s.started.pcs.find(p=>p.seat===who)
    const {found}=reply.move
    const {stat}=reply.move
    play.action={id:nextId(play,'a'),move:found.id,label:found.label,who,stat,
      statLabel:sheetKit(s.started.build).labels[stat],mod:pc.mods[stat]??0,reason:reply.move.reason,stage:'roll'}
    line.action=play.action.id
  }else if(kind==='answer'){
    const a=play.action
    a.stage='choose'
    if(a.asked.length>=a.asks)finishAction(play,movesFor({build:s.started.build}).find(m=>m.id===a.move))
  }else if(kind==='result'||kind==='miss')finishAction(play)
}

// 다시 받기 for the last GM reply only, before anyone answered it.
export function undoGm(s){
  const {play}=s,u=play.undo
  playCheck(u&&play.feed.at(-1)?.id===u.line&&play.wait==='me','다시 받을 수 있는 건 아직 아무도 답하지 않은 마지막 GM 발언이에요.')
  play.feed.pop()
  play.facts.length=u.facts
  play.wait=u.wait;play.pending=u.pending;play.action=u.action
  // A forward granted by the undone answer goes with it.
  if(u.effects!==undefined)play.effects.length=u.effects
  if(u.actions!==undefined)play.actions.length=u.actions
  delete play.undo
}

// The friend speaks for their own PC only, from what was said in the open.
// The friend reads every line by its writer's name, its own PC's included.
export function friendInput(c,s){
  const {play,started}=s
  const pcs=namedPcs(s),mine=pcLabel(started.pcs.find(p=>p.seat==='friend'))
  return {session:focusLabel(c,s.id),rule:started.rule,you:pcs.find(p=>p.pc===mine),
    party:pcs.filter(p=>p.pc!==mine),opening:started.opening,previous:previousSessions(c,s.id,false),
    facts:play.facts.map(f=>f.text),recent:recentLines(c,s)}
}
export function friendTurn(c,s,text){
  const {play}=s
  playCheck(play.wait==='me'&&!actionOpen(play.action),'판정 중에는 친구에게 차례를 넘길 수 없어요.')
  playCheck(s.started.pcs.some(p=>p.seat==='friend'),'이 회차에 함께한 친구 PC가 없어요.')
  addFeed(play,{role:'friend',text:playText(plainText(text),1000,'친구 발언')})
  play.wait='gm'
  // A judgment asked for in reply to this line is the friend's PC's own.
  play.pending={kind:'reply',from:'friend'}
}
export function friendCheck(s){
  playCheck(s.play.wait==='me'&&!actionOpen(s.play.action),'판정 중에는 친구에게 차례를 넘길 수 없어요.')
  playCheck(s.started.pcs.some(p=>p.seat==='friend'),'이 회차에 함께한 친구 PC가 없어요.')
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
  const end=answers.filter(Boolean).length
  if(end)play.xp.me=(play.xp.me||0)+end
  s.status='closed'
  delete play.paused
  s.close={at:Date.now(),settle:Object.entries(play.xp).map(([seat,xp])=>({seat,xp})),
    ...(questions.length?{endQuestions:questions.map((q,i)=>({q,yes:!!answers[i]}))}:{})}
  if(questions.length&&play.xp.me){
    const me=s.started.pcs.find(x=>x.seat==='me').sheet
    if(!c.progress||c.progress.pc!==pcKey(me))c.progress={pc:pcKey(me),level:1,xp:0,advances:[]}
    c.progress.xp+=play.xp.me
    s.close.applied=true
  }
  delete play.undo
  return s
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
// the reason next to the original roll.
export function playCorrect(c,p){
  const s=playSession(c,p.session),{play}=s
  playCheck(play.wait==='me','GM의 응답이 끝난 뒤 정정할 수 있어요.')
  const reason=playText(p.reason,300,'정정 이유')
  const current=play.action?.id===p.action
  const a=current?play.action:play.actions.find(x=>x.id===p.action&&!x.void)
  playCheck(a,'정정할 판정을 찾지 못했어요.')
  const wasMiss=a.tier==='miss'
  play.corrections??=[]
  let text
  if(p.kind==='void'){
    if(wasMiss&&play.xp[a.who])play.xp[a.who]--
    for(const e of play.effects||[]){if(e.used===a.id)delete e.used}
    if(play.effects)play.effects=play.effects.filter(e=>e.from!==a.id||e.used)
    a.void=true
    if(current){a.stage='void';play.actions.push(a);play.action=null}
    text=a.label+' 판정을 없던 일로 했어요.'
  }else{
    playCheck(p.kind==='mod'&&Number.isInteger(p.mod)&&p.mod>=-3&&p.mod<=4&&a.dice,'고칠 수정치를 확인해 주세요.')
    playCheck(!current||a.stage==='choose','진행 중인 판정은 질문을 고를 때만 수정치를 고칠 수 있어요.')
    const before={mod:a.mod,total:a.total,tier:a.tier}
    a.mod=p.mod
    settleRoll(s,a)
    if(current&&a.asks<a.asked.length){a.mod=before.mod;settleRoll(s,a);playCheck(false,'이미 고른 질문보다 줄일 수 없어요.')}
    if(wasMiss!==(a.tier==='miss'))play.xp[a.who]=Math.max(0,(play.xp[a.who]||0)+(a.tier==='miss'?1:-1))
    if(a.tier==='miss')delete a.damage
    // A current roll that drops to a miss now waits for the GM's move.
    if(current&&a.tier==='miss'){a.stage='result';play.wait='gm';play.pending={kind:'result',tier:'miss'}}
    text=a.label+' · 수정치 '+before.mod+' → '+a.mod+' · '+before.total+' → '+a.total+(before.tier!==a.tier?' ('+tierText(a)+')':'')
  }
  play.corrections.push({id:nextId(play,'c'),action:a.id,label:a.label,kind:p.kind,reason,text,at:Date.now()})
  addFeed(play,{role:'table',action:a.id,text:'정정 · '+text+' — '+reason})
  delete play.undo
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
    gmNotes:s.started.gm,facts:s.play.facts.map(f=>f.text),recent:recentLines(c,s),
    next:drafts.map(x=>({id:x.id,title:focusLabel(c,x.id),opening:x.opening,firstQuestion:x.firstQuestion,
      materials:x.links.map(id=>c.scenario?.parts.find(p=>p.id===id)).filter(Boolean).map(({id,text})=>({id,text}))})),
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
    actions:play.actions.filter(x=>x.dice&&!x.void).slice(-8).map(({id,label,statLabel,mod,dice,total,tier})=>({id,label,statLabel,mod,dice,total,tier})),
    endQuestions:sessionEndQuestions[familyOf(started.build)]||[],
    moves:movesFor({build:started.build}).map(({id,label})=>({id,label})),
    canRedo:!!play.undo&&play.feed.at(-1)?.id===play.undo.line&&play.wait==='me',
    action:a?{id:a.id,label:a.label,who:a.who,statLabel:a.statLabel,mod:a.mod,bonus:a.bonus,tier:a.tier,reason:a.reason,stage:a.stage,dice:a.dice,total:a.total,
      damage:a.damage,bands:(({strong,weak,damage})=>({strong,weak,...(damage?{damage:started.pcs.find(p=>p.seat===a.who)?.damage}:{})}))(movesFor({build:started.build}).find(m=>m.id===a.move)),
      asks:a.asks,asked:a.asked,questions:a.stage==='choose'?movesFor({build:started.build}).find(m=>m.id===a.move).questions:undefined}:null},
    ...(s.close?{close:{at:s.close.at,settle:s.close.settle,...(s.close.endQuestions?{endQuestions:s.close.endQuestions}:{}),
      ...(s.close.recap?{recap:s.close.recap}:{})}}:{})}
}
