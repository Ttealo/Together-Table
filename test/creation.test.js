import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../dist/backend.js'

const pc={
  name:'하늘',job:'기자',intro:'항구를 취재한다',motive:'동생을 찾는다',relation:'옛 동료',
  secret:'개인기록_971',observe:'4',talk:'3',act:'2'
}
const guides={
  common:'공통지침_11',assist:'작성지침_22',partner:'상담지침_33',
  friend:'친구지침_44',review:'검수지침_55'
}
const proposal={value:'사라진 등대의 빛을 좇는다',reason:'배경에 맞는 단서다'}
const suggest={mode:'assist',field:'intro',sheet:pc,instruction:'등대를 써 줘'}
const presetId='fixture-preset'
const selection={presetId,blockIds:['style']}

// 조회가 자동으로 일어나는지, 전송된 내용이 무엇인지 모의 호스트에서 관찰한다.
async function fixture(player='friend'){
  const storage=new Map(),reads=[],prompts=[],answers=[]
  const preset={id:presetId,name:'모의 설정',prompt_order:[
    {id:'style',name:'문체',content:'선택본문_101',enabled:true},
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
  return {get c(){return campaign},send,ok,prompts,answers,preset,reads,
    memory:()=>intercept([],{userId:'owner',chatId:'room',generationType:'normal'})}
}

test('프리셋은 명시적으로 조회하고 목록·블록·모임 응답에는 본문을 싣지 않는다',async()=>{
  const f=await fixture()
  await f.ok('open')
  await f.ok('settings',{guides})
  f.answers.push(proposal)
  await f.ok('suggest',suggest)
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
  f.answers.push(proposal,proposal)
  await f.ok('suggest',suggest)
  const prompt=JSON.stringify(f.prompts[0])
  assert.match(prompt,/선택본문_101/)
  assert.match(prompt,/새공통지침/)
  assert.doesNotMatch(prompt,/본문_10[2-4]|공통지침_11/)
  assert.doesNotMatch(JSON.stringify(await f.memory()),/본문_10/)
  await f.ok('discard')
  await f.ok('settings',{guides,selection:{presetId,blockIds:[]}})
  await f.ok('suggest',suggest)
  assert.doesNotMatch(JSON.stringify(f.prompts[1]),/본문_10/)
  assert.equal(f.reads.length,1)
})

test('같은 역할의 연속 생성은 앞부분이 같고 마지막에는 방금 편집한 값과 지시만 들어간다',async()=>{
  const f=await fixture()
  await f.ok('settings',{guides,selection})
  for(const n of ['첫째','둘째']){
    f.answers.push({...proposal,comment:'이건 어때?'})
    await f.ok('suggest',{...suggest,mode:'partner',sheet:{...pc,motive:n+'동기'},instruction:n+'요청'})
    await f.ok('discard')
  }
  const [a,b]=f.prompts
  assert.equal(f.prompts.length,2)
  assert.ok(a.length>1)
  assert.deepEqual(a.slice(0,-1),b.slice(0,-1))
  const prefix=JSON.stringify(a.slice(0,-1))
  assert.match(prefix,/공통지침_11/)
  assert.match(prefix,/상담지침_33/)
  assert.match(prefix,/선택본문_101/)
  assert.match(prefix,/친구성향_456/)
  assert.doesNotMatch(prefix,/첫째|둘째/)
  assert.match(a.at(-1).content,/첫째동기/)
  assert.match(b.at(-1).content,/둘째동기/)
  assert.match(b.at(-1).content,/둘째요청/)
  assert.doesNotMatch(JSON.stringify(b),/첫째|개인기록_971/)
})

test('작성·상담·검수·친구 생성마다 지정한 지침만 쓰고 GM 전용 정보는 검수에서만 보인다',async()=>{
  const f=await fixture()
  await f.ok('settings',{guides})
  f.answers.push({approve:true,comment:'비공개검수_975'},proposal,{...proposal,comment:'멋진데?'},
    {...pc,name:'파도',secret:'',reason:'바다가 좋아'})
  await f.ok('submit',{sheet:pc})
  await f.ok('review')
  await f.ok('suggest',suggest)
  await f.ok('discard')
  await f.ok('suggest',{...suggest,mode:'partner',field:'relation'})
  assert.equal(f.c.suggestion.comment,'멋진데?')
  await f.ok('discard')
  await f.ok('friend')
  const modes=['review','assist','partner','friend']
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

test('잠금과 잘못된 대상, 참가자 없는 상담, 이전 판본은 모델을 부르기 전에 거절한다',async()=>{
  const f=await fixture('')
  const rev=f.c.rev
  await f.ok('locks',{locks:['intro']})
  for(const extra of [{},{field:'secret'},{field:'observe'},{field:'motive',mode:'partner'},{field:'motive',rev}]){
    const result=await f.send('suggest',{...suggest,...extra})
    assert.equal(result.ok,false,JSON.stringify(extra))
  }
  assert.equal(f.prompts.length,0)
  await f.ok('locks',{locks:[]})
  f.answers.push(proposal)
  await f.ok('suggest',suggest)
  assert.equal(f.c.suggestion.value,proposal.value)
})

test('제안을 저장하고 재진입해도 초안은 유지된다. 버리면 제안만 지워진다',async()=>{
  const f=await fixture()
  await f.ok('save',{sheet:pc})
  f.answers.push(proposal)
  const p={...suggest,requestId:'same',rev:f.c.rev}
  await f.ok('suggest',p)
  await f.ok('suggest',p)
  await f.ok('open')
  assert.equal(f.prompts.length,1)
  assert.equal(f.c.suggestion.field,'intro')
  assert.equal(f.c.suggestion.value,proposal.value)
  assert.deepEqual(f.c.draft,pc)
  await f.ok('discard')
  assert.ok(!f.c.suggestion)
  assert.deepEqual(f.c.draft,pc)
  assert.equal((await f.send('accept',{sheet:pc})).ok,false)
})

test('공개 내용 변경과 오래된 채택을 거절하고, 유효한 제안만 최신 비밀과 함께 초안에 반영한다',async()=>{
  const f=await fixture()
  f.answers.push({approve:true,comment:'승인'},proposal)
  await f.ok('submit',{sheet:pc})
  await f.ok('review')
  const {rev,version}=f.c
  await f.ok('suggest',{...suggest,field:'motive'})
  assert.equal((await f.send('accept',{sheet:pc,rev})).ok,false)
  assert.equal((await f.send('accept',{sheet:{...pc,intro:'수정함'}})).ok,false)
  await f.ok('open')
  assert.equal(f.c.status,'승인')
  assert.equal(f.c.suggestion.value,proposal.value)
  const sheet={...pc,secret:'새로운 비밀'}
  await f.ok('accept',{sheet})
  assert.ok(!f.c.suggestion)
  assert.deepEqual(f.c.draft,{...sheet,motive:proposal.value})
  assert.deepEqual(f.c.approved,pc)
  assert.deepEqual(f.c.history.at(-1).sheet,pc)
  assert.equal(f.c.version,version+1)
  assert.equal(f.c.status,'작성 중')
  assert.equal(f.prompts.length,2)
})

test('블록이 사라지면 설정을 일부만 덮어쓰지 않고, 정상적인 지침 변경 후에는 기존 제안을 무효화한다',async()=>{
  const f=await fixture()
  await f.ok('settings',{guides,selection})
  f.answers.push(proposal)
  await f.ok('suggest',suggest)
  const before=f.c
  f.preset.prompt_order.shift()
  assert.equal((await f.send('settings',{guides:{common:'변경'},selection})).ok,false)
  await f.ok('open')
  assert.deepEqual(f.c,before)
  await f.ok('settings',{guides:{common:'변경'}})
  assert.equal((await f.send('accept',{sheet:pc})).ok,false)
  await f.ok('open')
  assert.deepEqual(f.c.draft,before.draft)
})

test('다른 창의 낡은 지침은 최신 지침을 덮지 않고 같은 설정 저장은 제안을 유지한다',async()=>{
  const f=await fixture()
  await f.ok('settings',{baseSettings:0,guides})
  f.answers.push(proposal)
  await f.ok('suggest',suggest)
  await f.ok('settings',{baseSettings:1,guides})
  assert.equal(f.c.settingsVersion,1)
  assert.ok(!f.c.suggestion.outdated)
  assert.equal((await f.send('settings',{baseSettings:0,guides:{common:'과거'}})).ok,false)
  await f.ok('open')
  assert.equal(f.c.guides.common,guides.common)
})

test('AI가 다른 칸을 바꾸려 하거나 상담 대사를 누락하면 초안과 판본을 보존한다',async()=>{
  const f=await fixture()
  await f.ok('save',{sheet:pc})
  const before=f.c
  f.answers.push({...proposal,comment:'잠깐',job:'작가'},proposal)
  assert.equal((await f.send('suggest',{...suggest,mode:'partner'})).ok,false)
  await f.ok('open')
  assert.deepEqual(f.c,before)
  assert.equal(f.prompts.length,2)
})
