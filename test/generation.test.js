import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../backend.js'

const guides={common:'공통_91',talk:'대화공통_92',reflect:'반영정리_97',review:'검수_98'}
const responses={
  default:{connectionId:'base',model:'default-model',temperature:0.8,maxTokens:1800},
  tasks:{talk:{connectionId:'second',model:'talk-model',maxTokens:700,temperature:0},reflect:{model:'reflect-model',maxTokens:2300,temperature:0.2}}
}
const gm={room:'gm',speaker:'gm',text:'어떤 모험을 할까?'}
const change=(target,value)=>({target,value,reason:'함께 정한 설정'})

// 요청별 진행 알림과 최종 결과를 각각 기록한다. 실제 연결이나 모델은 사용하지 않는다.
async function fixture(){
  let receive,db,c,index=0
  const calls=[],answers=[],events=[]
  const cards=[{id:'gm',name:'진행자',personality:'진행성향_81'},
    {id:'friend',name:'친구',personality:'친구성향_82'}]
  start({
    userStorage:{exists:()=>!!db,getJson:()=>structuredClone(db),setJson:(_,value)=>{db=structuredClone(value)}},
    chats:{get:()=>({character_id:'gm',metadata:{}})},
    personas:{getActive:()=>({id:'me',name:'나'})},
    characters:{get:id=>cards.find(card=>card.id===id),list:()=>cards},
    connections:{get:id=>({id,name:'테스트 연결',provider:'test',model:'프로필모델',
      api_url:'주소표식_999',metadata:{private:'개인표식_999'}})},
    generate:{quiet:input=>{
      const {messages,parameters,connection_id}=input
      calls.push(structuredClone({messages,parameters,connection_id}))
      const answer=answers.shift()
      if(typeof answer==='function')return answer(input)
      return JSON.stringify(answer)
    }},
    onFrontendMessage:fn=>{receive=fn},registerInterceptor:()=>{},
    sendToFrontend:(msg,user,scope)=>events.push(structuredClone({msg,user,scope}))
  })
  const raw=(type,extra={},session='tab')=>receive({type,requestId:'g'+(++index),
    id:c?.id,rev:c?.rev,chatId:'room',...extra},'owner',session)
  async function send(type,extra={}){
    const first=events.length
    const requestId=extra.requestId||'g'+(index+1)
    await raw(type,extra)
    const relevant=events.slice(first).filter(e=>e.msg.requestId===requestId)
    const terminal=relevant.filter(e=>typeof e.msg.ok==='boolean'&&!e.msg.progress)
    assert.equal(terminal.length,1,type+' 최종 응답 수')
    const {msg}=terminal[0]
    if(msg.ok&&msg.list)c=msg.list[0]
    return msg
  }
  async function ok(type,extra={}){
    const msg=await send(type,extra)
    assert.ok(msg.ok,type+' '+msg.error)
    return msg
  }
  await ok('create',{title:'작은 마을',gm:'gm',player:'friend',ruleId:'dw.kr@1'})
  return {ok,send,raw,events,answers,calls,get c(){return c}}
}

test('모임·작업별 모델과 지침이 실제 대화와 대화 반영 요청에 반영된다',async()=>{
  const f=await fixture()
  await f.ok('settings',{responses,guides})
  await f.ok('save',{sheet:{name:'서리',secret:'비밀표식_999'}})
  for(const [room,speaker] of [['gm','gm'],['group','friend'],['helper','helper']]){
    f.answers.push({text:'강가 마을은 어때?'})
    await f.ok('talk',{room,speaker,text:'모험을 정하자'})
  }
  f.answers.push({summary:'마을을 정했다',changes:[change('plan.premise','떠난 사람을 찾아간다')]})
  await f.ok('reflect',{room:'group'})
  const expected=[
    ['second','talk-model',700,0,'talk','진행성향_81'],
    ['second','talk-model',700,0,'talk','친구성향_82'],
    ['second','talk-model',700,0,'talk',''],
    ['base','reflect-model',2300,0.2,'reflect','']
  ]
  assert.equal(f.calls.length,expected.length)
  for(const [i,[id,model,limit,t,role,trait]] of expected.entries()){
    const {connection_id,parameters,messages}=f.calls[i]
    assert.deepEqual([connection_id,parameters.model,parameters.max_tokens,parameters.temperature],[id,model,limit,t])
    const prompt=JSON.stringify(messages)
    for(const [key,guide] of Object.entries(guides)){
      assert.equal(prompt.includes(guide),key==='common'||key===role,role+' / '+key)
    }
    for(const text of ['진행성향_81','친구성향_82'])assert.equal(prompt.includes(text),text===trait)
    assert.doesNotMatch(prompt,/비밀표식_999|주소표식_999|개인표식_999/)
  }
  // 같은 작업의 요청은 화자가 달라도 시스템 지침이 같다.
  assert.equal(f.calls[0].messages[0].content,f.calls[2].messages[0].content)
  assert.doesNotMatch(JSON.stringify(f.events),/주소표식_999|개인표식_999/)
})

test('잘못된 첫 출력 뒤 재시도 진행을 해당 세션에 알리고 한 번만 저장한다',async()=>{
  const f=await fixture()
  const args={...gm,progress:true,requestId:'repair'}
  f.answers.push({unwanted:true},{text:'응답 완료'})
  await f.ok('talk',args)
  const events=f.events.filter(e=>e.msg.requestId===args.requestId)
  const progress=events.slice(0,-1)
  assert.ok(progress.length>=2)
  assert.equal(events.at(-1).msg.ok,true)
  for(const e of progress){
    assert.equal(e.user,'owner')
    assert.equal(e.scope?.frontendSessionId,'tab')
    assert.ok(e.msg.progress.stage)
  }
  const attempts=progress.map(e=>e.msg.progress.attempt)
  assert.ok(attempts.includes(1)&&attempts.indexOf(2)>attempts.indexOf(1))
  await f.ok('talk',args)
  assert.equal(f.calls.length,2)
  assert.deepEqual(f.c.rooms.gm.messages.map(x=>x.text),[gm.text,'응답 완료'])
})

test('닫는 괄호 전에 끊긴 응답은 출력 한도에서 끊겼다고 알리고 줄여 달라고 다시 요청한다',async()=>{
  const f=await fixture()
  const cut=()=>'{"text":"긴 답이 여기서 끊'
  f.answers.push(cut,()=>'```json\n{"text":"끊')
  const failed=await f.send('talk',{...gm,requestId:'cut'})
  assert.match(f.calls[1].messages.at(-1).content,/끊김 · 출력 한도 \d+ 토큰\)\. 긴 글을 줄여서 JSON을 끝까지 닫아 줘/)
  assert.match(failed.error,/응답이 중간에 끊김 · 출력 한도 \d+ 토큰/)
  f.answers.push(()=>'{"text":"닫혔지만 틀림",}',()=>'')
  const broken=await f.send('talk',{...gm,requestId:'bad'})
  assert.match(f.calls[3].messages.at(-1).content,/잘못됐다\(JSON 형식 오류\)/)
  assert.match(broken.error,/\(빈 응답\)/)
  // 온전한 JSON 앞뒤에 붙은 글은 걷어내고 받는다. 괄호 안의 { } 문자열은 세지 않는다.
  f.answers.push(()=>'설명입니다.\n{"text":"앞뒤 글 {괄호} 허용 \\" 따옴표"}\n이상입니다.')
  await f.ok('talk',{...gm,requestId:'extra'})
  assert.equal(f.c.rooms.gm.messages.at(-1).text,'앞뒤 글 {괄호} 허용 " 따옴표')
  f.answers.push(()=>'그냥 글만 썼어요.',()=>'{"text":"끝이 없음')
  const plain=await f.send('talk',{...gm,requestId:'plain'})
  assert.match(f.calls.at(-1).messages.at(-1).content,/잘못됐다\(JSON이 없는 응답\)/)
  assert.match(plain.error,/끊김/)
})

test('다시 받기는 실패한 답변을 보존하고 성공하면 같은 화자의 마지막 답만 교체한다',async()=>{
  const f=await fixture()
  f.answers.push({text:'첫 답변'},{text:'기존 답변'})
  await f.ok('talk',{room:'group',speaker:'friend',text:'처음 질문'})
  await f.ok('talk',{...gm,room:'group'})
  const original=f.c
  const p={room:'group',progress:true}
  f.answers.push(()=>{throw Error('429 / private-API-KEY 공급자비밀_983')})
  const failed=await f.send('regenerate',p)
  assert.equal(failed.ok,false)
  assert.match(failed.error,/요청 한도/)
  assert.doesNotMatch(JSON.stringify(f.events),/공급자비밀_983|private-API-KEY/)
  await f.ok('open')
  assert.deepEqual(f.c,original)
  f.answers.push({text:'새 답변'})
  await f.ok('regenerate',p)
  const messages=f.c.rooms.group.messages
  assert.deepEqual(messages.slice(0,-1),original.rooms.group.messages.slice(0,-1))
  assert.equal(messages.at(-1).text,'새 답변')
  assert.equal(messages.at(-1).role,'gm')
  assert.match(JSON.stringify(f.calls.at(-1).messages),/진행성향_81/)
  f.answers.push({changes:[],summary:'정리된 대화'})
  await f.ok('reflect',{room:'group'})
  await f.ok('applyReflection',{room:'group',fields:[]})
  const n=f.calls.length
  assert.equal((await f.send('regenerate',p)).ok,false)
  assert.equal(f.calls.length,n)
})

test('같은 세션에서 생성 중단 시 신호를 보내고 대화 원문과 판본을 유지한다',{timeout:5000},async()=>{
  const f=await fixture()
  const original=f.c
  const ready=Promise.withResolvers()
  f.answers.push(({signal})=>{
    ready.resolve(signal)
    return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('중단','AbortError')),{once:true}))
  })
  const pending=f.send('talk',{...gm,progress:true,requestId:'waiting'})
  const signal=await ready.promise
  assert.ok(signal)
  await f.raw('stopGeneration',{target:'waiting'},'other-tab')
  assert.equal(signal.aborted,false)
  await f.raw('stopGeneration',{target:'waiting'})
  assert.equal(signal.aborted,true)
  assert.equal((await pending).ok,false)
  await f.ok('open')
  assert.deepEqual(f.c,original)
  f.answers.push({text:'다음 답변'})
  await f.ok('talk',gm)
  assert.equal(f.c.rooms.gm.messages.length,2)
})

test('한 번의 대화 반영으로 캠페인·변형·시트를 함께 바꾸고, 바뀐 칸만 오래된 제안으로 막는다',async()=>{
  const f=await fixture()
  f.answers.push({text:'바닷가로 하자'})
  await f.ok('talk',gm)
  const p={room:'gm'}
  f.answers.push({summary:'해변 모험',changes:[change('plan.premise','섬 여행'),change('option.dw.extra-hp@1',true),
    change('sheet.intro','섬의 조사자'),change('plan.tone','잔잔한 바다')]})
  await f.ok('reflect',p)
  const sent=JSON.parse(f.calls.at(-1).messages.at(-1).content)
  assert.ok(sent.editable.sheet.intro&&sent.editable.plan.premise&&sent.editable.options['dw.extra-hp@1'])
  // 응답 설정을 바꿔도 검토 중인 제안은 남는다.
  await f.ok('settings',{responses:{default:{temperature:0.1},tasks:{}},guides:{common:'새 공통'}})
  assert.ok(f.c.rooms.gm.proposal)
  // 제안에 없는 캠페인 칸을 직접 고쳐도 제안은 유효하다.
  await f.ok('editPlan',{plan:{opening:'항구에서 시작'}})
  await f.ok('applyReflection',{...p,fields:['plan.premise','option.dw.extra-hp@1','sheet.intro']})
  assert.equal(f.c.rooms.gm.cursor,2)
  assert.equal(f.c.plan.premise,'섬 여행')
  assert.equal(f.c.plan.opening,'항구에서 시작')
  assert.equal(f.c.plan.tone,'')
  assert.deepEqual(f.c.build.options,['dw.extra-hp@1'])
  assert.equal(f.c.draft.intro,'섬의 조사자')
  assert.ok(f.c.log.some(e=>e.kind==='contribution'&&/캠페인 줄거리/.test(e.text)))
  // 제안 이후 같은 칸을 직접 고쳤다면 그 칸은 막는다.
  f.answers.push({text:'분위기도 정하자'})
  await f.ok('talk',gm)
  f.answers.push({summary:'분위기',changes:[change('plan.tone','폭풍 전야')]})
  await f.ok('reflect',p)
  await f.ok('editPlan',{plan:{tone:'맑음'}})
  const stale=await f.send('applyReflection',{...p,fields:['plan.tone']})
  assert.match(stale.error,/분위기 · 제안 이후 바뀌었어요/)
  await f.ok('open')
  assert.equal(f.c.plan.tone,'맑음')
})
