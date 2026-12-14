import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../backend.js'
import {buildSheet,sheetKit} from '../rules.js'
import {previewReflection} from '../rooms.js'

const ruleId='dw.kr@1'
const kit=sheetKit(buildSheet(ruleId))
// 기획서 작업 1의 재현 예: 엘프 마법사, 주문서 세 개 중 혼령 소환만 준비했다.
function mage(){
  const s=kit.read({name:'미르',job:'마법사',race:'엘프',alignment:'중립',intro:'겨울 기록',secret:'비밀_311',
    str:8,dex:12,con:9,int:16,wis:15,cha:13})
  s.picks=kit.start.recommend(s)
  s.picks.spellBook=['spirit','mind','charm']
  s.picks.spellPrepared=['spirit']
  return kit.read(s)
}

async function table(){
  const prompts=[],answers=[],replies=new Map()
  const cards=[{id:'gm',name:'진행자'},{id:'friend',name:'동료'}]
  let receive,storage,c,n=0
  start({
    userStorage:{exists:()=>!!storage,getJson:()=>structuredClone(storage),setJson:(_,v)=>{storage=structuredClone(v)}},
    chats:{get:()=>({character_id:'gm',metadata:{}})},
    personas:{getActive:()=>({id:'me',name:'나'})},
    characters:{get:id=>cards.find(x=>x.id===id),list:()=>cards},
    generate:{quiet:({messages})=>{prompts.push(structuredClone(messages));return JSON.stringify(answers.shift())}},
    onFrontendMessage:f=>{receive=f},registerInterceptor:()=>{},
    sendToFrontend:msg=>replies.set(msg.requestId,structuredClone(msg))
  })
  async function send(type,extra={}){
    const requestId='rf-'+(++n)
    await receive({type,requestId,chatId:'room',id:c?.id,rev:c?.rev,...extra},'owner','tab')
    const r=replies.get(requestId)
    if(r.ok&&r.list)c=r.list[0]
    return r
  }
  async function ok(type,extra={}){
    const r=await send(type,extra)
    assert.ok(r.ok,type+' '+r.error)
    return c
  }
  await ok('create',{ruleId,title:'겨울 배',gm:'gm',player:'friend'})
  return {send,ok,answers,prompts,get c(){return c},store:()=>storage,
    latest:()=>JSON.parse(prompts.at(-1).at(-1).content)}
}
const say=async(f,text)=>{f.answers.push({text:'좋아'});await f.ok('talk',{room:'gm',speaker:'gm',text})}

test('대화로 준비 주문만 바꾸면 주문서·장비·비밀은 그대로 두고 준비 목록만 바뀐다',async()=>{
  const f=await table(),sheet=mage()
  await f.ok('save',{sheet})
  await say(f,'혼령 소환은 내일로 미루고 오늘은 마음의 대화와 매혹만 준비할게. 주문서는 그대로 둬.')
  f.answers.push({summary:'준비 주문 변경',changes:[{target:'pick.spellPrepared',value:['mind','charm'],reason:'오늘 쓸 두 주문을 직접 골랐다.'}]})
  await f.ok('reflect',{room:'gm',sheet})
  const sent=f.latest()
  assert.deepEqual(Object.keys(sent.editable.picks.spellPrepared.options).sort(),['charm','mind','spirit'])
  assert.doesNotMatch(JSON.stringify(f.prompts.at(-1)),/비밀_311/)
  // 반영 전에는 저장본이 그대로다.
  assert.deepEqual(f.c.draft.picks,sheet.picks)
  const view=previewReflection(f.c,kit,sheet,f.c.rooms.gm.proposal,['pick.spellPrepared'])
  assert.equal(view.error,'')
  assert.deepEqual(view.changes.map(x=>[x.label,x.before,x.after]),[['준비한 주문','혼령 소환','마음의 대화, 매혹']])
  await f.ok('applyReflection',{room:'gm',sheet,fields:['pick.spellPrepared']})
  assert.deepEqual(f.c.draft.picks,{...sheet.picks,spellPrepared:['mind','charm']})
  assert.equal(f.c.draft.secret,sheet.secret)
  assert.equal(f.c.rooms.gm.lastApplied[0].label,'준비한 주문')
})

test('주문서에 없는 주문 준비, 다른 직업의 선택은 모델 출력에서 거절하고 함께 바뀌어야 할 항목만 빼면 저장을 막는다',async()=>{
  const f=await table(),sheet=mage()
  await f.ok('save',{sheet})
  await say(f,'경보를 준비할래')
  for(const bad of [
    {target:'pick.spellPrepared',value:['alarm'],reason:'주문서에 없음'},
    {target:'pick.animalTraining',value:['x'],reason:'다른 직업'},
    {target:'pick.spellPrepared',value:['spirit'],reason:'현재 값과 같음'}
  ]){
    const answer={summary:'시험',changes:[bad]}
    f.answers.push(answer,answer)
    assert.equal((await f.send('reflect',{room:'gm',sheet})).ok,false)
  }
  f.answers.push({summary:'주문서와 준비 변경',changes:[
    {target:'pick.spellBook',value:['spirit','mind','alarm'],reason:'매혹 대신 경보를 배웠다'},
    {target:'pick.spellPrepared',value:['alarm'],reason:'경보를 준비한다'}]})
  await f.ok('reflect',{room:'gm',sheet})
  const only=previewReflection(f.c,kit,sheet,f.c.rooms.gm.proposal,['pick.spellPrepared'])
  assert.match(only.error,/함께 바뀌어야 하는 항목도 체크해 주세요/)
  assert.equal((await f.send('applyReflection',{room:'gm',sheet,fields:['pick.spellPrepared']})).ok,false)
  assert.deepEqual((await f.ok('open')).draft.picks,sheet.picks)
  await f.ok('applyReflection',{room:'gm',sheet,fields:['pick.spellBook','pick.spellPrepared']})
  assert.deepEqual(f.c.draft.picks.spellBook,['spirit','mind','alarm'])
  assert.deepEqual(f.c.draft.picks.spellPrepared,['alarm'])
})

test('직업 변경은 이전 직업의 선택을 비운다고 미리 알리고 같은 반영에 이전 직업의 선택을 섞지 못한다',async()=>{
  const f=await table(),sheet=mage()
  await f.ok('save',{sheet})
  await say(f,'도적으로 바꿀래')
  f.answers.push({summary:'직업 변경',changes:[{target:'sheet.job',value:'도적',reason:'요청'},{target:'sheet.race',value:'인간',reason:'도적 종족'}]})
  await f.ok('reflect',{room:'gm',sheet})
  const view=previewReflection(f.c,kit,sheet,f.c.rooms.gm.proposal,['sheet.job','sheet.race'])
  assert.equal(view.error,'')
  assert.ok(view.effects.some(e=>/이전 직업의 선택과 장비를 비워요/.test(e)))
  assert.ok(view.stats.some(e=>/최대 HP · 13 → 15/.test(e)))
  const bad={summary:'섞임',changes:[{target:'sheet.job',value:'전사',reason:'요청'},{target:'pick.spellPrepared',value:['mind'],reason:'섞임'}]}
  await f.ok('discardReflection',{room:'gm'})
  f.answers.push(bad,bad)
  assert.equal((await f.send('reflect',{room:'gm',sheet})).ok,false)
})

test('기록 한도 · 반영을 마친 오래된 대화와 기록만 덜어 내고 미반영 대화는 남긴다',async()=>{
  const f=await table()
  await say(f,'시작')
  const db=f.store()
  const c=db.list[0]
  c.rooms.gm.messages=Array.from({length:200},(_,i)=>({role:i%2?'gm':'me',text:'말'+i}))
  c.rooms.gm.cursor=150
  c.log=Array.from({length:300},(_,i)=>({text:'기록'+i,at:i,version:1}))
  c.history=Array.from({length:12},(_,i)=>({version:i,sheet:{},status:'제출'}))
  await f.ok('open')
  await say(f,'다음')
  const room=f.c.rooms.gm
  assert.equal(room.messages.length,200)
  assert.equal(room.cursor,148)
  assert.equal(room.trimmed,2)
  assert.equal(room.messages[0].text,'말2')
  assert.equal(room.messages.at(-1).text,'좋아')
  assert.equal(f.c.log.length,300)
  assert.equal(f.c.history.length,10)
  // 미반영 대화가 많으면 덜어 내지 않는다.
  f.store().list[0].rooms.gm.cursor=0
  await f.ok('open')
  await say(f,'또')
  assert.equal(f.c.rooms.gm.messages.length,202)
})
