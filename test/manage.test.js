import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../backend.js'

// 대화·제안·친구 PC·모임을 다시 받거나 지우는 조작을 가짜 호스트에서 확인한다.
async function table(){
  const answers=[],replies=new Map(),prompts=[]
  const cards=[{id:'gm',name:'진행자'},{id:'friend',name:'동료'}]
  let receive,storage,c,n=0
  start({
    userStorage:{exists:()=>!!storage,getJson:()=>structuredClone(storage),setJson:(_,v)=>{storage=structuredClone(v)}},
    chats:{get:()=>({character_id:'gm',metadata:{}})},
    personas:{getActive:()=>({id:'me',name:'나'})},
    characters:{get:id=>cards.find(x=>x.id===id),list:()=>cards},
    generate:{quiet:({messages})=>{prompts.push(messages);return JSON.stringify(answers.shift())}},
    onFrontendMessage:f=>{receive=f},registerInterceptor:()=>{},
    sendToFrontend:msg=>replies.set(msg.requestId,structuredClone(msg))
  })
  async function send(type,extra={}){
    const requestId='m-'+(++n)
    await receive({type,requestId,chatId:'room',id:c?.id,rev:c?.rev,...extra},'owner','tab')
    const r=replies.get(requestId)
    if(r.ok&&r.list)c=r.list.find(x=>x.id===(extra.id??c?.id))??r.list[0]
    return r
  }
  async function ok(type,extra={}){
    const r=await send(type,extra)
    assert.ok(r.ok,type+' '+r.error)
    return r
  }
  const talk=async(text,answer)=>{answers.push({text:answer});await ok('talk',{room:'gm',speaker:'gm',text})}
  await ok('create',{ruleId:'simple@1',title:'비 오는 날',gm:'gm',player:'friend'})
  return {send,ok,talk,answers,prompts,get c(){return c},room:()=>c.rooms.gm}
}
const texts=r=>r.messages.map(m=>m.text)

test('답변을 다시 받으면 이전 답변을 남기고 넘겨 볼 수 있다',async()=>{
  const f=await table()
  await f.talk('바다로 갈까?','좋아')
  for(const a of ['둘째 답','셋째 답']){f.answers.push({text:a});await f.ok('regenerate',{room:'gm'})}
  assert.match(JSON.stringify(f.prompts.at(-1)),/둘째 답/)
  assert.equal(f.room().messages.at(-1).text,'셋째 답')
  assert.deepEqual(f.room().messages.at(-1).alts,['둘째 답','좋아'])
  const seen=[]
  for(let i=0;i<3;i++){await f.ok('pickAnswer',{room:'gm',index:1});seen.push(f.room().messages.at(-1).text)}
  assert.deepEqual(seen,['둘째 답','좋아','셋째 답'])
  assert.equal(f.room().messages.length,2)
  // 실패한 다시 받기는 지금 답을 바꾸지 않는다.
  f.answers.push({},{})
  assert.equal((await f.send('regenerate',{room:'gm'})).ok,false)
  assert.equal(f.room().messages.at(-1).text,'셋째 답')
})

test('고쳐 보내기는 새 답을 받은 뒤에만 뒤 대화를 바꾸고, 실패하거나 어긋나면 아무것도 지우지 않는다',async()=>{
  const f=await table()
  await f.talk('첫 질문','첫 답')
  await f.talk('둘째 질문','둘째 답')
  const edit=x=>({room:'gm',speaker:'gm',text:'고친 첫 질문',replaceFrom:0,replaceText:'첫 질문',...x})
  f.answers.push({},{})
  assert.equal((await f.send('talk',edit())).ok,false)
  assert.deepEqual(texts(f.room()),['첫 질문','첫 답','둘째 질문','둘째 답'])
  for(const bad of [{replaceText:'다른 문장'},{replaceFrom:1,replaceText:'첫 답'},{replaceFrom:9}])
    assert.equal((await f.send('talk',edit(bad))).ok,false,JSON.stringify(bad))
  assert.equal(f.answers.length,0)
  f.answers.push({text:'고친 답'})
  await f.ok('talk',edit())
  // 모델에는 고친 지점 앞의 대화만 간다.
  assert.doesNotMatch(JSON.stringify(f.prompts.at(-1)),/둘째 질문|첫 답/)
  assert.deepEqual(texts(f.room()),['고친 첫 질문','고친 답'])
  f.answers.push({summary:'첫 대화',changes:[]})
  await f.ok('reflect',{room:'gm'})
  await f.ok('applyReflection',{room:'gm',fields:[]})
  assert.equal((await f.send('talk',edit({replaceText:'고친 첫 질문'}))).ok,false)
  assert.equal((await f.send('rewind',{room:'gm',index:0})).ok,false)
})

test('지우기는 반영한 대화도 지울 수 있고 커서를 맞추며, 제안 검토 중에는 대화를 바꾸지 않는다',async()=>{
  const f=await table()
  await f.talk('첫 질문','첫 답')
  f.answers.push({summary:'첫 대화',changes:[]})
  await f.ok('reflect',{room:'gm'})
  for(const [type,extra] of [['deleteMessage',{index:0}],['regenerate',{}],['talk',{speaker:'gm',text:'더'}]])
    assert.equal((await f.send(type,{room:'gm',...extra})).ok,false,type)
  await f.ok('applyReflection',{room:'gm',fields:[]})
  await f.talk('둘째 질문','둘째 답')
  await f.ok('deleteMessage',{room:'gm',index:0})
  assert.equal(f.room().cursor,1)
  assert.equal(f.room().summary,'첫 대화')
  assert.deepEqual(texts(f.room()),['첫 답','둘째 질문','둘째 답'])
  assert.equal((await f.send('deleteMessage',{room:'gm',index:9})).ok,false)
})

test('넘겨 둔 이전 답변은 저장만 하고 다음 대화·반영 요청에는 지금 보이는 답만 보낸다',async()=>{
  const f=await table()
  await f.talk('어디로 갈까?','바다표식')
  f.answers.push({text:'숲표식'})
  await f.ok('regenerate',{room:'gm'})
  // 다시 받기 요청 자체에는 직전 답을 알려 준다.
  assert.match(JSON.stringify(f.prompts.at(-1)),/바다표식/)
  await f.ok('pickAnswer',{room:'gm',index:1})
  await f.ok('pickAnswer',{room:'gm',index:1})
  assert.equal(f.room().messages[1].text,'숲표식')
  assert.deepEqual(f.room().messages[1].alts,['바다표식'])
  await f.ok('open')
  await f.talk('그럼 가자','좋아')
  f.answers.push({summary:'숲',changes:[]})
  await f.ok('reflect',{room:'gm'})
  for(const prompt of f.prompts.slice(-2)){
    const text=JSON.stringify(prompt)
    assert.match(text,/숲표식/)
    assert.doesNotMatch(text,/바다표식|alts/)
  }
})

test('캠페인이나 변형만 반영하면 시트·제출 상태·버전·이력을 그대로 두고, 시트를 고를 때만 화면 입력을 저장한다',async()=>{
  const f=await table()
  const pc={name:'하늘',job:'기자',intro:'소개',secret:'비밀1',observe:'3',talk:'3',act:'3'}
  await f.ok('submit',{sheet:pc})
  await f.talk('숲으로 가자','좋아')
  f.answers.push({summary:'숲',changes:[{target:'plan.premise',value:'숲 모험',reason:'합의'},{target:'sheet.motive',value:'숲을 지킨다',reason:'합의'}]})
  await f.ok('reflect',{room:'gm',sheet:pc})
  const local={...pc,intro:'화면에서만 고친 소개',secret:'화면에서만 고친 비밀'}
  await f.ok('applyReflection',{room:'gm',sheet:local,fields:['plan.premise']})
  assert.equal(f.c.plan.premise,'숲 모험')
  assert.deepEqual([f.c.status,f.c.version,f.c.history.length,f.c.draft.intro,f.c.draft.secret],['제출',1,0,'소개','비밀1'])
  await f.talk('동기도 넣자','그래')
  f.answers.push({summary:'동기',changes:[{target:'sheet.motive',value:'숲을 지킨다',reason:'합의'}]})
  await f.ok('reflect',{room:'gm',sheet:local})
  await f.ok('applyReflection',{room:'gm',sheet:local,fields:['sheet.motive']})
  assert.deepEqual([f.c.status,f.c.version,f.c.draft.motive,f.c.draft.intro,f.c.draft.secret],
    ['작성 중',2,'숲을 지킨다','화면에서만 고친 소개','화면에서만 고친 비밀'])
})

test('반영 제안을 다시 받으면 성공한 뒤에만 바꾼다',async()=>{
  const f=await table()
  await f.talk('기자로 할래','좋아')
  const first={summary:'기자',changes:[{target:'sheet.job',value:'기자',reason:'요청'}]}
  f.answers.push(first)
  await f.ok('reflect',{room:'gm'})
  assert.equal((await f.send('reflect',{room:'gm'})).ok,false)
  f.answers.push({},{})
  assert.equal((await f.send('reflect',{room:'gm',again:true})).ok,false)
  assert.equal(f.room().proposal.changes[0].value,'기자')
  f.answers.push({summary:'탐정',changes:[{target:'sheet.job',value:'탐정',reason:'다시'}]})
  await f.ok('reflect',{room:'gm',again:true})
  assert.equal(f.room().proposal.changes[0].value,'탐정')
})

test('친구 PC를 다시 받거나 지우고, 모임은 이름이 맞을 때만 삭제한다',async()=>{
  const f=await table()
  const pc={name:'별',job:'탐정',intro:'비 오는 날의 탐정',observe:'3',talk:'3',act:'3',reason:'해보고 싶어'}
  assert.equal((await f.send('friend',{again:true})).ok,false)
  f.answers.push(pc)
  await f.ok('friend')
  assert.equal((await f.send('friend')).ok,false)
  f.answers.push({},{})
  assert.equal((await f.send('friend',{again:true})).ok,false)
  assert.equal(f.c.friend.name,'별')
  f.answers.push({...pc,name:'달',reason:'이번엔 다르게'})
  await f.ok('friend',{again:true})
  assert.equal(f.c.friend.name,'달')
  await f.ok('removeFriend')
  assert.ok(!f.c.friend)
  assert.ok(f.c.log.some(e=>/PC 삭제 · 달/.test(e.text)))
  const keep=f.c
  await f.ok('create',{id:undefined,rev:undefined,ruleId:'simple@1',title:'두 번째',gm:'gm',player:''})
  assert.equal((await f.send('deleteTable',{id:keep.id,rev:keep.rev,title:'다른 이름'})).ok,false)
  const {list}=await f.ok('deleteTable',{id:keep.id,rev:keep.rev,title:keep.title})
  assert.deepEqual(list.map(x=>x.title),['두 번째'])
  assert.deepEqual((await f.ok('open')).list.map(x=>x.title),['두 번째'])
})

test('반영을 마친 답변은 넘길 수 없고, 다음 요청에는 반영한 답과 요약이 함께 간다',async()=>{
  for(const changes of [[],[{target:'plan.premise',value:'숲 모험',reason:'합의'}]]){
    const f=await table()
    await f.talk('어디로?','바다답')
    f.answers.push({text:'숲답'})
    await f.ok('regenerate',{room:'gm'})
    f.answers.push({summary:'숲으로 정함',changes})
    await f.ok('reflect',{room:'gm'})
    await f.ok('applyReflection',{room:'gm',fields:changes.map(x=>x.target)})
    assert.match((await f.send('pickAnswer',{room:'gm',index:1})).error,/이미 반영한 답변/)
    assert.equal(f.room().messages[1].text,'숲답')
    await f.talk('출발하자','좋아')
    const sent=JSON.stringify(f.prompts.at(-1))
    assert.match(sent,/숲답/)
    assert.match(sent,/숲으로 정함/)
    assert.doesNotMatch(sent,/바다답/)
    // 반영하지 않은 새 답변은 여전히 넘길 수 있다.
    f.answers.push({text:'다른답'})
    await f.ok('regenerate',{room:'gm'})
    await f.ok('pickAnswer',{room:'gm',index:3})
    assert.equal(f.room().messages[3].text,'좋아')
  }
})
