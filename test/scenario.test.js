import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../dist/backend.js'
import {previewReflection,previewKey,sheetKit,storyFields} from '../dist/frontend.js'

const m=(target,value)=>({target,value,reason:'함께 의논한 내용'})
const first='session.s01.firstQuestion'
const opening='session.s01.opening'
const materials='session.s01.materials'
async function storyTable(ruleId='simple@1'){
  let db,receive,recall,c,seq=0
  const prompts=[],answers=[],responses=[]
  start({
    userStorage:{exists:()=>!!db,getJson:()=>structuredClone(db),setJson:(_,v)=>{db=structuredClone(v)}},
    chats:{get:()=>({character_id:'gm',metadata:{}})},personas:{getActive:()=>({id:'me',name:'나'})},
    characters:{get:id=>({id,name:id}),list:()=>[]},
    generate:{quiet:q=>{prompts.push(structuredClone(q.messages));return JSON.stringify(answers.shift())}},
    registerInterceptor:f=>{recall=f},onFrontendMessage:f=>{receive=f},sendToFrontend:msg=>responses.push(structuredClone(msg))
  })
  async function send(type,extra={},expect=true){
    await receive({requestId:'j'+(++seq),chatId:'test',type,id:c?.id,rev:c?.rev,...extra},'user','tab')
    const result=responses.at(-1)
    assert.equal(result.ok,expect,type+' '+(result.error||''))
    if(result.list)c=result.list[0]
    return result
  }
  await send('create',{title:'두 번 오는 막배',ruleId,gm:'gm',player:'friend'})
  const edit=(focus,items,ok=true)=>{
    const fields=storyFields(c,focus)
    const changes=items.map(([target,value,locked=false])=>({target,value,locked,
      base:fields[target]?.value,wasLocked:fields[target]?.locked}))
    return send('editStory',{focus,changes},ok)
  }
  async function discuss(focus,changes,ok=true){
    answers.push({text:'누구를 마중 나왔는지 묻자.'})
    await send('talk',{room:'group',speaker:'friend',text:'어떻게 시작할까?',focus})
    const reply={changes,summary:'도입을 의논했다.'}
    answers.push(reply)
    if(!ok)answers.push(reply)
    return send('reflect',{room:'group',focus},ok)
  }
  function preview(fields){
    return previewReflection(c,sheetKit(c.build),c.draft,c.rooms.group.proposal,fields)
  }
  function apply(fields,ok=true,seen=previewKey(preview(fields))){
    return send('applyReflection',{room:'group',fields,seen},ok)
  }
  return {send,edit,discuss,preview,apply,answers,prompts,responses,get c(){return c},
    stored:()=>db.list[0],recall:()=>recall([],{userId:'user',chatId:'test',generationType:'normal'})}
}

test('J1 · 회차가 없는 모임에서 약속과 시트 제출은 회차를 만들지 않는다. 첫 질문만 채택해도 승인판과 2회차가 남는다',async()=>{
  const f=await storyTable()
  await f.send('editPlan',{plan:{premise:'막배가 두 번 온다.',tone:'포근하게'}})
  await f.send('plan',{next:'토요일'});await f.send('held')
  await f.send('submit',{sheet:{name:'리안',job:'기록관',intro:'나루에 도착했다.',secret:'시트비밀731',observe:4,talk:3,act:2}})
  f.answers.push({approve:true,comment:'함께 가자.'})
  await f.send('review');await f.send('open')
  assert.equal(f.stored().sessions,undefined)
  assert.equal(f.stored().scenario,undefined)
  await f.send('addSession',{requestId:'same-next'})
  await f.send('addSession',{requestId:'same-next'})
  assert.deepEqual(f.c.sessions.map(s=>s.id),['s01','s02'])
  await f.edit('s02',[['session.s02.opening','서고에서 바람이 분다.']])
  await f.edit('s01',[[opening,'나루'],[first,'무엇이 보여?']])
  const before=f.c
  await f.discuss('s01',[m(first,'누구를 마중 나왔어?'),m(opening,'눈 내리는 나루'),m('plan.tone','신비롭게'),m('sheet.intro','뱃사람')])
  const input=JSON.parse(f.prompts.at(-1).at(-1).content)
  assert.ok(input.editable.story[first])
  assert.doesNotMatch(JSON.stringify(f.prompts.slice(-2)),/시트비밀731|서고에서 바람|s02/)
  assert.equal(f.preview([first]).changes[0].label,'1회차 · 첫 질문')
  await f.apply([first],false,'stale')
  await f.apply([first]);await f.send('open')
  assert.equal(f.c.sessions[0].firstQuestion,'누구를 마중 나왔어?')
  assert.equal(f.c.sessions[0].opening,'나루')
  assert.deepEqual(f.c.sessions[1],before.sessions[1])
  for(const key of ['approved','draft','status','preparation','plan','history','version','versions','meetings'])
    assert.deepEqual(f.c[key],before[key],key)
  assert.equal(f.c.rooms.group.cursor,2)
})

test('J1 · 새 조각과 회차 연결을 함께 채택하며 연결한 재료는 최신 원고를 그대로 쓴다',async()=>{
  const f=await storyTable('dw.kr@1')
  const part='scenario.new.clue'
  await f.discuss('s01',[m(part,'누군가 표를 샀다.'),m(materials,['new.clue'])])
  assert.match(f.preview([materials]).error,/새 재료/)
  await f.apply([materials],false)
  assert.equal(f.stored().scenario,undefined)
  await f.apply([materials,part])
  const id=f.c.scenario.parts[0].id
  assert.deepEqual(f.c.sessions[0].links,[id])
  await f.discuss('s01',[m(first,'누가 표를 샀어?'),m('sheet.intro','배를 기다렸다.')])
  await f.edit('adventure',[['scenario.'+id,'표가 사라졌다.']])
  assert.equal(f.preview([first]).error,'')
  assert.equal(storyFields(f.c,'s01')[materials].value[0],id)
  await f.apply([first,'sheet.intro'])
  assert.equal(f.c.draft.intro,'배를 기다렸다.')
  assert.equal(f.c.sessions[0].firstQuestion,'누가 표를 샀어?')
  await f.edit('s01',[[first,'']])
  // The first question follows the opening: a new opening asks for a new proposal.
  await f.discuss('s01',[m(first,'누구를 기다려?')])
  await f.edit('s01',[[opening,'안개 낀 나루']])
  assert.match(f.preview([first]).error,/참고한 원고나 첫 장면/)
  await f.apply([first],false)
  await f.send('discardReflection',{room:'group'})
  await f.discuss('s01',[m(first,'지금 누구를 찾지?')])
  await f.edit('s01',[[first,'',true]])
  assert.match(f.preview([first]).error,/고정/)
  await f.apply([first],false)
  await f.send('discardReflection',{room:'group'})
  await f.discuss('s01',[m(first,'혼자 왔어?')],false)
  assert.ok(!Object.hasOwn(JSON.parse(f.prompts.at(-2).at(-1).content).editable.story,first))
  assert.equal(f.c.sessions[0].firstQuestion,'')
})

test('J1 · GM 원고의 회차 경계, 작성 실패 후 재시도, 방 대화의 회차 표식을 유지한다',async()=>{
  const f=await storyTable()
  f.answers.push({name:'서리PC',job:'길잡이',intro:'나루를 잘 안다',observe:4,talk:3,act:2,reason:'어울려'})
  await f.send('friend')
  await f.send('saveGmNote',{focus:'adventure',noteRev:0,text:'전체원고_GM009'})
  await f.send('addSession')
  await f.send('editStory',{focus:'s02',changes:[],friendSeat:false},false)
  assert.equal(f.c.sessions[1].seats,undefined)
  f.answers.push({text:'첫날비밀_11'})
  await f.send('gmPrep',{focus:'s01'})
  assert.match(JSON.stringify(f.prompts.at(-1)),/전체원고_GM009/)
  assert.equal(JSON.parse(f.prompts.at(-1).at(-1).content).party[0].name,'서리PC')
  f.answers.push({text:'잘못된 응답',events:[]},{text:''})
  await f.send('gmPrep',{focus:'s02'},false)
  await f.send('open')
  assert.equal(f.c.sessions[1].gmReady,false)
  f.answers.push({text:'두번째비밀_22'})
  await f.send('gmPrep',{focus:'s02'})
  assert.equal(JSON.parse(f.prompts.at(-1).at(-1).content).party[0].name,'서리PC')
  assert.doesNotMatch(JSON.stringify(f.prompts.at(-1)),/첫날비밀_11/)
  await f.discuss('s02',[m('session.s02.firstQuestion','누구를 따라갈까요?')])
  const input=JSON.parse(f.prompts.at(-1).at(-1).content)
  assert.deepEqual(input.messages.map(x=>x.preparing),['2회차','2회차'])
  await f.apply(['session.s02.firstQuestion'])
  await f.send('open')
  assert.equal(f.c.sessions[0].firstQuestion,'')
  assert.doesNotMatch(JSON.stringify([f.responses,f.prompts.slice(-2),await f.recall()]),/전체원고_GM009|첫날비밀_11|두번째비밀_22/)
})

test('J1 · GM 원고는 위임한 한 칸만 채우고 일반 화면·본편·공개 정리자·친구에게 전달하지 않는다',async()=>{
  const f=await storyTable()
  const secret='비밀원고_743'
  await f.edit('adventure',[['scenario.new.question','아직 답을 정하지 않을 부탁',true]])
  await f.send('settings',{guides:{gmPrep:'GM만_22'}})
  f.answers.push({text:secret})
  await f.send('gmPrep',{focus:'s01'})
  assert.match(f.prompts[0][0].content,/GM만_22/)
  assert.equal(f.c.sessions[0].gmReady,true)
  await f.send('gmPrep',{focus:'s01'},false)
  assert.equal(f.prompts.length,1)
  await f.send('open')
  await f.discuss('s01',[m(first,'어디로 갈래?')]);await f.apply([first])
  await f.send('mode',{mode:'detail'})
  assert.ok(!JSON.stringify([f.responses,f.prompts,await f.recall()]).includes(secret))
  const note=(await f.send('readGmNote',{focus:'s01'})).note
  assert.equal(note.text,secret)
  assert.equal((await f.send('readGmNote',{focus:'adventure'})).note.text,'')
  await f.send('saveGmNote',{focus:'s01',noteRev:0,text:'덮어쓰기'},false)
  await f.send('saveGmNote',{focus:'s01',noteRev:note.rev,text:'편집'+secret})
  assert.ok(!JSON.stringify(f.c).includes(secret))
  assert.equal((await f.send('readGmNote',{focus:'s01'})).note.text,'편집'+secret)
})

test('J1 · 회차 밖·잠금·비공개·진행 결과와 알 수 없는 경로는 제안하거나 직접 저장할 수 없다',async()=>{
  const f=await storyTable()
  await f.send('addSession')
  await f.edit('adventure',[['scenario.new.intro','바뀌지 않는 도입',true]])
  const before=f.c.sessions
  for(const t of ['session.s02.firstQuestion','session.s01.status','session.s01.events','scenario.gm-s01','scenario.p01','scenario.new.secret','session.s01.extra.path']){
    await f.discuss('s01',[m(t,'변경')],false)
    if(t!=='scenario.p01')await f.edit('s01',[[t,'변경']],false)
  }
  await f.send('open')
  const plain=await storyTable()
  await plain.discuss(undefined,[m(first,'준비방 밖 수정')],false)
  assert.deepEqual(f.c.sessions,before)
  assert.equal(f.c.scenario.parts[0].text,'바뀌지 않는 도입')
})

test('J1 · 시나리오를 닫고 반영해도 대화에 붙은 회차의 항목을 제안받는다',async()=>{
  const f=await storyTable()
  f.answers.push({text:'첫 질문은 마중 이야기로.'})
  await f.send('talk',{room:'group',speaker:'friend',text:'첫 질문을 정하자',focus:'s01'})
  f.answers.push({changes:[m(first,'누구를 마중 나왔어?')],summary:'첫 질문을 정했다.'})
  await f.send('reflect',{room:'group'})
  const input=JSON.parse(f.prompts.at(-1).at(-1).content)
  assert.equal(input.preparing,'1회차')
  assert.ok(input.editable.story[first])
  await f.apply([first])
  assert.equal(f.c.sessions[0].firstQuestion,'누구를 마중 나왔어?')
})

test('J1 · 재료와 회차 초안을 지우고 GM 원고는 보지 않고 다시 맡긴다',async()=>{
  const f=await storyTable()
  await f.edit('adventure',[['scenario.new.clue','젖은 승선표'],['scenario.new.person','이솔',true]])
  const [clue,person]=f.c.scenario.parts.map(p=>p.id)
  await f.edit('s01',[[materials,[clue,person]]])
  await f.send('deletePart',{part:person},false)
  await f.send('deletePart',{part:clue})
  assert.deepEqual(f.c.scenario.parts.map(p=>p.id),[person])
  assert.deepEqual(f.c.sessions[0].links,[person])
  await f.send('deleteSession',{focus:'s01'},false)
  await f.send('addSession');await f.send('addSession')
  await f.send('saveGmNote',{focus:'s02',noteRev:0,text:'둘째날비밀_55'})
  await f.send('deleteSession',{focus:'s02'})
  assert.deepEqual(f.c.sessions.map(s=>[s.id,s.number]),[['s01',1],['s03',2]])
  const stored=JSON.stringify(f.stored())
  assert.ok(!stored.includes('둘째날비밀_55'))
  await f.send('addSession')
  assert.equal(f.c.sessions.at(-1).id,'s04')
  f.answers.push({text:'첫원고_1'})
  await f.send('gmPrep',{focus:'s01'})
  await f.send('gmPrep',{focus:'s01'},false)
  f.answers.push({text:'새원고_2'})
  const result=await f.send('gmPrep',{focus:'s01',again:true})
  assert.doesNotMatch(JSON.stringify([result,f.prompts.at(-1)]),/첫원고_1/)
  assert.equal((await f.send('readGmNote',{focus:'s01'})).note.text,'새원고_2')
})
