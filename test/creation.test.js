import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../dist/backend.js'

const pc={
  name:'하늘',job:'기자',intro:'항구를 취재한다',motive:'동생을 찾는다',relation:'옛 동료',
  secret:'개인기록_971',observe:'4',talk:'3',act:'2'
}
const guides={
  common:'공통지침_11',talk:'대화지침_22',reflect:'반영지침_33',
  friend:'친구지침_44',review:'검수지침_55'
}
const reflection={changes:[{target:'sheet.intro',value:'사라진 등대의 빛을 좇는다',reason:'배경에 맞는 단서다'}],summary:'등대'}
const presetId='fixture-preset'
const selection={presetId,blockIds:['style']}

// 조회가 자동으로 일어나는지, 전송된 내용이 무엇인지 모의 호스트에서 관찰한다.
async function fixture(player='friend'){
  const storage=new Map(),reads=[],prompts=[],answers=[]
  const preset={id:presetId,name:'모의 설정',prompt_order:[
    {id:'style',name:'문체',content:'선택본문_101 {{char}}의 말투 {{user}}',enabled:true},
    {id:'history',name:'기록',content:'구조본문_102',marker:'chat_history'},
    {id:'empty',name:'빈 글',content:'  '},
    {id:'extra',name:'참고',content:'미선택본문_103',enabled:true}
  ]}
  const cards=[
    {id:'gm',name:'진행자',personality:'진행자성향_123'},
    {id:'friend',name:'친구',personality:'친구성향_456'}
  ]
  let receive,intercept,index=0,campaign
  const replies=new Map()
  start({
    userStorage:{
      exists:(path,user)=>storage.has(user+path),
      getJson:(path,o)=>structuredClone(storage.get(o.userId+path)),
      setJson:(path,v,o)=>storage.set(o.userId+path,structuredClone(v))
    },
    chats:{get:()=>({character_id:'gm',metadata:{}})},
    personas:{getActive:()=>({id:'me',name:'나'})},
    characters:{get:id=>cards.find(c=>id===c.id),list:()=>({data:cards,total:cards.length})},
    presets:{
      list:({userId})=>{reads.push(['list',userId]);return {data:[structuredClone(preset)],total:1}},
      get:(id,user)=>{reads.push(['get',user,id]);return id===presetId?structuredClone(preset):null}
    },
    generate:{quiet:({messages})=>{
      prompts.push(structuredClone(messages))
      return JSON.stringify(answers.shift())
    }},
    onFrontendMessage:cb=>{receive=cb},
    registerInterceptor:cb=>{intercept=cb},
    sendToFrontend:msg=>replies.set(msg.requestId,structuredClone(msg))
  })
  async function send(type,extra={}){
    const p={type,requestId:'r'+(++index),chatId:'room',id:campaign?.id,rev:campaign?.rev,...extra}
    await receive(p,'owner','session')
    const result=replies.get(p.requestId)
    replies.delete(p.requestId)
    assert.ok(result,'요청 응답 누락 '+type)
    assert.doesNotMatch(JSON.stringify(result),/본문_10[1-4]/,'프리셋 원문이 화면 응답에 포함됨')
    if(result.ok&&result.list?.length)campaign=result.list[0]
    return result
  }
  async function ok(type,extra={}){
    const r=await send(type,extra)
    assert.ok(r.ok,type+' '+r.error)
    return r
  }
  await ok('create',{title:'바닷가 마을',gm:'gm',player})
  async function talk(room,speaker,text){
    answers.push({text:'답장 '+text})
    return ok('talk',{room,speaker,text})
  }
  async function reflect(room='helper',sheet=pc){
    answers.push(reflection)
    return ok('reflect',{room,sheet})
  }
  return {get c(){return campaign},send,ok,talk,reflect,prompts,answers,preset,reads,
    memory:()=>intercept([],{userId:'owner',chatId:'room',generationType:'normal'})}
}

test('프리셋은 명시적으로 조회하고 목록·블록·모임 응답에는 본문을 싣지 않는다',async()=>{
  const f=await fixture()
  await f.ok('open')
  await f.ok('settings',{guides})
  await f.talk('helper','helper','안녕')
  assert.deepEqual(f.reads,[])
  assert.doesNotMatch(JSON.stringify(f.prompts),/본문_10/)
  const {presets}=await f.ok('presetList')
  assert.deepEqual(presets,[{id:presetId,name:'모의 설정'}])
  const {blocks}=await f.ok('presetBlocks',{presetId})
  assert.deepEqual(blocks.map(b=>b.id),['style','extra'])
  assert.deepEqual(f.reads,[['list','owner'],['get','owner',presetId]])
})

test('선택한 본문은 저장 시점 그대로 사용하고 지침 편집·재진입 후에도 원본을 재조회하지 않는다',async()=>{
  const f=await fixture()
  await f.ok('settings',{guides,selection})
  assert.deepEqual(f.reads,[['get','owner',presetId]])
  f.preset.prompt_order[0].content='수정본문_104'
  await f.ok('settings',{guides:{...guides,common:'새공통지침'}})
  await f.ok('open')
  await f.talk('helper','helper','첫 질문')
  const prompt=JSON.stringify(f.prompts[0])
  assert.match(prompt,/선택본문_101/)
  assert.match(prompt,/새공통지침/)
  assert.doesNotMatch(prompt,/본문_10[2-4]|공통지침_11/)
  assert.doesNotMatch(JSON.stringify(await f.memory()),/본문_10/)
  await f.ok('settings',{guides,selection:{presetId,blockIds:[]}})
  await f.talk('helper','helper','둘째 질문')
  assert.doesNotMatch(JSON.stringify(f.prompts[1]),/본문_10/)
  assert.equal(f.reads.length,1)
})

test('캐시 순서 · 고정 지침과 프리셋이 앞에, 캠페인과 이번 요청은 뒤에 들어간다',async()=>{
  const f=await fixture()
  await f.ok('settings',{guides,selection})
  await f.talk('gm','gm','첫째질문')
  await f.ok('editPlan',{plan:{premise:'바뀐줄거리_301'}})
  await f.talk('gm','gm','둘째질문')
  await f.talk('friend','friend','셋째질문')
  const [a,b,c]=f.prompts
  // 시스템 지침은 캠페인이 바뀌어도, 답하는 사람이 달라도 같다.
  assert.equal(a[0].content,b[0].content)
  assert.equal(a[0].content,c[0].content)
  assert.match(a[0].content,/선택본문_101 이번 답변자의 말투 나/)
  assert.doesNotMatch(a[0].content,/바닷가 마을|진행자성향|친구성향/)
  // 카드는 시스템 뒤, 모임 상태는 카드 뒤, 이번 요청은 맨 끝이다.
  assert.match(a[1].content,/진행자성향_123/)
  assert.deepEqual(a[1],b[1])
  assert.match(a[2].content,/바닷가 마을/)
  assert.doesNotMatch(a[2].content,/바뀐줄거리_301/)
  assert.match(b[2].content,/바뀐줄거리_301/)
  assert.match(a.at(-1).content,/첫째질문/)
  assert.match(b.at(-1).content,/둘째질문/)
  assert.doesNotMatch(JSON.stringify(b.slice(0,-1)),/둘째질문/)
})

test('대화·반영·검수·친구 생성마다 지정한 지침만 쓰고 GM 전용 정보는 검수에서만 보인다',async()=>{
  const f=await fixture()
  await f.ok('settings',{guides})
  f.answers.push({approve:true,comment:'비공개검수_975'})
  await f.ok('submit',{sheet:pc})
  await f.ok('review')
  await f.talk('gm','gm','질문')
  await f.reflect('gm')
  f.answers.push({...pc,name:'파도',secret:'',reason:'바다가 좋아'})
  await f.ok('friend')
  const modes=['review','talk','reflect','friend']
  assert.equal(f.prompts.length,modes.length)
  for(const [index,mode] of modes.entries()){
    const prompt=JSON.stringify(f.prompts[index])
    assert.ok(prompt.includes(guides.common))
    for(const key of modes)assert.equal(prompt.includes(guides[key]),mode===key,mode+' / '+key)
    if(mode==='review')assert.match(prompt,/개인기록_971/)
    else assert.doesNotMatch(prompt,/개인기록_971|비공개검수_975/)
  }
  assert.equal(f.c.friend.name,'파도')
  assert.deepEqual(f.reads,[])
})

test('블록이 사라지면 설정을 일부만 덮어쓰지 않고, 설정 저장은 검토 중인 반영 제안을 지우지 않는다',async()=>{
  const f=await fixture()
  await f.ok('settings',{guides,selection})
  await f.talk('helper','helper','소개 써 줘')
  await f.reflect()
  const before=f.c
  f.preset.prompt_order=f.preset.prompt_order.filter(b=>b.id!=='style')
  assert.equal((await f.send('settings',{guides:{...guides,common:'바뀌면안됨'},selection})).ok,false)
  await f.ok('open')
  assert.deepEqual(f.c.guides,before.guides)
  assert.deepEqual(f.c.preset,before.preset)
  await f.ok('settings',{guides:{...guides,reflect:'새반영지침'}})
  assert.ok(f.c.rooms.helper.proposal)
  await f.ok('applyReflection',{room:'helper',sheet:pc,fields:['sheet.intro']})
  assert.equal(f.c.draft.intro,reflection.changes[0].value)
  assert.equal(f.c.draft.secret,pc.secret)
})

test('잠금은 공개 칸에만 걸 수 있고 다른 창의 낡은 판본으로는 아무것도 바꾸지 않는다',async()=>{
  const f=await fixture('')
  const rev=f.c.rev
  for(const locks of [['secret'],['없는칸'],'intro'])assert.equal((await f.send('locks',{locks})).ok,false)
  await f.ok('locks',{locks:['intro']})
  assert.deepEqual(f.c.locks,['intro'])
  assert.equal((await f.send('settings',{guides:{common:'낡은창'},rev})).ok,false)
  await f.ok('open')
  assert.notEqual(f.c.guides?.common,'낡은창')
  assert.equal(f.prompts.length,0)
})
