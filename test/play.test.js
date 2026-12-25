import test from 'node:test'
import assert from 'node:assert/strict'
import {start,changeState} from '../dist/backend.js'
import {buildSheet,sheetKit,previewReflection,previewKey,storyFields} from '../dist/frontend.js'

const ruleId='dw.kr@1',formId='dw.playbook@2'
// 지혜 16 → 수정치 +2. 주사위는 0.2 → 2, 0.5 → 4.
const stats={str:9,dex:15,con:13,int:12,wis:16,cha:8}
function character(kit,job,name){
  const s=kit.read({name,job,race:'인간',intro:'나루에서 기다린다.',secret:'개인단서_601',...stats})
  s.picks=kit.start.recommend(s)
  for(const g of kit.start.view(s).groups)if(g.text&&g.min>0)s.picks[g.key]=['직접 입력']
  return s
}
// 준비된 칸을 읽어 피해를 바르게 계산한다. from은 앞에서 이미 쓴 칸 수.
function strikes(input,list,from=0){
  const hp={}
  return list.map((x,i)=>{
    const p=input.pcs.find(p=>p.pc===x.to||p.sheet.name===x.to)
    const roll=input.dice[from+i][x.die],before=hp[p.pc]??parseInt(p.state.hp)
    const armor=x.ignoreArmor?0:Math.max(0,p.state.armor-(x.piercing||0)),taken=Math.max(0,roll+(x.bonus||0)-armor)
    hp[p.pc]=Math.max(0,before-taken)
    return {...x,roll,taken,...(before&&!hp[p.pc]?{fallen:true}:{})}
  })
}
const told=(say,list,extra={})=>input=>({say,facts:[],...extra,harm:strikes(input,list)})
// 친구 판정을 바르게 끝낸다. asked는 등급이 허락하는 만큼만 쓴다.
function checked(input,x){
  const move=input.moves.find(m=>m.id===x.id)
  const total=Number(input.dice[0]['2d6'].split('= ')[1])+input.roller.mods[x.stat||move.stat]+(x.forward?1:0)
  const tier=total>=10?'strong':total>=7?'weak':'miss'
  return {...x,total,tier,...(move.damage&&tier!=='miss'?{damage:input.dice[0][input.roller.damage]}:{})}
}
const secret='GM비밀_77',adventureSecret='전체비밀_31'

// 대상을 따로 적지 않은 공격은 튼튼한 ‘샌드백’을 노린다. target을 직접 쓰면(null 포함) 그대로 둔다.
function aimed(v,input){
  const x=v?.move||v?.check
  if(!['hack','volley'].includes(x?.id)||'target' in x)return v
  const seen=input().foes?.some(f=>f.name==='샌드백')
  return {...v,[v.move?'move':'check']:{...x,target:'샌드백'},...(seen?{}:{foes:[{name:'샌드백',hp:60,armor:0}]})}
}
// 모의 호스트. 모델 응답은 answers에서 차례로 꺼내고, 모든 요청을 prompts에 남긴다.
async function playTable(rule=ruleId,form=formId){
  const kit=sheetKit(buildSheet(rule))
  const prompts=[],answers=[],replies=new Map(),dice=[]
  const cards=[{id:'gm',name:'태오'},{id:'friend',name:'서리'}]
  let receive,recall,storage,c,n=0
  start({
    userStorage:{exists:()=>!!storage,getJson:()=>structuredClone(storage),setJson:(_,v)=>{storage=structuredClone(v)}},
    chats:{get:()=>({character_id:'gm',metadata:{character_ids:['gm','friend']}})},
    personas:{getActive:()=>({id:'me',name:'하늘'})},
    characters:{get:id=>cards.find(x=>x.id===id),list:()=>cards},
    generate:{quiet:({messages})=>{
      prompts.push(structuredClone(messages))
      // 함수로 넣은 답은 GM처럼 이번 입력(준비된 눈·수치)을 읽고 답한다.
      const a=answers.shift(),input=()=>JSON.parse(messages.findLast(m=>m.role==='user'&&m.content.startsWith('{')).content)
      const v=typeof a==='function'?a(input()):a
      if(v instanceof Error)throw v
      return JSON.stringify(aimed(v,input))
    }},
    onFrontendMessage:f=>{receive=f},registerInterceptor:f=>{recall=f},
    sendToFrontend:msg=>replies.set(msg.requestId,structuredClone(msg))
  },{random:()=>dice.length?dice.shift():0.99})
  async function send(type,extra={},ok=true){
    const requestId=extra.requestId||'p-'+(++n)
    await receive({requestId,chatId:'room',id:c?.id,rev:c?.rev,type,...extra},'owner','tab')
    const r=replies.get(requestId)
    assert.equal(r.ok,ok,type+' '+(r.error||''))
    if(r.list)c=r.list[0]
    return r
  }
  await send('create',{ruleId:rule,formId:form,title:'두 번 오는 막배',gm:'gm',player:'friend'})
  return {kit,send,answers,prompts,dice,get c(){return c},stored:()=>storage.list[0],edit:f=>f(storage.list[0]),
    latest:()=>JSON.parse(prompts.at(-1).at(-1).content),
    recall:()=>recall([],{userId:'owner',chatId:'room',generationType:'normal'}),
    session:id=>c.sessions.find(s=>s.id===id)}
}

async function preparedTable(){
  const f=await playTable()
  await f.send('submit',{sheet:character(f.kit,'도적','리안')})
  f.answers.push({approve:true,comment:'좋아.'})
  await f.send('review')
  f.answers.push({...f.kit.visible(character(f.kit,'전사','서리PC')),reason:'같이 가 보고 싶어.'})
  await f.send('friend')
  await f.send('saveGmNote',{focus:'adventure',noteRev:0,text:adventureSecret})
  await f.send('saveGmNote',{focus:'s01',noteRev:0,text:secret})
  const fields=storyFields(f.c,'s01')
  await f.send('editStory',{focus:'s01',changes:[{target:'session.s01.opening',value:'막배가 두 번 나루에 닿는다.',locked:false,
    base:fields['session.s01.opening'].value,wasLocked:false}]})
  // 준비방에서 첫 질문만 정해 반영한다.
  f.answers.push({text:'좋아, 마중 이야기로 열자.'})
  await f.send('talk',{room:'group',speaker:'gm',text:'첫 질문은 누구를 마중 나왔는지로 하자',focus:'s01'})
  f.answers.push({summary:'첫 질문을 정했다.',changes:[{target:'session.s01.firstQuestion',value:'오늘 누구를 마중 나왔어?',reason:'함께 정함'}]})
  await f.send('reflect',{room:'group',focus:'s01'})
  const view=previewReflection(f.c,sheetKit(f.c.build),f.c.draft,f.c.rooms.group.proposal,['session.s01.firstQuestion'])
  await f.send('applyReflection',{room:'group',fields:['session.s01.firstQuestion'],seen:previewKey(view)})
  await f.send('addSession')
  const next=storyFields(f.c,'s02')
  await f.send('editStory',{focus:'s02',changes:[{target:'session.s02.opening',value:'리안의 언니 이솔을 구하러 검표소로 간다.',locked:false,
    base:next['session.s02.opening'].value,wasLocked:false}]})
  return f
}

test('J 전체 · 준비방의 첫 질문이 1회차 첫 발언이 되고, 판정·마감을 거쳐 예상 밖 답이 2회차 준비로 이어진다',async()=>{
  const f=await preparedTable()
  await f.send('startSession',{focus:'s01'})
  const live=f.session('s01')
  assert.equal(live.status,'live')
  assert.deepEqual(live.play.pending,{kind:'opening'})
  assert.doesNotMatch(JSON.stringify(f.c),new RegExp(secret+'|'+adventureSecret))
  await f.send('startSession',{focus:'s02'},false)

  // 시작 뒤의 시트 변경은 진행 중인 회차에 영향을 주지 않는다.
  await f.send('save',{sheet:{...f.c.draft,intro:'시작 뒤에 바꾼 소개'}})
  assert.equal(f.session('s01').play.pcs[0].sheet.intro,'나루에서 기다린다.')

  // 1. 첫 발언: 정한 첫 질문과 GM만 아는 원고가 GM 입력에 들어간다.
  f.answers.push({say:'두 번째 막배가 닿는다. 오늘 누구를 마중 나왔어?',facts:['막배가 두 번 나루에 닿았다.']})
  await f.send('playGm',{session:'s01'})
  let input=f.latest()
  assert.equal(input.firstQuestion,'오늘 누구를 마중 나왔어?')
  assert.equal(input.gmNotes.session,secret)
  assert.equal(input.pcs[0].mods.wis,2)
  assert.equal(f.session('s01').play.wait,'me')
  await f.send('playGm',{session:'s01'},false)

  // 2. 예상 밖의 답 → GM이 상황 파악을 요청한다.
  await f.send('playSay',{session:'s01',text:'언니가 아니라 처음 보는 아이를 마중 나왔어.'})
  f.answers.push({say:'아이는 표를 꼭 쥐고 있어. 배를 살핀다면 상황 파악으로 볼게.',facts:['리안은 처음 보는 아이를 마중 나왔다.'],
    move:{id:'discern',reason:'두 배를 꼼꼼히 비교한다'}})
  await f.send('playGm',{session:'s01'})
  assert.equal(f.session('s01').play.action.stage,'roll')

  // 판정 중에는 장면 발언이 막히고, 테이블 이야기는 판정을 소모하지 않는다.
  await f.send('playSay',{session:'s01',text:'배로 간다'},false)
  await f.send('playSay',{session:'s01',text:'아까는 왜 안 굴렸어?',table:true})
  f.answers.push({say:'그땐 네가 정한 거였고 지금은 살피는 거야.',facts:[]})
  await f.send('playGm',{session:'s01'})
  assert.equal(f.session('s01').play.action.stage,'roll')

  // 3. 굴림은 한 번만. 2 + 4 + 2 = 8 → 질문 1개.
  f.dice.push(0.2,0.5)
  await f.send('playRoll',{session:'s01'})
  let a=f.session('s01').play.action
  assert.deepEqual([a.dice,a.total,a.asks,a.stage],[[2,4],8,1,'choose'])
  await f.send('playRoll',{session:'s01'},false)
  await f.send('playChoose',{session:'s01',question:9},false)
  await f.send('playChoose',{session:'s01',question:5})

  // 답 생성이 두 번 실패해도 질문은 한 번만 쓰고, 다시 굴리지 않는다.
  f.answers.push({say:''},{say:'',facts:[]})
  await f.send('playGm',{session:'s01'},false)
  a=f.session('s01').play.action
  assert.deepEqual([a.stage,a.asked,a.total],['answer',[5],8])
  f.answers.push({say:'두 번째 배의 그림자에는 난간이 없어.',facts:['두 번째 배의 그림자에는 난간이 없다.']})
  await f.send('playGm',{session:'s01'})
  assert.equal(f.session('s01').play.action,null)
  // 다시 받기는 말만 바꾼다.
  f.answers.push({say:'물에 비친 배에는 난간이 보이지 않아.',facts:['물에 비친 두 번째 배에는 난간이 없다.']})
  await f.send('playGm',{session:'s01',again:true})
  const play=f.session('s01').play
  assert.equal(play.feed.filter(m=>m.role==='gm').at(-1).text,'물에 비친 배에는 난간이 보이지 않아.')
  assert.deepEqual(play.facts.map(x=>x.text).at(-1),'물에 비친 두 번째 배에는 난간이 없다.')
  assert.equal(play.facts.length,3)
  assert.equal(f.stored().sessions[0].play.actions[0].total,8)

  // 4. 친구 차례: 친구는 GM 원고를 받지 않는다.
  f.answers.push({say:'서리PC가 아이에게 다가가 표를 보여 달라고 한다.'})
  await f.send('playFriend',{session:'s01'})
  assert.doesNotMatch(JSON.stringify(f.prompts.at(-1)),new RegExp(secret+'|'+adventureSecret))
  assert.equal(f.session('s01').play.wait,'gm')
  await f.send('closeSession',{session:'s01'},false)
  f.answers.push({say:'아이는 표를 감춘다.',facts:[]})
  await f.send('playGm',{session:'s01'})

  // 5. 마감과 회고. 2회차의 도입만 다시 확인 대상이 되고 고쳐지지는 않는다.
  await f.send('closeSession',{session:'s01'})
  assert.equal(f.session('s01').status,'closed')
  f.answers.push({recap:'리안은 낯선 아이를 마중 나왔고 물에 비친 배에 난간이 없음을 알았다.',gmNext:'이솔 구출안 보류_GM',
    checks:[{target:'session.s02.opening',why:'1회차에서 리안은 언니가 아닌 아이를 마중 나왔어요.'},{target:'plan.premise',why:'x'}]})
  await f.send('recap',{session:'s01'},false)
  f.answers.push({recap:'리안은 낯선 아이를 마중 나왔고 물에 비친 배에 난간이 없음을 알았다.',gmNext:'이솔 구출안 보류_GM',
    checks:[{target:'session.s02.opening',why:'1회차에서 리안은 언니가 아닌 아이를 마중 나왔어요.'}]})
  await f.send('recap',{session:'s01'})
  assert.equal(f.latest().gmNotes.session,secret)
  const s02=f.session('s02')
  assert.equal(s02.opening,'리안의 언니 이솔을 구하러 검표소로 간다.')
  assert.equal(s02.checks[0].target,'session.s02.opening')
  assert.doesNotMatch(JSON.stringify(f.c),/구출안 보류_GM/)
  assert.equal(f.session('s01').close.settle.length,0)

  // 6. 2회차 준비: 마친 회차의 공개 사실을 받아 첫 질문을 고친다.
  f.answers.push({text:'그 아이 이야기로 시작하자.'})
  await f.send('talk',{room:'group',speaker:'gm',text:'2회차 첫 질문 다시 정하자',focus:'s02'})
  input=f.latest()
  assert.match(JSON.stringify(input.previous),/처음 보는 아이/)
  assert.match(input.story['session.s02.opening'].recheck,/아이를 마중/)
  assert.doesNotMatch(JSON.stringify(f.prompts.at(-1)),/구출안 보류_GM|GM비밀_77/)
  f.answers.push({summary:'2회차 질문',changes:[{target:'session.s02.firstQuestion',value:'아이가 쥔 표에는 누구 이름이 있지?',reason:'1회차의 아이'}]})
  await f.send('reflect',{room:'group',focus:'s02'})
  const view=previewReflection(f.c,sheetKit(f.c.build),f.c.draft,f.c.rooms.group.proposal,['session.s02.firstQuestion'])
  await f.send('applyReflection',{room:'group',fields:['session.s02.firstQuestion'],seen:previewKey(view)})
  assert.equal(f.session('s02').firstQuestion,'아이가 쥔 표에는 누구 이름이 있지?')
  const fields=storyFields(f.c,'s02')
  await f.send('editStory',{focus:'s02',changes:[{target:'session.s02.opening',value:'아이가 둑에서 젖은 표를 쥐고 있다.',locked:false,
    base:fields['session.s02.opening'].value,wasLocked:false}]})
  assert.equal(f.session('s02').checks,undefined)
  f.answers.push({text:'2회차 GM 원고'})
  await f.send('gmPrep',{focus:'s02'})
  assert.match(JSON.stringify(f.latest().previous),/구출안 보류_GM/)

  // 7. 본편 기억에는 공개 회고만 간다.
  await f.send('mode',{mode:'detail'})
  const memory=JSON.stringify(await f.recall())
  assert.match(memory,/마친 회차 1회/)
  assert.match(memory,/낯선 아이/)
  assert.doesNotMatch(memory,/GM비밀_77|구출안 보류_GM|전체비밀_31/)

  // 2회차는 1회차가 끝난 뒤 새로 시작할 수 있다.
  await f.send('startSession',{focus:'s02'})
  assert.equal(f.session('s02').play.pending.kind,'opening')
  await f.send('deleteSession',{focus:'s01'},false)
})

test('J 진행 · 실패하면 경험치가 쌓이고, 승인 전 시작·판정 없는 룰의 판정 요청은 거절한다',async()=>{
  const f=await preparedTable()
  await f.send('startSession',{focus:'s01'})
  f.answers.push({say:'배가 닿는다.',facts:[],move:{id:'discern',reason:'시작하자마자'}})
  await f.send('playGm',{session:'s01'},false)
  f.answers.length=0
  f.answers.push({say:'배가 닿는다. 누구를 마중 나왔어?',facts:[]})
  await f.send('playGm',{session:'s01'})
  await f.send('playSay',{session:'s01',text:'배를 살펴'})
  f.answers.push({say:'상황 파악이야.',facts:[],move:{id:'discern',reason:'살핀다'}})
  await f.send('playGm',{session:'s01'})
  f.dice.push(0,0)
  await f.send('playRoll',{session:'s01'})
  assert.equal(f.session('s01').play.action.total,4)
  assert.equal(f.session('s01').play.xp.me,1)
  await f.send('closeSession',{session:'s01'},false)
  f.answers.push({say:'물이 차오른다. 어떻게 할래?',facts:['검표소에 물이 차오른다.']})
  await f.send('playGm',{session:'s01'})
  await f.send('closeSession',{session:'s01'})
  assert.deepEqual(f.session('s01').close.settle,[{seat:'me',xp:1}])
  await f.send('playSay',{session:'s01',text:'더 말하기'},false)

  const simple=await playTable('simple@1','simple.pc@1')
  await simple.send('startSession',{focus:'s01'},false)
  await simple.send('submit',{sheet:{name:'리안',job:'기록관',intro:'나루',observe:4,talk:3,act:2}})
  simple.answers.push({approve:true,comment:'좋아'})
  await simple.send('review')
  await simple.send('startSession',{focus:'s01'})
  simple.answers.push({say:'나루야. 누구를 기다려?',facts:[]})
  await simple.send('playGm',{session:'s01'})
  await simple.send('playSay',{session:'s01',text:'배를 살펴'})
  simple.answers.push({say:'판정',facts:[],move:{id:'discern',reason:'x'}},{say:'판정',facts:[],move:{id:'discern',reason:'x'}})
  await simple.send('playGm',{session:'s01'},false)
  const request=JSON.parse(simple.prompts.at(-1).findLast(m=>m.content.includes('"moves"')).content)
  assert.deepEqual([request.task.kind,request.moves],['reply',[]])
  assert.equal(simple.session('s01').play.wait,'gm')
})

test('J 진행 · 위험 무릅쓰기·대결의 결과 단계, +1 보너스, 수정치 정정과 판정 취소, 잠시 중단, 친구 없이 시작, 마무리 경험치',async()=>{
  const f=await preparedTable()
  await f.send('startSession',{focus:'s01',friend:false})
  assert.deepEqual(f.session('s01').play.pcs.map(p=>p.seat),['me'])
  await f.send('playFriend',{session:'s01'},false)
  f.answers.push({say:'다리가 보인다. 어떻게 할래?',facts:[]})
  await f.send('playGm',{session:'s01'})
  await f.send('playSay',{session:'s01',text:'무너지는 다리를 뛰어 건넌다'})
  f.answers.push({say:'위험 무릅쓰기',facts:[],move:{id:'defy',stat:'luck',reason:'뛴다'}},{say:'위험 무릅쓰기',facts:[],move:{id:'defy',reason:'뛴다'}})
  await f.send('playGm',{session:'s01'},false)
  f.answers.push({say:'재빠르게 건너는 거지? 위험 무릅쓰기, 민첩성.',facts:[],move:{id:'defy',stat:'dex',reason:'뛴다'}})
  await f.send('playGm',{session:'s01'})
  let a=f.session('s01').play.action
  assert.deepEqual([a.label,a.statLabel,a.mod],['위험 무릅쓰기','민첩성',1])
  f.dice.push(0.5,0.5)
  await f.send('playRoll',{session:'s01'})
  a=f.session('s01').play.action
  assert.deepEqual([a.total,a.tier,a.stage],[9,'weak','result'])
  assert.equal(f.session('s01').play.wait,'gm')
  f.answers.push({say:'건넜지만 가방이 물에 빠진다.',facts:['리안은 다리를 건넜다.']})
  await f.send('playGm',{session:'s01'})
  assert.equal(f.latest().action.outcome,'해내지만 GM이 더 나쁜 결과·어려운 선택·대가 중 하나를 제시한다')
  assert.equal(f.session('s01').play.action,null)

  // 상황 파악 10+ → 질문 하나 쓰고 그만두면 +1 보너스가 남는다.
  await f.send('playSay',{session:'s01',text:'주변을 살핀다'})
  f.answers.push({say:'상황 파악.',facts:[],move:{id:'discern',reason:'살핀다'}})
  await f.send('playGm',{session:'s01'})
  f.dice.push(0.99,0.99)
  await f.send('playRoll',{session:'s01'})
  assert.equal(f.session('s01').play.action.asks,3)
  await f.send('playChoose',{session:'s01',question:0})
  f.answers.push({say:'다리가 방금 무너졌어.',facts:[]})
  await f.send('playGm',{session:'s01'})
  await f.send('playChoose',{session:'s01',question:null})
  const discern=f.session('s01').play.actions.at(-1).id
  assert.equal(f.session('s01').play.effects.length,1)

  // 대결에 보너스를 쓰고 실패 → 경험치. 정정으로 수정치를 고치면 부분 성공, 경험치는 되돌린다.
  await f.send('playSay',{session:'s01',text:'칼을 휘두른다'})
  f.answers.push({say:'대결이야.',facts:[],move:{id:'hack',reason:'공격'}})
  await f.send('playGm',{session:'s01'})
  f.dice.push(0,0)
  await f.send('playRoll',{session:'s01',forward:true})
  a=f.session('s01').play.action
  assert.deepEqual([a.bonus,a.total,a.tier],[1,3,'miss'])
  assert.equal(f.session('s01').play.effects.length,0)
  assert.equal(f.session('s01').play.xp.me,1)
  f.answers.push({say:'칼이 미끄러진다.',facts:[]})
  await f.send('playGm',{session:'s01'})
  const hack=f.session('s01').play.actions.at(-1).id
  await f.send('playRoll',{session:'s01'},false)
  await f.send('playCorrect',{session:'s01',action:hack,kind:'mod',mod:4,reason:''},false)
  await f.send('playCorrect',{session:'s01',action:hack,kind:'mod',mod:4,reason:'근력 보너스를 빠뜨렸어요'})
  let play=f.session('s01').play
  assert.deepEqual([play.actions.at(-1).total,play.actions.at(-1).tier,play.xp.me],[7,'weak',0])
  assert.deepEqual(play.actions.at(-1).dice,[1,1])
  assert.match(play.feed.at(-1).text,/정정 · 대결 · 수정치 0 → 4 · 3 → 7/)
  await f.send('playCorrect',{session:'s01',action:discern,kind:'void',reason:'살필 상황이 아니었어요'})
  play=f.session('s01').play
  assert.ok(!play.actions.some(x=>x.id===discern))
  await f.send('playSay',{session:'s01',text:'계속'})
  f.answers.push({say:'정정한 대로 칼끝이 스친다.',facts:[]})
  await f.send('playGm',{session:'s01'})
  assert.equal(f.latest().corrections.length,2)

  // 잠시 중단하면 발언·GM 요청이 멈추고, 이어서 하면 같은 차례로 돌아온다.
  await f.send('pauseSession',{session:'s01'})
  await f.send('playSay',{session:'s01',text:'더'},false)
  await f.send('resumeSession',{session:'s01'})
  assert.equal(f.session('s01').play.wait,'me')

  await f.send('closeSession',{session:'s01',endQuestions:[true,true,'예']},false)
  await f.send('closeSession',{session:'s01',endQuestions:[true,true,false]})
  assert.deepEqual(f.session('s01').close.settle,[{seat:'me',xp:2}])
  assert.equal(f.c.progress.xp,2)
  await f.send('levelUp',{stat:'dex',move:'고급 액션'},false)
})

test('J 성장 · 경험치 8에 레벨을 올리면 능력치 보너스가 다음 회차에 반영되고, 다른 PC에는 넘어가지 않는다',async()=>{
  const {levelUp,startSession,growthOf}=await import('../dist/backend.js')
  const kit=sheetKit(buildSheet(ruleId))
  const approved=kit.visible(character(kit,'도적','리안'))
  const c={build:buildSheet(ruleId),approved,me:{name:'하늘'},version:1,progress:{pc:'리안|도적',level:1,xp:9,advances:[]}}
  assert.throws(()=>levelUp(c,{stat:'dex',move:''}),/새 고급 액션/)
  const g=levelUp(c,{stat:'dex',move:'뒷거래 · 2레벨 고급 액션'})
  assert.deepEqual([g.level,g.xp,g.advances[0].stat],[2,1,'dex'])
  assert.throws(()=>levelUp(c,{stat:'dex',move:'x'}),/경험치가 9/)
  const s=startSession(c,'s01')
  assert.equal(s.started.pcs[0].mods.dex,2)
  assert.equal(s.started.pcs[0].growth.level,2)
  const other={...c,approved:{...approved,name:'다른 PC'},sessions:undefined}
  assert.equal(growthOf(other),null)
  assert.equal(startSession(other,'s01').started.pcs[0].mods.dex,1)
})

test('J 엔진 판정 · 피해 주사위·보너스 표시·끝난 판정 전달·사실 정리·테이블 메모, 같은 시트 재제출, 사람과 PC 짝',async()=>{
  const f=await preparedTable()
  // 준비 대화에는 사람과 PC의 짝이 간다. 친구 PC는 공개 시트로.
  const party=JSON.parse(f.prompts.find(m=>JSON.parse(m.at(-1).content).room==='group').at(-1).content).party
  assert.deepEqual(party.map(x=>[x.player,x.pc?.name]),[['하늘','리안'],['서리','서리PC']])
  // 승인판과 같은 시트를 다시 제출해도 새 판이 생기지 않는다.
  const version=f.c.version
  await f.send('submit',{sheet:f.c.draft})
  assert.deepEqual([f.c.version,f.c.status],[version,'승인'])
  // GM 원고 작성에는 룰의 액션 목록이 간다.
  f.answers.push({text:'<scenario>\nnow=막배\n</scenario>'})
  await f.send('gmPrep',{focus:'s02'})
  assert.ok(f.latest().moves.some(m=>m.label==='대결'))

  await f.send('startSession',{focus:'s01',friend:false})
  f.answers.push({say:'다리가 보인다.',facts:[]})
  await f.send('playGm',{session:'s01'})
  await f.send('playSay',{session:'s01',text:'칼을 휘두른다'})
  f.answers.push({say:'대결이야.',facts:[],move:{id:'hack',reason:'공격'}})
  await f.send('playGm',{session:'s01'})
  f.dice.push(0.99,0.99,0.5)
  await f.send('playRoll',{session:'s01'})
  let play=f.session('s01').play
  const rollAt=play.feed.findLast(m=>m.roll),roll=rollAt.roll
  assert.deepEqual([roll.dice,roll.total,roll.tier,roll.damage],[[6,6],12,'strong',{die:'d8',roll:5}])
  assert.match(rollAt.text,/피해 d8 → 5/)
  // 적의 HP는 GM을 부르기 전에 줄어 있다.
  assert.equal(play.feed.at(-1).text,'샌드백 · 피해 d8 → 5 = 5 · HP 60 → 55')
  f.answers.push({say:'칼이 깊게 박힌다.',facts:['다리 경비가 쓰러졌다.','다리 경비가 쓰러졌다.','리안은 경비의 열쇠를 봤다.','막배가 출발했다.','나루가 비었다.'],note:'피해 5를 반영했어요.'})
  await f.send('playGm',{session:'s01'})
  assert.equal(f.latest().action.damage,'5 (d8)')
  assert.equal(f.latest().action.tier,'strong')
  play=f.session('s01').play
  assert.deepEqual(play.facts.map(x=>x.text),['다리 경비가 쓰러졌다.','리안은 경비의 열쇠를 봤다.','막배가 출발했다.'])
  assert.equal(play.feed.at(-1).note,'피해 5를 반영했어요.')

  // 상황 파악에서 질문 하나만 쓰고 그만두면, 다음 GM 요청에 끝난 판정으로 간다.
  await f.send('playSay',{session:'s01',text:'주변을 살핀다'})
  f.answers.push({say:'상황 파악.',facts:[],move:{id:'discern',reason:'살핀다'}})
  await f.send('playGm',{session:'s01'})
  f.dice.push(0.99,0.99)
  await f.send('playRoll',{session:'s01'})
  await f.send('playChoose',{session:'s01',question:0})
  f.answers.push({say:'다리가 방금 무너졌어.',facts:['다리 경비가 쓰러졌다.']})
  await f.send('playGm',{session:'s01'})
  assert.equal(f.session('s01').play.facts.length,3)
  await f.send('playChoose',{session:'s01',question:null})
  await f.send('playSay',{session:'s01',text:'열쇠를 줍는다'})
  f.answers.push({say:'열쇠가 차갑다.',facts:[]})
  await f.send('playGm',{session:'s01'})
  const last=f.prompts.at(-1)
  assert.deepEqual(JSON.parse(last.at(-1).content).lastAction,{move:'상황 파악',result:'질문 3개',status:'끝난 판정',
    asked:['여기서 최근에 무슨 일이 있었나?'],questionsUnused:2})
  assert.match(last[0].content,/lastAction은 이미 끝난 판정이다/)

  // +1 보너스는 굴림 줄에 더한 값으로 보인다.
  await f.send('playSay',{session:'s01',text:'무너진 다리를 뛰어 건넌다'})
  f.answers.push({say:'위험 무릅쓰기, 민첩성.',facts:[],move:{id:'defy',stat:'dex',reason:'뛴다'}})
  await f.send('playGm',{session:'s01'})
  f.dice.push(0.2,0.2)
  await f.send('playRoll',{session:'s01',forward:true})
  play=f.session('s01').play
  assert.match(play.feed.at(-1).text,/2 \+ 2 \+ 1 \+ 1 = 6/)
  assert.equal(play.feed.at(-1).roll.bonus,1)
  assert.equal(play.feed.at(-1).roll.damage,undefined)
  // 결과를 기다리는 GM에게 엔진 값이라는 표시가 간다.
  f.answers.push({say:'발이 미끄러진다.',facts:[]})
  await f.send('playGm',{session:'s01'})
  assert.match(f.latest().action.engine,/엔진/)
  assert.equal(f.latest().action.roll,'2 + 2 + 1 + 1 = 6')
})

test('J 친구 PC 판정 · 친구 시도에는 친구 능력치·피해 주사위로 엔진이 굴리고, GM 지침은 친구 PC를 대신 움직이지 않게 한다',async()=>{
  const f=await preparedTable()
  await f.send('startSession',{focus:'s01'})
  // 두 번 모두 틀리면 무엇이 틀렸는지 재요청과 오류에 담긴다.
  f.answers.push({say:'가'.repeat(1600),facts:[]},'{깨진')
  const failed=await f.send('playGm',{session:'s01'},false)
  assert.match(f.prompts.at(-1).at(-1).content,/잘못됐다\(GM 발언[^)]*\)/)
  assert.match(failed.error,/\(GM 응답 형식 오류\)/)
  // 굵게(**)·제목(#) 표시는 걷어내고 저장한다.
  f.answers.push({say:'## 나루\n다리가 보인다. **위험 무릅쓰기**가 필요할지도.',facts:[],note:'**메모**'})
  await f.send('playGm',{session:'s01'})
  const opened=f.stored().sessions.find(s=>s.id==='s01').play.feed.at(-1)
  assert.deepEqual([opened.text,opened.note],['나루\n다리가 보인다. 위험 무릅쓰기가 필요할지도.','메모'])
  await f.send('playSay',{session:'s01',text:'경비를 노려본다'})
  f.answers.push({say:'경비가 움찔한다.',facts:[]})
  await f.send('playGm',{session:'s01'})
  f.answers.push({say:'칼을 들고 경비에게 달려들려 한다.'})
  await f.send('playFriend',{session:'s01'})
  // 친구는 기록에서 내 PC의 줄을 자기 것으로 읽지 않는다.
  const friendSaw=JSON.parse(f.prompts.at(-1).at(-1).content)
  // 모델에게는 자리 이름(me·friend) 대신 “PC 이름(플레이어 이름)”으로 간다.
  assert.deepEqual([friendSaw.you.pc,friendSaw.you.player,friendSaw.you.seat,friendSaw.me],['서리PC(서리)','서리',undefined,undefined])
  assert.deepEqual(friendSaw.party.map(p=>p.pc),['리안(하늘)'])
  assert.deepEqual(friendSaw.recent.map(x=>x.who),['태오(GM)','리안(하늘)','태오(GM)'])
  assert.match(f.prompts.at(-1)[0].content,/who가 you\.pc와 같은 줄만 네가 쓴 것이다/)
  // GM은 친구 줄에 답할 때 그 줄이 친구 것임을 안다.
  // 판정을 move로 요청하면 돌려보내고, 준비된 눈으로 한 응답에서 끝낸다.
  f.dice.push(0.99,0.99,...Array(5).fill(0.5),...Array(7).fill(0.5))
  f.answers.push({say:'대결이야.',facts:[],move:{id:'hack',reason:'경비에게 달려든다'}},
    x=>({say:'경비가 쓰러진다.',facts:[],check:checked(x,{id:'hack',reason:'경비에게 달려든다'})}))
  await f.send('playGm',{session:'s01'})
  assert.match(f.prompts.at(-1).at(-1).content,/check로 이 응답에서 끝내요/)
  const gmSaw=JSON.parse(f.prompts.at(-1).at(-2).content)
  assert.equal(gmSaw.task.from,'서리PC(서리)')
  assert.deepEqual(gmSaw.pcs.map(p=>[p.pc,p.seat]),[['리안(하늘)',undefined],['서리PC(서리)',undefined]])
  assert.deepEqual(gmSaw.recent.map(x=>x.who).slice(-2),['태오(GM)','서리PC(서리)'])
  assert.ok(!JSON.stringify(gmSaw).includes('"friend"'))
  assert.match(f.prompts.at(-1)[0].content,/task\.from은 방금 발언한 PC다/)
  assert.match(f.prompts.at(-1)[0].content,/어느 쪽도 이미 일어난 일로 쓰지 않는다/)
  assert.match(f.prompts.at(-1)[0].content,/기분이었을 거야/)
  assert.match(f.prompts.at(-1)[0].content,/마크다운을 쓰지 않는다/)
  const saved=()=>f.stored().sessions.find(s=>s.id==='s01')
  let play=saved().play
  const friend=saved().started.pcs.find(p=>p.seat==='friend')
  assert.ok(friend.damage)
  assert.deepEqual([play.action,play.wait,play.actions.at(-1).who,play.actions.at(-1).mod],[null,'me','friend',friend.mods.str])
  play=f.session('s01').play
  // 굴림이 먼저, GM의 묘사가 그 뒤에 놓인다.
  const [rolled,struck,said]=play.feed.slice(-3)
  assert.match(struck.text,/^샌드백 · 피해/)
  assert.deepEqual([rolled.roll.dice,rolled.roll.damage,rolled.roll.pc,said.text],[[6,6],{die:friend.damage,roll:6},friend.sheet.name,'경비가 쓰러진다.'])
  assert.ok(rolled.text.startsWith(friend.sheet.name+' · 대결'))
  // 내 발언에 붙은 판정은 그대로 내 것이다.
  await f.send('playSay',{session:'s01',text:'주변을 살핀다'})
  f.answers.push({say:'상황 파악.',facts:[],move:{id:'discern',reason:'살핀다'}})
  await f.send('playGm',{session:'s01'})
  assert.equal(f.session('s01').play.action.who,'me')
  assert.equal(f.latest().task.from,'리안(하늘)')
})

test('J 엔진 수치 · HP·장갑·소지금·소모품·약화는 엔진이 관리하고, 피해는 엔진이 굴리며, HP 0이면 마지막 숨, 다음 회차로 이어진다',async()=>{
  const f=await preparedTable()
  await f.send('startSession',{focus:'s01'})
  const saved=()=>f.stored().sessions.find(s=>s.id==='s01')
  const kit=f.kit
  // 도적 기본 HP 6 + 체력 13, 전사 10 + 13. 장갑·소지금·소모품은 시작 장비에서.
  let st=saved().play.state
  const view=kit.start.view(f.stored().approved)
  assert.deepEqual([st.me.maxHp,st.me.hp,st.me.armor,st.me.coin],[19,19,view.armor,view.coins])
  assert.equal(st.friend.maxHp,23)
  assert.ok(st.me.items.some(i=>i.name==='던전용 식량'&&i.left===5&&i.unit==='회'))
  f.answers.push({say:'다리가 보인다.',facts:[]})
  await f.send('playGm',{session:'s01'})
  assert.equal(f.latest().pcs[0].state.hp,'19/19')
  assert.match(f.prompts.at(-1)[0].content,/<state>/)
  assert.ok(!f.latest().moves.some(m=>m.id==='lastBreath'))

  // GM이 피해 주사위를 고르면 엔진이 굴리고 장갑을 뺀다. 소지금이 모자라는 변화는 돌려보낸다.
  await f.send('playSay',{session:'s01',text:'경비에게 다가간다'})
  f.answers.push(told('곤봉이 어깨를 스친다.',[{to:'리안(하늘)',die:'d6',reason:'곤봉'}],{changes:[{to:'리안',kind:'coin',amount:-999,reason:'벌금'}]}),
    told('곤봉이 어깨를 스친다.',[{to:'리안(하늘)',die:'d6',reason:'곤봉'}],{changes:[{to:'리안',kind:'coin',amount:-2,reason:'벌금'},{to:'리안(하늘)',kind:'debility',debility:'weak',reason:'어깨를 맞음'}]}))
  await f.send('playGm',{session:'s01'})
  assert.match(f.prompts.at(-1).at(-1).content,/소지금이 모자라요/)
  st=saved().play.state
  const armor=view.armor
  assert.equal(st.me.hp,19-(6-armor))
  assert.equal(st.me.coin,view.coins-2)
  assert.deepEqual(st.me.debilities,['weak'])
  const lines=saved().play.feed.filter(m=>m.change)
  assert.match(lines[0].text,new RegExp('리안 · 피해 d6 → 6'+(armor?' − 장갑 '+armor:'')+' = '+(6-armor)+' · HP 19 → '+(19-6+armor)))
  // 장갑이 피해를 다 막으면 그렇게 적는다.
  const guard={hp:10,armor:2}
  assert.equal(changeState(guard,{kind:'harm',die:'d6',roll:2}).text,'피해 d6 → 2 − 장갑 2 = 0 · 장갑이 막음 · HP 10 그대로')
  assert.match(lines[1].text,/소지금 -2/)

  // 눈은 GM을 부르기 전에 정해졌고, 한 응답에서 묘사까지 끝난다.
  assert.deepEqual([saved().play.wait,saved().play.pending,f.session('s01').play.canRedo],['me',null,true])
  const input=JSON.parse(f.prompts.at(-1).at(-2).content)
  assert.deepEqual([input.dice.length,input.dice[0].d6,input.dice[0]['2d6'],input.roller],[2,6,undefined,undefined])
  assert.deepEqual(input.task.allowed,['say','facts','move','foes','harm','changes','note'])
  assert.match(f.prompts.at(-1)[0].content,/먼저 값을 확인하고 그 값대로 묘사한다/)
  // 다시 받아도 같은 눈이라 피해가 그대로다.
  f.answers.push(told('곤봉이 어깨에 박힌다.',[{to:'리안(하늘)',die:'d6',reason:'곤봉'}],{changes:[{to:'리안',kind:'coin',amount:-2,reason:'벌금'},{to:'리안(하늘)',kind:'debility',debility:'weak',reason:'어깨를 맞음'}]}))
  await f.send('playGm',{session:'s01',again:true})
  st=saved().play.state
  assert.deepEqual([st.me.hp,st.me.coin,saved().play.feed.filter(m=>m.change).length],[13+armor,view.coins-2,3])
  assert.equal(saved().play.feed.filter(m=>m.role==='gm').at(-1).text,'곤봉이 어깨에 박힌다.')
  // 내 판정을 요청하면서 피해를 함께 쓸 수는 없다.
  await f.send('playSay',{session:'s01',text:'물러선다'})
  f.answers.push(told('곤봉이 온다.',[{to:'리안(하늘)',die:'d4',reason:'곤봉'}],{move:{id:'defy',stat:'dex',reason:'피하기'}}),{say:'경비가 지켜본다.',facts:[]})
  await f.send('playGm',{session:'s01'})
  assert.match(f.prompts.at(-1).at(-1).content,/피해를 함께 쓰지 않아요/)
  await f.send('playAdjust',{session:'s01',seat:'me',kind:'hp',amount:6-armor})
  await f.send('playAdjust',{session:'s01',seat:'me',kind:'coin',amount:2})

  // 약화가 있으면 그 능력치 판정이 −1.
  await f.send('playSay',{session:'s01',text:'칼을 휘두른다'})
  f.answers.push({say:'대결이야.',facts:[],move:{id:'hack',reason:'공격'}})
  await f.send('playGm',{session:'s01'})
  const me=saved().started.pcs.find(p=>p.seat==='me')
  assert.equal(saved().play.action.mod,me.mods.str-1)
  assert.match(saved().play.action.statLabel,/약화 −1/)
  f.dice.push(0.99,0.99,0.1)
  await f.send('playRoll',{session:'s01'})

  // HP가 0이 되면 엔진이 마지막 숨을 연다.
  const rock={to:'리안(하늘)',die:'d12',bonus:6,ignoreArmor:true}
  f.answers.push(told('바위에 깔려 숨이 멎어 간다.',[{...rock,reason:'바위'},{...rock,reason:'두 번째 바위'}]))
  await f.send('playGm',{session:'s01'})
  let a=saved().play.action
  assert.deepEqual([saved().play.state.me.hp,a.move,a.who,a.stage,saved().play.wait],[0,'lastBreath','me','roll','me'])
  assert.equal(f.session('s01').play.action.bands.miss,'죽음이 데려간다')
  f.dice.push(0.99,0.99)
  await f.send('playRoll',{session:'s01'})
  assert.deepEqual([saved().play.state.me.hp,saved().play.state.me.down],[1,false])
  assert.match(saved().play.feed.at(-1).text,/마지막 숨 · HP 1로 버팀/)
  assert.equal(saved().play.feed.filter(m=>m.roll).at(-1).roll.result,'살아남음')
  f.answers.push({say:'숨이 돌아온다.',facts:[]})
  await f.send('playGm',{session:'s01'})

  // 직접 조정: 소지금·소모품·회복. 모자라면 거절한다.
  await f.send('playAdjust',{session:'s01',seat:'me',kind:'coin',amount:5,reason:'보상'})
  await f.send('playAdjust',{session:'s01',seat:'me',kind:'item',item:'던전용 식량',amount:-1})
  await f.send('playAdjust',{session:'s01',seat:'me',kind:'hp',amount:4,reason:'붕대'})
  const no=await f.send('playAdjust',{session:'s01',seat:'me',kind:'coin',amount:-5000},false)
  assert.match(no.error,/소지금이 모자라요/)
  st=saved().play.state.me
  assert.deepEqual([st.hp,st.coin,st.items.find(i=>i.name==='던전용 식량').left],[5,view.coins+5,4])
  assert.match(saved().play.feed.at(-1).text,/직접 조정 · 붕대/)
  assert.equal(f.session('s01').play.state.me.hp,5)

  // 마치면 다음 회차가 그 수치에서 시작한다.
  await f.send('closeSession',{session:'s01',endQuestions:[false,false,false]})
  assert.equal(f.stored().progress.state.hp,5)
  assert.equal(f.stored().friendState.state.maxHp,23)
  await f.send('startSession',{focus:'s02'})
  st=f.stored().sessions.find(s=>s.id==='s02').play.state.me
  assert.deepEqual([st.hp,st.coin,st.debilities,st.items.find(i=>i.name==='던전용 식량').left],[5,view.coins+5,['weak'],4])
})

// 회차를 시작해 첫 발언까지 받은 상태에서, HP를 정해 두고 한 번에 쓰러뜨린다.
async function fallen(...names){
  const f=await preparedTable()
  await f.send('startSession',{focus:'s01'})
  f.saved=()=>f.stored().sessions.find(s=>s.id==='s01')
  f.gm=async(say,extra={},packet={})=>{f.answers.push({say,facts:[],...extra});await f.send('playGm',{session:'s01',...packet})}
  await f.gm('다리가 보인다.')
  if(names.length){
    await f.send('playSay',{session:'s01',text:'다리를 건넌다'})
    const rocks=names.map(to=>({to,die:'d12',bonus:6,ignoreArmor:true,reason:'바위'}))
    f.answers.push(told('바위가 쏟아진다.',rocks))
    await f.send('playGm',{session:'s01'})
    // 한 번에 18이라 두 번 맞아야 쓰러진다.
    await f.send('playSay',{session:'s01',text:'버틴다'})
    f.answers.push(told('또 쏟아져 숨이 멎어 간다.',rocks))
    await f.send('playGm',{session:'s01'})
  }
  return f
}

test('J 마지막 숨 · 7~9는 거래에 답할 때까지 HP 0으로 기다리고, 받아들여야 HP 1, 거절하면 쓰러진다',async()=>{
  for(const accept of [true,false]){
    const f=await fallen('리안')
    const {saved}=f
    f.dice.push(0.5,0.5)
    await f.send('playRoll',{session:'s01'})
    assert.deepEqual([saved().play.action.tier,saved().play.state.me.hp,saved().play.state.me.down],['weak',0,false])
    // 조건을 내미는 응답에서는 수치를 바꿀 수 없다.
    f.answers.push({say:'살려 주마.',facts:[],changes:[{to:'리안',kind:'hp',amount:3,reason:'거래'}]})
    await f.gm('죽음이 묻는다. 네 이름을 두고 가면 돌려보내 주지.')
    assert.match(f.prompts.at(-1).at(-1).content,/거래에 답하기 전/)
    assert.match(f.prompts.at(-1).at(-2).content,/"deal":"조건 제시"/)
    const open=f.session('s01').play
    assert.deepEqual([open.action.stage,open.wait,open.state.me.hp],['deal','me',0])
    // 답하기 전에는 마치거나 말하거나 손으로 고칠 수 없다. 테이블 이야기는 된다.
    await f.send('closeSession',{session:'s01',endQuestions:[]},false)
    await f.send('playSay',{session:'s01',text:'일어선다'},false)
    await f.send('playAdjust',{session:'s01',seat:'me',kind:'hp',amount:3},false)
    await f.send('playCorrect',{session:'s01',action:open.action.id,kind:'void',reason:'취소'},false)
    await f.send('playSay',{session:'s01',text:'이름을 잃으면 어떻게 돼?',table:true})
    await f.gm('아무도 너를 부르지 못해.')
    assert.equal(f.session('s01').play.action.stage,'deal')
    // 조건을 다시 받아도 판정과 거래는 그대로다.
    await f.gm('이름의 뜻만 잊게 될 거야.',{},{again:true})
    assert.deepEqual([saved().play.action.stage,saved().play.action.total],['deal',8])
    await f.send('pauseSession',{session:'s01'})
    await f.send('playDeal',{session:'s01',accept},false)
    await f.send('resumeSession',{session:'s01'})
    await f.send('playDeal',{session:'s01'},false)
    await f.send('playDeal',{session:'s01',accept})
    assert.deepEqual([saved().play.state.me.hp,saved().play.state.me.down,saved().play.wait],accept?[1,false,'gm']:[0,true,'gm'])
    await f.send('playDeal',{session:'s01',accept},false)
    await f.gm(accept?'숨이 돌아온다.':'리안이 눈을 감는다.')
    assert.match(f.prompts.at(-1).at(-1).content,accept?/"deal":"받아들임"/:/"deal":"거절"/)
    assert.equal(saved().play.action,null)
    await f.gm('다시 쓴 묘사.',{},{again:true})
    assert.deepEqual([saved().play.state.me.hp,saved().play.feed.filter(m=>m.change?.kind==='breath').length],[accept?1:0,1])
    await f.send('closeSession',{session:'s01',endQuestions:[]})
  }
})

test('J 마지막 숨 · 두 PC가 함께 쓰러지면 차례로 굴리고, 친구의 거래는 친구가 답한다',async()=>{
  const f=await fallen('리안','서리PC')
  const {saved}=f
  assert.equal(saved().play.action.who,'me')
  f.dice.push(0.99,0.99)
  await f.send('playRoll',{session:'s01'})
  await f.gm('리안의 숨이 돌아온다.')
  assert.deepEqual([saved().play.action?.move,saved().play.action?.who,saved().play.wait],['lastBreath','friend','me'])
  await f.send('closeSession',{session:'s01',endQuestions:[]},false)
  f.dice.push(0.5,0.5)
  await f.send('playRoll',{session:'s01'})
  await f.gm('죽음이 서리에게 묻는다. 검을 두고 갈래?')
  await f.send('playDeal',{session:'s01',accept:true},false)
  // 답이 빠지면 다시 묻고, 친구가 고른 대로 한 번만 적용한다.
  f.answers.push({say:'검은 가져가.'},{say:'검은 가져가.',deal:'accept'})
  await f.send('playFriend',{session:'s01'})
  assert.match(f.prompts.at(-1)[0].content,/deal/)
  assert.equal(JSON.parse(f.prompts.at(-1).at(-2).content).deal.move,'마지막 숨')
  assert.deepEqual([saved().play.state.friend.hp,saved().play.state.friend.down,saved().play.wait],[1,false,'gm'])
  await f.gm('서리도 숨을 들이켠다.')
  assert.deepEqual([saved().play.action,saved().play.wait],[null,'me'])
  // 손으로 0에 맞춘 HP는 마지막 숨을 열지 않는다.
  await f.send('playAdjust',{session:'s01',seat:'me',kind:'hp',amount:-1})
  await f.send('playSay',{session:'s01',text:'주위를 본다'})
  await f.gm('조용하다.')
  assert.equal(saved().play.action,null)
  await f.send('closeSession',{session:'s01',endQuestions:[]})
})

test('J 판정 정정 · 질문 수·미사용 +1·명중 피해가 고친 결과와 맞고, 이미 쓴 것은 되돌리지 않는다',async()=>{
  const f=await fallen()
  const {saved}=f
  const move=async(id,...dice)=>{
    await f.send('playSay',{session:'s01',text:'해 본다'})
    await f.gm('판정이야.',{move:{id,reason:'시도'}})
    f.dice.push(...dice)
    await f.send('playRoll',{session:'s01'})
    return saved().play.action.id
  }
  const fix=(action,mod,ok=true)=>f.send('playCorrect',{session:'s01',action,kind:'mod',mod,reason:'수정치 확인'},ok)
  const seen=async q=>{await f.send('playChoose',{session:'s01',question:q});await f.gm('답이야.')}
  // 4+4+2=10에서 질문 하나를 쓴 뒤 9로 고치면 거기서 끝난다.
  const look=await move('discern',0.5,0.5)
  await seen(0)
  await fix(look,1)
  assert.equal(saved().play.action,null)
  assert.deepEqual([saved().play.actions.at(-1).asks,saved().play.actions.at(-1).unused||0,saved().play.effects.length],[1,0,1])
  await f.send('playChoose',{session:'s01',question:1},false)
  // 끝난 판정이 실패가 되면 안 쓴 +1을 거두고, 되돌리면 돌려준다.
  await fix(look,-2)
  assert.deepEqual([saved().play.effects.length,saved().play.xp.me],[0,1])
  await fix(look,2)
  assert.deepEqual([saved().play.effects.length,saved().play.xp.me],[1,0])
  assert.match(saved().play.feed.at(-1).text,/늘어난 질문/)
  // 대결 3+3+0=6 → 7. 2d6은 그대로, 피해만 새로 한 번 굴린다.
  const hack=await move('hack',0.4,0.4)
  assert.equal(saved().play.action.tier,'miss')
  await f.gm('칼이 빗나간다.')
  f.dice.push(0.5)
  await fix(hack,1)
  let a=saved().play.actions.at(-1)
  assert.deepEqual([a.dice,a.total,a.damage],[[3,3],7,{die:'d8',roll:5}])
  assert.match(saved().play.feed.at(-1).text,/피해 d8 → 5/)
  await fix(hack,0)
  assert.equal(saved().play.actions.at(-1).damage,undefined)
  await fix(hack,1)
  assert.deepEqual(saved().play.actions.at(-1).damage,{die:'d8',roll:5})
  // 이미 쓴 +1은 거두지 않고 그렇게 적는다.
  await f.send('playSay',{session:'s01',text:'다시 친다'})
  await f.gm('대결이야.',{move:{id:'hack',reason:'공격'}})
  f.dice.push(0.5,0.5,0.5)
  await f.send('playRoll',{session:'s01',forward:true})
  f.answers.push(told('맞는다.',[{to:'리안(하늘)',die:'d4',reason:'반격'}]))
  await f.send('playGm',{session:'s01'})
  await fix(look,-2)
  assert.equal(saved().play.effects.filter(e=>e.used).length,1)
  assert.match(saved().play.feed.at(-1).text,/이미 쓴 \+1/)
})

test('J 옛 원고 · 0.9.0 형식의 재료 연결도 시작한 회차와 회고에 들어간다',async()=>{
  const f=await preparedTable()
  const fields=storyFields(f.c,'s01')
  await f.send('editStory',{focus:'s01',changes:[{target:'scenario.new.place',value:'검표소',locked:false,base:'',wasLocked:false}]})
  await f.send('editStory',{focus:'s01',changes:[{target:'session.s01.materials',value:['p01'],locked:false,base:fields['session.s01.materials'].value,wasLocked:false}]})
  f.edit(c=>{for(const s of c.sessions)s.links=[{id:'p01',rev:1}]})
  await f.send('startSession',{focus:'s01'})
  const s=f.stored().sessions.find(s=>s.id==='s01')
  assert.deepEqual(s.started.materials.map(m=>m.text),['검표소'])
  f.answers.push({say:'나루다.',facts:[]})
  await f.send('playGm',{session:'s01'})
  await f.send('closeSession',{session:'s01',endQuestions:[]})
  f.answers.push({recap:'끝.',gmNext:'다음.',checks:[]})
  await f.send('recap',{session:'s01'})
  assert.deepEqual(f.latest().next[0].materials.map(m=>m.text),['검표소'])
})

// 준비된 칸 하나를 눈으로 지정한다. 적지 않은 눈은 가장 큰 값.
const row=x=>[...(x['2d6']||[6,6]).map(v=>(v-1)/6+.01),...[4,6,8,10,12].map(n=>((x['d'+n]||n)-1)/n+.001)]

test('J 호출 수 · 친구 판정·적의 피해는 한 응답에서 끝나고, 내 판정만 결과를 받아 한 번 더 부른다',async()=>{
  const f=await fallen()
  const {saved}=f
  let from=0
  const calls=()=>{const n=f.prompts.length-from;from=f.prompts.length;return n}
  const say=async text=>f.send('playSay',{session:'s01',text})
  const gm=async answer=>{f.answers.push(answer);await f.send('playGm',{session:'s01'})}
  const club={to:'리안(하늘)',die:'d6',reason:'곤봉'}
  const mine=async id=>{
    await gm({say:'판정이야.',facts:[],move:{id,...(id==='defy'?{stat:'dex'}:{}),reason:'시도'}})
    f.dice.push(0.5,0.5,0.5)
    await f.send('playRoll',{session:'s01'})
  }
  const friend=async(answer,...rows)=>{
    f.answers.push({say:'나도 해 볼게.'})
    await f.send('playFriend',{session:'s01'})
    f.dice.push(...rows.flatMap(row))
    await gm(answer)
    assert.deepEqual([saved().play.wait,saved().play.action],['me',null])
  }
  calls()
  await say('안녕');await gm({say:'응.',facts:[]})
  assert.equal(calls(),1)
  await say('건넌다');await mine('defy');await gm({say:'건넜지만 등불이 기운다.',facts:[]})
  assert.equal(calls(),2)
  await say('벤다');await mine('hack');await gm(told('베었지만 곤봉이 온다.',[club]))
  assert.equal(calls(),2)
  await say('지나간다');await gm(told('곤봉이 날아든다.',[club]))
  assert.equal(calls(),1)
  await friend(x=>({say:'뛰어넘는다.',facts:[],check:checked(x,{id:'defy',stat:'dex',reason:'뛴다'})}))
  assert.equal(calls(),2)
  // 친구의 대결 5+3, 피해, 반격까지. 칸은 순서대로 하나씩 쓴다.
  const pc=saved().started.pcs.find(p=>p.seat==='friend'),hp=saved().play.state.friend.hp,armor=saved().play.state.friend.armor
  const base=8+pc.mods.str,tier=base>=10?'strong':'weak'
  await friend(x=>({say:'베고, 스친다.',facts:[],check:checked(x,{id:'hack',reason:'벤다'}),harm:strikes(x,[{to:'서리PC(서리)',die:'d6',reason:'반격'}],1)}),
    {'2d6':[5,3],[pc.damage]:7},{d6:5})
  assert.equal(calls(),2)
  const done=saved().play.actions.at(-1)
  assert.deepEqual([done.dice,done.total,done.tier,done.damage.roll,saved().play.state.friend.hp],[[5,3],base,tier,7,hp-Math.max(0,5-armor)])
  assert.deepEqual(saved().play.dice.log.map(x=>[x.slot,x.formula]),[[0,'2d6'],[0,pc.damage],[1,'d6']])
  // 친구의 상황 파악은 가까운 질문의 답까지. +1은 친구에게 남고, 쓰면 합에 들어간다.
  await friend(x=>({say:'무언가 온다.',facts:[],check:checked(x,{id:'discern',reason:'살핀다',asked:[1]})}),{'2d6':[6,6]})
  assert.equal(calls(),2)
  assert.deepEqual([saved().play.effects.map(e=>e.seat),saved().play.actions.at(-1).unused],[['friend'],2])
  assert.match(saved().play.feed.at(-2).text,/질문 · 곧 무슨 일이/)
  await friend(x=>({say:'미끄러진다.',facts:[],check:checked(x,{id:'defy',stat:'dex',reason:'뛴다',forward:true})}),{'2d6':[1,1]})
  assert.deepEqual([saved().play.actions.at(-1).bonus,saved().play.effects.filter(e=>!e.used).length,saved().play.xp.friend],[1,0,1])
  // 다시 받으면 쓴 +1과 경험치도 되돌아갔다가 같은 눈으로 다시 정해진다.
  f.answers.push(x=>({say:'또 미끄러진다.',facts:[],check:checked(x,{id:'defy',stat:'dex',reason:'뛴다'})}))
  await f.send('playGm',{session:'s01',again:true})
  assert.deepEqual([saved().play.actions.at(-1).dice,saved().play.effects.filter(e=>!e.used).length,saved().play.xp.friend],[[1,1],1,1])
  assert.equal(saved().play.feed.filter(m=>m.roll?.pc&&m.roll.total<=5).length,1)
})

test('J 준비한 주사위 · 틀린 값은 저장하지 않고 맞는 값을 알려 주며, 실패해도 같은 눈이 남고 내 눈은 미리 보이지 않는다',async()=>{
  const f=await fallen()
  const {saved}=f
  f.answers.push({say:'벤다.'})
  await f.send('playFriend',{session:'s01'})
  f.dice.push(...[{'2d6':[5,3],d10:7},{d6:5}].flatMap(row))
  const good=x=>({say:'벤다.',facts:[],check:checked(x,{id:'hack',reason:'벤다'}),harm:strikes(x,[{to:'서리PC',die:'d6',reason:'반격'}],1)})
  const bad=change=>x=>{const v=good(x);change(v);return v}
  // 공급자 오류여도 눈은 이미 저장돼 있다.
  f.answers.push(Error('429 rate limit'))
  const limited=await f.send('playGm',{session:'s01'},false)
  assert.match(limited.error,/요청 한도/)
  const rows=saved().play.dice.rows
  assert.deepEqual([rows.length,rows[0]['2d6'],rows[1].d6],[8,[5,3],5])
  const still=()=>[saved().play.state,saved().play.xp,saved().play.dice,saved().play.feed.length,saved().play.wait]
  const before=still()
  for(const [change,why] of [[v=>v.check.total++,/total=\d+, tier=/],[v=>{v.check.tier='miss'},/tier=/],[v=>v.check.damage--,/damage=7/],
    [v=>{v.harm[0].roll=6},/roll=5/],[v=>v.harm[0].taken++,/taken=/],[v=>{v.harm[0].fallen=true},/fallen 없음/]]){
    f.answers.push(bad(change),bad(change))
    const no=await f.send('playGm',{session:'s01'},false)
    assert.match(no.error,why)
    assert.match(f.prompts.at(-1).at(-1).content,why)
    assert.deepEqual(still(),before)
  }
  // 알려 준 값으로 고치면 그대로 통과한다.
  f.answers.push(bad(v=>v.harm[0].taken++),good)
  await f.send('playGm',{session:'s01'})
  assert.deepEqual([saved().play.dice.used,saved().play.dice.rows],[2,rows])
  // 차례가 끝난 뒤에만 준비한 칸이 화면에 간다. 친구와 회고에는 가지 않는다.
  assert.equal(f.session('s01').play.dice.log.length,3)
  f.answers.push({say:'숨을 고른다.'})
  await f.send('playFriend',{session:'s01'})
  assert.ok(!/"dice"|"d12"/.test(f.prompts.at(-1).at(-1).content))
  assert.equal(f.session('s01').play.dice,undefined)
  f.answers.push({say:'고요하다.',facts:[]})
  await f.send('playGm',{session:'s01'})
  // 새 행동은 새 묶음. 내 차례의 GM 입력에는 2d6이 없고 check도 쓸 수 없다.
  await f.send('playSay',{session:'s01',text:'벤다'})
  assert.equal(saved().play.dice,undefined)
  f.answers.push({say:'대결이야.',facts:[],check:{id:'hack',reason:'벤다',total:9,tier:'weak'}},{say:'대결이야.',facts:[],move:{id:'hack',reason:'벤다'}})
  await f.send('playGm',{session:'s01'})
  assert.match(f.prompts.at(-1).at(-1).content,/친구 PC의 발언에 답할 때만/)
  assert.ok(!/"2d6"/.test(f.prompts.at(-1).at(-2).content))
  assert.equal(f.session('s01').play.dice,undefined)
  f.dice.push(0,0)
  await f.send('playRoll',{session:'s01'})
  const kept=saved().play.dice.rows
  f.answers.push(told('넘어진다.',[{to:'리안',die:'d4',reason:'돌바닥'}]))
  await f.send('playGm',{session:'s01'})
  assert.deepEqual([saved().play.dice.rows,saved().play.dice.used],[kept,1])
})

test('J 옛 회차 · 0.12에서 멈춘 친구 판정과 피해 묘사는 그 방식으로 끝난다',async()=>{
  const f=await fallen()
  const {saved}=f
  // 친구 판정 카드가 열린 채 저장된 회차.
  f.edit(c=>{const p=c.sessions[0].play;delete p.dice;p.action={id:'a900',move:'hack',label:'대결',who:'friend',stat:'str',statLabel:'근력',mod:1,reason:'벤다',stage:'roll'}})
  f.dice.push(0.5,0.5,0.5)
  await f.send('playRoll',{session:'s01'})
  f.answers.push(told('베었다.',[{to:'서리PC(서리)',die:'d4',reason:'반격'}]))
  await f.send('playGm',{session:'s01'})
  assert.equal(saved().play.actions.at(-1).who,'friend')
  // 엔진이 이미 뺀 피해를 묘사할 차례인 회차.
  f.edit(c=>{const p=c.sessions[0].play;p.state.me.hp=0;p.wait='gm';p.pending={kind:'harm',from:'me',harm:[{seat:'me',die:'d6',roll:4,bonus:0,armor:1,taken:3,from:3,to:0,max:19,reason:'곤봉'}]}})
  f.answers.push({say:'곤봉이 또 온다.',facts:[],harm:[{to:'리안',die:'d4',roll:1,taken:0,reason:'곤봉'}]},{say:'리안이 쓰러진다.',facts:[]})
  await f.send('playGm',{session:'s01'})
  assert.match(f.prompts.at(-1).at(-2).content,/"fallen":true/)
  assert.deepEqual([saved().play.state.me.hp,saved().play.action.move],[0,'lastBreath'])
})

test('J 친구 판정 재요청 · 빠진 능력치와 소모품 이름을 짚어 알려 주고, 이름 뒤의 개수는 알아듣는다',async()=>{
  const f=await fallen()
  const {saved}=f
  const kit=saved().play.state.friend.items[0]
  const act=async(...answers)=>{
    f.answers.push({say:'해 볼게.'})
    await f.send('playFriend',{session:'s01'})
    f.answers.push(...answers)
    await f.send('playGm',{session:'s01'})
    return f.prompts.at(-1).at(-1).content
  }
  const leap=(x,stat)=>({say:'뛰어넘는다.',facts:[],check:checked(x,{id:'defy',stat:'dex',reason:'뛴다'}),...stat})
  const noStat=x=>{const v=leap(x);delete v.check.stat;return v}
  assert.match(await act(noStat,x=>leap(x)),/위험 무릅쓰기의 check\.stat에는 str·dex·con·int·wis·cha 중 하나를 꼭 써요/)
  const use=item=>x=>leap(x,{changes:[{to:'서리PC(서리)',kind:'item',...(item?{item}:{}),amount:-1,reason:'사용'}]})
  const hint=await act(use(),use(kit.name+' '+kit.left+'/'+kit.max+kit.unit))
  assert.ok(hint.includes('item에 쓸 수 있는 소모품: '+kit.name))
  assert.equal(saved().play.state.friend.items[0].left,kit.left-1)
  // 지침의 응답 예시에는 빠뜨리기 쉬운 칸이 모두 있다.
  const system=f.prompts.at(-1)[0].content
  for(const key of ['"check":{"id":"hack","stat":"str"','"kind":"item","item":"소모품 이름"','같은 첫 칸에서 roller.damage'])assert.ok(system.includes(key),key)
})

test('J 대결의 반격 · 부분 성공이면 적이 쓰러져도 반격 피해를 빠뜨릴 수 없고, 사소한 표기 차이는 거절하지 않는다',async()=>{
  const f=await fallen()
  const {saved}=f
  const turn=async(...answers)=>{
    f.answers.push({say:'간다.'})
    await f.send('playFriend',{session:'s01'})
    f.answers.push(...answers)
    await f.send('playGm',{session:'s01'})
  }
  const str=saved().started.pcs.find(p=>p.seat==='friend').mods.str
  const weak=8-str
  f.dice.push(...row({'2d6':[weak-Math.min(6,weak-1),Math.min(6,weak-1)]}))
  const cut=(x,harm)=>({say:'적이 쓰러진다.',facts:[],check:checked(x,{id:'hack',reason:'벤다'}),...(harm?{harm:strikes(x,[{to:'서리PC(서리)',die:'d6',reason:'반격'}],1)}:{})})
  await turn(x=>cut(x),x=>cut(x,true))
  assert.match(f.prompts.at(-1).at(-1).content,/반격이 먼저 들어왔어요\. harm에 서리PC\(서리\)의 피해를 써요/)
  assert.deepEqual([saved().play.actions.at(-1).tier,saved().play.dice.log.length],['weak',3])
  assert.ok(JSON.parse(f.prompts.at(-1).at(-2).content).moves.find(m=>m.id==='hack').counter)
  // 내 대결도 같다. 반격이 없으면 한 번 더 받는다.
  await f.send('playSay',{session:'s01',text:'나도 벤다'})
  f.answers.push({say:'대결이야.',facts:[],move:{id:'hack',reason:'벤다'}})
  await f.send('playGm',{session:'s01'})
  const mine=8-saved().play.action.mod,a=Math.min(6,mine-1)
  f.dice.push((a-1)/6+.01,(mine-a-1)/6+.01,0.5)
  await f.send('playRoll',{session:'s01'})
  f.answers.push({say:'베었다.',facts:[]},told('베었지만 맞는다.',[{to:'리안(하늘)',die:'d4',reason:'반격'}]))
  await f.send('playGm',{session:'s01'})
  assert.match(f.prompts.at(-1).at(-1).content,/harm에 리안\(하늘\)의 피해를 써요/)
  // 빗나갔는데 남은 damage, 글자로 쓴 질문 번호는 그대로 받는다.
  await f.send('playSay',{session:'s01',text:'물러선다'})
  f.answers.push({say:'고요하다.',facts:[]})
  await f.send('playGm',{session:'s01'})
  f.dice.push(...row({'2d6':[1,1]}))
  await turn(x=>{const v=cut(x);v.check.damage=4;return v})
  assert.deepEqual([saved().play.actions.at(-1).tier,saved().play.actions.at(-1).damage],['miss',undefined])
  f.dice.push(...row({'2d6':[6,6]}))
  await turn(x=>({say:'보인다.',facts:[],check:checked(x,{id:'discern',reason:'살핀다',asked:['1','2']})}))
  assert.deepEqual(saved().play.actions.at(-1).asked,[1,2])
})

test('J 쓰러진 PC · 말하기와 차례 넘기기를 막고, 다음 회차는 구조와 새 PC 중에서 고른 뒤에만 시작한다',async()=>{
  const f=await fallen('리안','서리PC')
  const {saved}=f
  f.dice.push(0,0)
  await f.send('playRoll',{session:'s01'})
  await f.gm('리안이 가라앉는다.')
  // 친구의 마지막 숨이 열려 있다. 10+로 버티면 친구만 남는다.
  f.dice.push(0.99,0.99)
  await f.send('playRoll',{session:'s01'})
  await f.gm('서리가 숨을 들이켠다.')
  assert.deepEqual([saved().play.state.me.down,saved().play.state.friend.down],[true,false])
  assert.match((await f.send('playSay',{session:'s01',text:'일어난다'},false)).error,/쓰러져 있어/)
  await f.send('playSay',{session:'s01',text:'이제 어떻게 돼?',table:true})
  await f.gm('서리의 차례야.')
  f.answers.push({say:'리안을 끌어낸다.'})
  await f.send('playFriend',{session:'s01'})
  await f.gm('서리가 리안을 끌어낸다.')
  // 친구도 쓰러지면 차례를 넘길 수 없다.
  f.edit(c=>Object.assign(c.sessions[0].play.state.friend,{hp:0,down:true}))
  assert.match((await f.send('playFriend',{session:'s01'},false)).error,/쓰러져 있어/)
  assert.match((await f.send('afterFall',{seat:'me',after:'rescue'},false)).error,/마친 뒤/)
  await f.send('closeSession',{session:'s01',endQuestions:[true,false,false]})
  const before=structuredClone(f.stored().progress)

  // 고르기 전에는 시작할 수 없고, 고른 값은 시작 전까지 바꿀 수 있다.
  assert.match((await f.send('startSession',{focus:'s02'},false)).error,/리안 · 지난 회차에 쓰러졌어요/)
  await f.send('afterFall',{seat:'me',after:'살림'},false)
  await f.send('afterFall',{seat:'me',after:'new'})
  assert.match((await f.send('startSession',{focus:'s02'},false)).error,/새 PC의 시트가 아직 없어요/)
  await f.send('afterFall',{seat:'me',after:'rescue'})
  assert.match((await f.send('startSession',{focus:'s02'},false)).error,/서리PC · 지난 회차에 쓰러졌어요/)

  // 친구는 새 PC로. 이름과 직업이 같아도 새 수치로 시작한다.
  await f.send('afterFall',{seat:'friend',after:'new'})
  f.edit(c=>Object.assign(c.sessions[0].close,{recap:'다리에서 둘이 쓰러졌다.',gmNext:secret}))
  f.answers.push({...f.kit.visible(character(f.kit,'전사','서리PC')),reason:'쌍둥이가 왔어.'})
  await f.send('friend',{again:true})
  // 친구는 공개 회고와 쓰러진 이전 PC를 알고, GM 메모는 받지 않는다.
  const asked=JSON.stringify(f.prompts.at(-1))
  assert.deepEqual([f.latest().instead,f.latest().previous[0].recap,asked.includes(secret)],['서리PC','다리에서 둘이 쓰러졌다.',false])
  assert.equal(f.stored().friendState,undefined)
  await f.send('startSession',{focus:'s02'})
  const s=f.stored().sessions.find(s=>s.id==='s02'),{me,friend}=s.play.state
  assert.deepEqual([me.hp,me.down,friend.hp,friend.down],[1,false,friend.maxHp,false])
  assert.deepEqual([me.coin,me.items,f.stored().progress.xp],[before.state.coin,before.state.items,before.xp])
  assert.equal(f.stored().progress.after,undefined)
  assert.equal(s.play.feed.filter(m=>m.change).map(m=>m.text).join(),'리안 · 지난 회차에 쓰러졌다가 구조됨 · HP 1로 시작,서리PC · 쓰러진 서리PC 대신 새로 합류함')
  assert.deepEqual(f.stored().joined,{})
  // GM은 첫 장면에서 구조된 PC를 안다. 다시 받아도 같다.
  f.answers.push({say:'눈을 뜨니 검표소야.',facts:[]},{say:'누가 널 업고 왔어.',facts:[]})
  await f.send('playGm',{session:'s02'})
  assert.deepEqual(f.latest().task.rescued,['리안(하늘)'])
  await f.send('playGm',{session:'s02',again:true})
  assert.deepEqual(f.latest().task.rescued,['리안(하늘)'])
  assert.equal(f.latest().pcs[0].state.hp,'1/19')
  // 누구 대신 합류했는지는 회차 내내 GM과 친구에게 간다.
  const joined=[{pc:'서리PC(서리)',instead:'서리PC'}]
  assert.deepEqual(f.latest().joined,joined)
  await f.send('playSay',{session:'s02',text:'넌 누구야?'})
  f.answers.push({say:'다들 널 본다.',facts:[]},{say:'새로 왔어.'})
  await f.send('playGm',{session:'s02'})
  assert.deepEqual([f.latest().joined,f.latest().task.rescued],[joined,undefined])
  await f.send('playFriend',{session:'s02'})
  assert.deepEqual(f.latest().joined,joined)
})

test('J 쓰러진 PC · 직접 조정으로 HP 0인 채 마쳐도 쓰러진 것으로 남고, HP를 올리고 마치면 묻지 않는다',async()=>{
  const f=await fallen()
  const adjust=(seat,amount)=>f.send('playAdjust',{session:'s01',seat,kind:'hp',amount})
  await adjust('me',-99);await adjust('friend',-99);await adjust('friend',3)
  assert.deepEqual([f.saved().play.state.me.hp,!!f.saved().play.state.me.down],[0,false])
  await f.send('closeSession',{session:'s01',endQuestions:[false,false,false]})
  const fell=f.saved().play.feed.filter(m=>m.change?.kind==='fall').map(m=>m.text)
  assert.deepEqual(fell,['리안 · HP 0으로 회차를 마쳐 쓰러짐'])
  assert.match((await f.send('startSession',{focus:'s02'},false)).error,/리안 · 지난 회차에 쓰러졌어요/)
  await f.send('afterFall',{seat:'me',after:'rescue'})
  assert.match((await f.send('afterFall',{seat:'friend',after:'rescue'},false)).error,/쓰러진 PC가 아니에요/)
  await f.send('startSession',{focus:'s02'})
  const s=f.stored().sessions.find(s=>s.id==='s02')
  assert.deepEqual([s.play.state.me.hp,s.play.state.friend.hp,s.play.pending.rescued],[1,3,['리안(하늘)']])
})

test('J 쓰러진 PC · HP 0으로 마친 PC를 새 PC로 바꾸면 누구 대신인지 남는다',async()=>{
  const f=await fallen()
  await f.send('playAdjust',{session:'s01',seat:'me',kind:'hp',amount:-99})
  await f.send('closeSession',{session:'s01',endQuestions:[true,true,true]})
  await f.send('afterFall',{seat:'me',after:'new'})
  await f.send('submit',{sheet:character(f.kit,'도적','도윤')})
  f.answers.push({approve:true,comment:'좋아.'})
  await f.send('review')
  await f.send('startSession',{focus:'s02'})
  const s=f.stored().sessions.find(s=>s.id==='s02')
  assert.deepEqual([s.started.joined,s.play.state.me.hp],[[{pc:'도윤(하늘)',instead:'리안'}],19])
})

test('J 쓰러진 PC · 새 시트가 승인되면 레벨과 수치가 새로 시작하고, 쉬는 친구는 고르지 않아도 된다',async()=>{
  const f=await fallen('리안','서리PC')
  for(const say of ['리안이 가라앉는다.','서리도 가라앉는다.']){
    f.dice.push(0,0)
    await f.send('playRoll',{session:'s01'})
    await f.gm(say)
  }
  await f.send('closeSession',{session:'s01',endQuestions:[true,true,true]})
  await f.send('afterFall',{seat:'me',after:'new'})
  const next=character(f.kit,'도적','리안')
  next.intro='언니를 찾으러 온 다른 리안.'
  await f.send('submit',{sheet:next})
  // 승인 전에는 옛 기록을 지우지 않는다.
  assert.equal(f.stored().progress.state.down,true)
  await f.send('startSession',{focus:'s02',friend:false},false)
  f.answers.push({approve:true,comment:'좋아.'})
  await f.send('review')
  assert.equal(f.stored().progress,undefined)
  await f.send('startSession',{focus:'s02',friend:false})
  const s=f.stored().sessions.find(s=>s.id==='s02')
  assert.deepEqual([s.play.state.me.hp,s.play.state.me.down,s.play.pending,s.play.feed.map(m=>m.text)],[19,false,{kind:'opening'},['리안 · 쓰러진 리안 대신 새로 합류함']])
  assert.equal(f.stored().friendState.state.down,true)
})

// 적 HP: GM이 한 번 등록하고, 그 뒤 숫자는 엔진만 바꾼다.
const guard={name:'경비',hp:6,armor:1}
const foesNow=f=>f.saved().play.foes.map(x=>[x.name,x.hp,!!x.out])
const attack=async(f,extra)=>{
  await f.send('playSay',{session:'s01',text:'벤다'})
  await f.gm('대결이야.',{move:{id:'hack',reason:'벤다',target:'경비'},...extra})
}

test('J 적 HP · 내 공격은 GM을 부르기 전에 장갑과 HP로 계산되고, 다시 받아도 두 번 깎이지 않는다',async()=>{
  const f=await fallen()
  await attack(f,{foes:[guard]})
  assert.deepEqual(foesNow(f),[['경비',6,false]])
  f.dice.push(0.99,0.99,0.5)
  await f.send('playRoll',{session:'s01'})
  assert.equal(f.saved().play.feed.at(-1).text,'경비 · 피해 d8 → 5 − 장갑 1 = 4 · HP 6 → 2')
  await f.gm('경비가 비틀거린다.')
  assert.deepEqual(f.latest().action.hit,{name:'경비',armor:1,taken:4,hp:'6 → 2 / 6'})
  await f.gm('경비가 이를 악문다.',{},{again:true})
  assert.deepEqual(foesNow(f),[['경비',2,false]])
  // 등록된 적을 다시 써도 엔진의 숫자가 남는다. 이번에는 쓰러진다.
  await attack(f,{foes:[guard]})
  f.dice.push(0.99,0.99,0.5)
  await f.send('playRoll',{session:'s01'})
  await f.gm('경비가 쓰러진다.')
  assert.equal(f.latest().action.hit.fallen,true)
  assert.deepEqual(foesNow(f),[['경비',0,false]])
  // 쓰러진 적은 노릴 수 없고, 거절한 응답은 저장하지 않는다.
  await f.send('playSay',{session:'s01',text:'또 벤다'})
  const feed=f.saved().play.feed.length,bad={say:'대결이야.',facts:[],move:{id:'hack',reason:'벤다',target:'경비'}}
  f.answers.push(bad,bad)
  await f.send('playGm',{session:'s01'},false)
  assert.equal(f.saved().play.feed.length,feed)
  assert.match(JSON.stringify(f.prompts.at(-1)),/이미 쓰러졌거나 자리를 떠났어요/)
})

test('J 적 HP · 대상이 없거나 등록되지 않은 공격은 되돌리고, 무엇을 써야 하는지 알려 준다',async()=>{
  const f=await fallen()
  for(const [target,why] of [[null,/move.target에 공격받는 적의 이름/],['유령',/유령 · 등록되지 않은 적/]]){
    await f.send('playSay',{session:'s01',text:'벤다'})
    f.answers.push({say:'대결이야.',facts:[],move:{id:'hack',reason:'벤다',target}},{say:'허공이야.',facts:[]})
    await f.send('playGm',{session:'s01'})
    assert.match(JSON.stringify(f.prompts.at(-1)),why)
    assert.equal(f.saved().play.action,null)
  }
  // PC 이름이나 범위를 벗어난 수치로는 등록할 수 없다.
  for(const foes of [[{name:'리안',hp:6,armor:0}],[{name:'괴물',hp:999,armor:0}],[{name:'괴물',hp:6,armor:9}]]){
    await f.send('playSay',{session:'s01',text:'본다'})
    f.answers.push({say:'나타난다.',facts:[],foes},{say:'아무도 없다.',facts:[]})
    await f.send('playGm',{session:'s01'})
    assert.deepEqual(f.saved().play.foes,[])
  }
})

test('J 적 HP · 친구의 공격은 미리 계산한 결과로 한 응답에서 끝나고, 쓰러짐이 다르면 되돌린다',async()=>{
  const f=await fallen()
  await f.send('playSay',{session:'s01',text:'누구냐'})
  await f.gm('경비 둘이 막아선다.',{foes:[{...guard,name:'경비 1'},{...guard,name:'경비 2',hp:20}]})
  const turn=async(...answers)=>{
    f.answers.push({say:'벤다.'})
    await f.send('playFriend',{session:'s01'})
    f.answers.push(...answers)
    await f.send('playGm',{session:'s01'})
  }
  const cut=(target,flip)=>x=>{
    const v=checked(x,{id:'hack',reason:'벤다',target}),down=!!x.foes.find(y=>y.name===target).ifHit.fallen!==!!flip
    return {say:'벤다.',facts:[],check:{...v,...(down?{fallen:true}:{})}}
  }
  const calls=f.prompts.length
  await turn(cut('경비 1',true),cut('경비 1'))
  assert.equal(f.prompts.length-calls,3)
  assert.match(JSON.stringify(f.prompts.at(-1)),/check.fallen=true로 쓰고/)
  const seen=JSON.parse(f.prompts.at(-1).findLast(m=>m.role==='user'&&m.content.startsWith('{')).content).foes
  assert.deepEqual([seen[0].ifHit.fallen,seen[1].ifHit.fallen],[true,undefined])
  assert.deepEqual(foesNow(f).map(x=>x[1]),[0,20])
  await turn(cut('경비 2'))
  assert.ok(f.saved().play.foes[1].hp<20)
  // 친구는 적의 상태를 알지만, 미리 굴린 결과는 모른다.
  f.answers.push({say:'물러선다.'})
  await f.send('playFriend',{session:'s01'})
  assert.deepEqual([f.latest().foes[0].fallen,JSON.stringify(f.latest()).includes('ifHit')],[true,false])
  // 새 적을 등록하면서 바로 공격할 수도 있다. 다시 받으면 등록과 피해가 함께 되돌아간다.
  const rat=(hp,extra={})=>x=>({say:'쥐를 벤다.',facts:[],foes:[{name:'큰 쥐',hp,armor:0}],check:checked(x,{id:'hack',reason:'벤다',target:'큰 쥐',...extra})})
  f.answers.push(rat(3,{fallen:true}))
  await f.send('playGm',{session:'s01'})
  assert.equal(f.saved().play.foes.at(-1).hp,0)
  f.answers.push({say:'서리가 물러선다.',facts:[]})
  await f.send('playGm',{session:'s01',again:true})
  assert.deepEqual(f.saved().play.foes.map(x=>x.name),['경비 1','경비 2'])
})

test('J 적 HP · 정정과 취소는 적의 HP를 돌려주고, 도망·재등장·직접 조정을 기록한다',async()=>{
  const f=await fallen()
  const hp=()=>f.saved().play.foes[0].hp
  await attack(f,{foes:[{...guard,hp:12}]})
  f.dice.push(0.5,0.5,0.5)
  await f.send('playRoll',{session:'s01'})
  const mod=f.saved().play.action.mod
  f.answers.push(told('베이고 반격한다.',[{to:'리안',die:'d4',reason:'반격'}]))
  await f.send('playGm',{session:'s01'})
  const id=f.saved().play.actions.at(-1).id,fix=x=>f.send('playCorrect',{session:'s01',action:id,reason:'확인',...x})
  assert.equal(hp(),8)
  await fix({kind:'mod',mod:-3});assert.equal(hp(),12)
  await fix({kind:'mod',mod});assert.equal(hp(),8)
  await fix({kind:'void'});assert.equal(hp(),12)
  await f.send('playSay',{session:'s01',text:'쫓는다'})
  await f.gm('경비가 달아난다.',{foes:[{name:'경비',out:true,reason:'도망'}]})
  assert.equal(f.saved().play.feed.at(-1).text,'경비 · 장면에서 빠짐 · 도망')
  await f.send('playSay',{session:'s01',text:'기다린다'})
  await f.gm('경비가 돌아온다.',{foes:[{name:'경비',hp:30,armor:0}]})
  assert.deepEqual([foesNow(f),f.saved().play.foes[0].maxHp],[[['경비',12,false]],12])
  const seat=f.saved().play.foes[0].id
  await f.send('playAdjust',{session:'s01',seat,kind:'coin',amount:3},false)
  await f.send('playAdjust',{session:'s01',seat,kind:'hp',amount:-99,reason:'함정'})
  assert.match(f.saved().play.feed.at(-1).text,/^경비 · HP -99 · HP 12 → 0 · 쓰러짐 · 직접 조정 · 함정/)
  // 회고는 적의 마지막 상태를 받는다.
  f.answers.push({recap:'경비를 물리쳤다.',gmNext:'없음',checks:[]})
  await f.send('closeSession',{session:'s01',endQuestions:[false,false,false]})
  await f.send('recap',{session:'s01'})
  assert.equal(f.latest().foes[0].fallen,true)
})

// 사격 7~9의 대가: 엔진이 먼저 처리하고 GM은 그 결과를 받는다.
const shoot=async(f,hp=8)=>{
  await f.send('playSay',{session:'s01',text:'단검을 던진다'})
  await f.gm('사격이야.',{move:{id:'volley',reason:'던진다',target:'경비'},foes:[{name:'경비',hp,armor:1}]})
  f.dice.push(0.4,0.4,0.7)
  await f.send('playRoll',{session:'s01'})
  assert.equal(f.saved().play.action.tier,'weak')
}

test('J 사격의 대가 · 7~9면 GM을 부르기 전에 고르고, 피해 감소는 엔진이 굴려 적의 HP에 반영한다',async()=>{
  const f=await fallen(),hp=()=>f.saved().play.foes[0].hp
  const calls=f.prompts.length
  await shoot(f)
  // 고르기 전에는 적이 다치지 않고, GM도 부르지 않는다.
  assert.deepEqual([hp(),f.saved().play.action.stage,f.saved().play.wait,f.prompts.length-calls],[8,'pick','me',1])
  assert.deepEqual(f.session('s01').play.action.prices.map(x=>x.id),['danger','ammo','less'])
  await f.send('playSay',{session:'s01',text:'다른 일을 한다'},false)
  await f.send('playFriend',{session:'s01'},false)
  for(const price of [undefined,'toString','none'])await f.send('playPick',{session:'s01',price},false)
  f.dice.push(0.2)
  await f.send('playPick',{session:'s01',price:'less'})
  await f.send('playPick',{session:'s01',price:'danger'},false)
  // d8 6 − 감소 2 − 장갑 1 = 3
  assert.equal(f.saved().play.feed.at(-1).text,'경비 · 피해 감소 d6 → 2 · 피해 d8 → 6 − 2 − 장갑 1 = 3 · HP 8 → 5')
  await f.gm('단검이 스친다.')
  const {choice,outcome,damage,hit}=f.latest().action
  assert.deepEqual([choice,damage,hit.taken,hit.hp],['피해 감소','4 (d8)',3,'8 → 5 / 8'])
  assert.match(outcome,/플레이어가 고른 대가/)
  assert.equal(f.prompts.length-calls,2)
  // 다시 받아도 고른 대가와 피해는 그대로다.
  await f.gm('단검이 얕게 박힌다.',{},{again:true})
  assert.deepEqual([hp(),f.latest().action.choice],[5,'피해 감소'])
  // 10+로 고치면 감소가 사라지고, 되돌리면 다시 붙는다.
  const a=f.saved().play.actions.at(-1),fix=mod=>f.send('playCorrect',{session:'s01',action:a.id,kind:'mod',mod,reason:'확인'})
  await fix(4);assert.deepEqual([f.saved().play.actions.at(-1).tier,hp()],['strong',3])
  await fix(a.mod);assert.equal(hp(),5)
  await f.send('playCorrect',{session:'s01',action:a.id,kind:'void',reason:'확인'})
  assert.equal(hp(),8)
})

test('J 사격의 대가 · 다른 대가는 피해를 온전히 주고, 감소가 피해보다 크면 스치기만 한다',async()=>{
  for(const price of ['danger','ammo']){
    const f=await fallen()
    await shoot(f)
    await f.send('playPick',{session:'s01',price})
    assert.equal(f.saved().play.foes[0].hp,3)
    await f.gm('맞는다.')
    assert.deepEqual([f.latest().action.choice,f.latest().action.hit.less],[price==='danger'?'위험한 위치로 몰리기':'탄약 소모',undefined])
  }
  const f=await fallen()
  await shoot(f)
  await f.send('playPick',{session:'s01',price:'less'})
  assert.match(f.saved().play.feed.at(-1).text,/스치기만 함 · HP 8 그대로/)
  await f.gm('스친다.')
  assert.deepEqual([f.latest().action.hit.grazed,f.latest().action.hit.blocked],[true,undefined])
})

test('J 사격의 대가 · 친구는 행동할 때 미리 고르고, 호출을 늘리지 않으며, 다시 받아도 같은 값이다',async()=>{
  const f=await fallen()
  await f.send('playSay',{session:'s01',text:'누구냐'})
  await f.gm('경비가 막아선다.',{foes:[{name:'경비',hp:20,armor:0}]})
  const calls=f.prompts.length
  f.answers.push({say:'단검을 던지려 한다.',price:'less'})
  await f.send('playFriend',{session:'s01'})
  assert.deepEqual(Object.keys(f.latest().price),['danger','ammo','less'])
  const mod=f.saved().started.pcs.find(p=>p.seat==='friend').mods.dex,need=8-mod,x=Math.floor(need/2),y=need-x
  f.dice.push(0.2,(x-.5)/6,(y-.5)/6,0.99,0.99,0.99,0.99,0.99)
  const shot=fallenToo=>i=>({say:'얕게 박힌다.',facts:[],check:{...checked(i,{id:'volley',reason:'던진다',target:'경비'}),...(fallenToo?{fallen:true}:{})}})
  let seen
  f.answers.push(i=>{seen=i;return shot()(i)})
  await f.send('playGm',{session:'s01'})
  assert.equal(f.prompts.length-calls,2)
  assert.deepEqual([seen.roller.price,seen.roller.less,seen.task.price,seen.task.less],['피해 감소',2,undefined,undefined])
  const die=f.saved().play.actions.at(-1).damage.roll
  assert.deepEqual([seen.foes[0].ifHit.taken,seen.foes[0].ifWeakVolley.taken],[die,die-2])
  assert.equal(f.saved().play.foes[0].hp,20-die+2)
  assert.ok(f.saved().play.feed.some(m=>m.role==='friend'&&m.text==='사격의 대가 · 피해 감소'))
  f.answers.push(shot())
  await f.send('playGm',{session:'s01',again:true})
  assert.equal(f.saved().play.foes[0].hp,20-die+2)
  // 고르지 않았거나 엉뚱한 값이면 무시하고, GM은 피해 감소를 내놓지 않는다.
  f.answers.push({say:'또 던지려 한다.',price:'gold'})
  await f.send('playFriend',{session:'s01'})
  await f.gm('빗겨 난다.')
  assert.equal(f.latest().roller.price,undefined)
  assert.doesNotMatch(f.latest().moves.find(m=>m.id==='volley').weak,/피해 감소/)
})
