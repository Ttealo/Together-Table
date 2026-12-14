import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../backend.js'
import {versionDiff} from '../versions.js'

// 시트·캠페인·지침·친구 PC의 판 기록: 기본은 최신 판, 고른 판 하나만 AI에게 간다.
async function table(){
  const answers=[],replies=new Map(),prompts=[]
  const cards=[{id:'gm',name:'진행자'},{id:'friend',name:'동료'}]
  const preset={id:'p',name:'문체',prompt_order:[{id:'a',name:'가',content:'프리셋원문_A',enabled:true},
    {id:'b',name:'나',content:'프리셋원문_B',enabled:true}]}
  let receive,storage,c,n=0
  start({
    userStorage:{exists:()=>!!storage,getJson:()=>structuredClone(storage),setJson:(_,v)=>{storage=structuredClone(v)}},
    chats:{get:()=>({character_id:'gm',metadata:{}})},
    personas:{getActive:()=>({id:'me',name:'나'})},
    characters:{get:id=>cards.find(x=>x.id===id),list:()=>cards},
    presets:{list:()=>({data:[preset],total:1}),get:()=>structuredClone(preset)},
    generate:{quiet:({messages})=>{prompts.push(JSON.stringify(messages));return JSON.stringify(answers.shift())}},
    onFrontendMessage:f=>{receive=f},registerInterceptor:()=>{},
    sendToFrontend:msg=>replies.set(msg.requestId,structuredClone(msg))
  })
  async function send(type,extra={}){
    const requestId='v-'+(++n)
    await receive({type,requestId,chatId:'room',id:c?.id,rev:c?.rev,...extra},'owner','tab')
    const r=replies.get(requestId)
    if(r.ok&&r.list)c=r.list[0]
    return r
  }
  async function ok(type,extra={}){
    const r=await send(type,extra)
    assert.ok(r.ok,type+' '+r.error)
    return r
  }
  await ok('create',{ruleId:'simple@1',title:'비 오는 날',gm:'gm',player:'friend'})
  return {send,ok,answers,prompts,preset,get c(){return c},store:()=>storage.list[0],
    use:(kind,versionId)=>ok('useVersion',{kind,versionId})}
}
const pc={name:'하늘',job:'기자',intro:'첫 소개',secret:'비밀1',observe:'3',talk:'3',act:'3'}
const ids=(c,kind)=>c.versions[kind].list.map(x=>[x.id,x.source])

test('시트는 저장마다 판이 쌓이고, 옛 판을 고르면 그 판이 초안이 되어 다음 AI 요청에 그것만 들어간다',async()=>{
  const f=await table()
  await f.ok('save',{sheet:pc})
  await f.ok('save',{sheet:pc})
  await f.ok('save',{sheet:{...pc,intro:'둘째 소개',secret:'비밀2'}})
  assert.deepEqual(ids(f.c,'sheet'),[[1,'초안 저장'],[2,'초안 저장']])
  assert.equal(f.c.versions.sheet.active,2)
  await f.use('sheet',1)
  assert.equal(f.c.draft.intro,'첫 소개')
  assert.equal(f.c.draft.secret,'비밀1')
  assert.equal(f.c.versions.sheet.active,1)
  assert.equal(f.c.versions.sheet.list.length,2)
  assert.equal((await f.send('useVersion',{kind:'sheet',versionId:1})).ok,false)
  f.answers.push({text:'좋아'})
  await f.ok('talk',{room:'gm',speaker:'gm',text:'어때?'})
  f.answers.push({summary:'s',changes:[]})
  await f.ok('reflect',{room:'gm'})
  assert.match(f.prompts.at(-1),/첫 소개/)
  assert.doesNotMatch(f.prompts.join(),/둘째 소개/)
  // 고른 판에서 고치면 새 판이 생기고 그것이 사용 중이 된다.
  await f.ok('applyReflection',{room:'gm',fields:[]})
  await f.ok('save',{sheet:{...pc,intro:'셋째 소개'}})
  assert.deepEqual(ids(f.c,'sheet').map(x=>x[0]),[1,2,3])
  assert.equal(f.c.versions.sheet.active,3)
})

test('제출한 시트에서 옛 판을 고르면 제출판은 이력에 남고 새 초안이 된다',async()=>{
  const f=await table()
  await f.ok('save',{sheet:pc})
  await f.ok('submit',{sheet:{...pc,intro:'제출 소개'}})
  assert.equal(f.c.versions.sheet.list.at(-1).source,'제출')
  await f.use('sheet',1)
  assert.deepEqual([f.c.status,f.c.version,f.c.history.at(-1).sheet.intro,f.c.draft.intro],['작성 중',2,'제출 소개','첫 소개'])
  await f.use('sheet',2)
  assert.equal(f.c.draft.intro,'제출 소개')
})

test('캠페인 판은 직접 저장과 대화 반영 모두 남고, 고른 판이 모든 요청의 모임 정보가 된다',async()=>{
  const f=await table()
  await f.ok('editPlan',{plan:{premise:'숲줄거리'}})
  f.answers.push({text:'바다는?'})
  await f.ok('talk',{room:'gm',speaker:'gm',text:'바다로 가자'})
  f.answers.push({summary:'바다',changes:[{target:'plan.premise',value:'바다줄거리',reason:'합의'}]})
  await f.ok('reflect',{room:'gm'})
  // 제안을 검토하는 동안에도 판 기록은 그대로다.
  await f.ok('applyReflection',{room:'gm',fields:['plan.premise']})
  assert.deepEqual(ids(f.c,'plan'),[[1,'직접 저장'],[2,'GM · 진행자 대화 반영']].map(([i,s])=>[i,f.c.versions.plan.list[i-1].source]))
  assert.match(f.c.versions.plan.list[1].source,/대화 반영/)
  await f.use('plan',1)
  assert.equal(f.c.plan.premise,'숲줄거리')
  f.answers.push({text:'숲 좋아'})
  await f.ok('talk',{room:'gm',speaker:'gm',text:'다시 숲'})
  assert.match(f.prompts.at(-1),/숲줄거리/)
  assert.doesNotMatch(f.prompts.at(-1),/바다줄거리/)
})

test('지침 판은 프리셋 선택까지 함께 되돌리고, 화면 응답에는 프리셋 원문을 싣지 않는다',async()=>{
  const f=await table()
  await f.ok('settings',{guides:{common:'첫공통'},selection:{presetId:'p',blockIds:['a']}})
  await f.ok('settings',{guides:{common:'둘째공통'},selection:{presetId:'p',blockIds:[]}})
  const r=await f.ok('open')
  assert.doesNotMatch(JSON.stringify(r),/프리셋원문/)
  assert.equal(f.c.versions.guides.list[0].value.preset.blocks.length,1)
  assert.match(JSON.stringify(f.store().versions.guides.list[0]),/프리셋원문_A/)
  await f.use('guides',1)
  f.answers.push({text:'응'})
  await f.ok('talk',{room:'gm',speaker:'gm',text:'안녕'})
  assert.match(f.prompts.at(-1),/첫공통/)
  assert.match(f.prompts.at(-1),/프리셋원문_A/)
  assert.doesNotMatch(f.prompts.at(-1),/둘째공통/)
  // 원본 프리셋이 바뀌어도 저장된 판의 복사본을 쓴다.
  f.preset.prompt_order[0].content='바뀐원문'
  await f.use('guides',2)
  await f.use('guides',1)
  assert.doesNotMatch(JSON.stringify(f.store().preset),/바뀐원문/)
})

test('친구 PC는 다시 받은 PC 중 하나를 고를 수 있고 지운 뒤에도 되돌릴 수 있다',async()=>{
  const f=await table()
  const friend={name:'별',job:'탐정',intro:'비 오는 날의 탐정',observe:'3',talk:'3',act:'3',reason:'해보고 싶어'}
  f.answers.push(friend)
  await f.ok('friend')
  f.answers.push({...friend,name:'달',reason:'이번엔 다르게'})
  await f.ok('friend',{again:true})
  assert.deepEqual(f.c.versions.friend.list.map(x=>x.source),['친구 작성','친구 다시 작성'])
  await f.use('friend',1)
  assert.deepEqual([f.c.friend.name,f.c.reason],['별','해보고 싶어'])
  await f.ok('removeFriend')
  assert.equal(f.c.versions.friend.active,null)
  await f.use('friend',2)
  assert.equal(f.c.friend.name,'달')
  assert.equal((await f.send('useVersion',{kind:'friend',versionId:9})).ok,false)
})

test('판은 종류별 한도까지만 남기고, 기록이 없던 모임은 지금 내용으로 시작한다',async()=>{
  const f=await table()
  for(let i=0;i<=21;i++)await f.ok('save',{sheet:{...pc,intro:'소개'+i}})
  const list=f.c.versions.sheet.list
  assert.deepEqual([list.length,list[0].id,list.at(-1).id],[20,3,22])
  // 가장 오래된 판을 고른 뒤 새로 저장해도 한도는 지킨다.
  await f.use('sheet',3)
  assert.equal(f.c.draft.intro,'소개2')
  await f.ok('save',{sheet:{...pc,intro:'새소개'}})
  assert.deepEqual([f.c.versions.sheet.list.length,f.c.versions.sheet.list[0].id,f.c.versions.sheet.active],[20,4,23])
  // 0.8.0 이전 저장본
  const db=f.store()
  delete db.versions
  db.plan={premise:'옛 줄거리'}
  const opened=(await f.ok('open')).list[0]
  assert.deepEqual(opened.versions.plan.list.map(x=>[x.source,x.value.premise]),[['이전 저장본','옛 줄거리']])
})

test('지침 판 비교는 블록 구성과 저장한 복사본의 차이를 원문 없이 구별한다',async()=>{
  const f=await table()
  const pick=ids=>f.ok('settings',{selection:{presetId:'p',blockIds:ids}})
  await pick(['a'])
  await pick(['b'])
  f.preset.prompt_order[1].content='바뀐원문_B'
  await pick(['b'])
  await pick(['a','b'])
  const r=await f.ok('open')
  const text=JSON.stringify(r)
  assert.doesNotMatch(text,/프리셋원문|바뀐원문/)
  const list=f.c.versions.guides.list.map(x=>x.value)
  assert.equal(list.length,4)
  const diff=(i,j)=>versionDiff('guides',null,list[i],list[j])
  assert.deepEqual(diff(0,1),['프리셋 블록 · 문체 · 가 → 문체 · 나'])
  assert.deepEqual(diff(1,2),['프리셋 블록 본문 · 같은 블록이지만 저장해 둔 복사본이 달라요'])
  assert.deepEqual(diff(2,3),['프리셋 블록 · 문체 · 나 → 문체 · 가, 나'])
  assert.deepEqual(diff(1,1),[])
  // 고른 판의 복사본이 그대로 쓰인다.
  await f.use('guides',2)
  f.answers.push({text:'응'})
  await f.ok('talk',{room:'gm',speaker:'gm',text:'안녕'})
  assert.match(f.prompts.at(-1),/프리셋원문_B/)
  assert.doesNotMatch(f.prompts.at(-1),/바뀐원문_B/)
})

test('이름이 같은 다른 블록과 순서 변경도 다르다고 알리고, 완전히 같을 때만 같다고 본다',()=>{
  const preset=(...ids)=>({guides:{},preset:{id:'p',name:'문체',digest:'x',blocks:ids.map(id=>({id,name:'Same'}))}})
  const same='프리셋 블록 · 이름은 같지만 고른 블록이나 순서가 달라요'
  assert.deepEqual(versionDiff('guides',null,preset('a'),preset('b')),[same])
  assert.deepEqual(versionDiff('guides',null,preset('a','b'),preset('b','a')),[same])
  assert.deepEqual(versionDiff('guides',null,preset('a','b'),preset('a','b')),[])
})
