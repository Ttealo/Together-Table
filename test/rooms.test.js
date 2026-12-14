import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../dist/backend.js'

const pc={
  name:'하늘',job:'기자',intro:'항구를 취재한다',motive:'동생을 찾는다',relation:'옛 동료',
  secret:'비밀단서_791',observe:'4',talk:'3',act:'2'
}
const intro={target:'sheet.intro',value:'등대를 취재하는 기자',reason:'장소를 좁혔다'}
const motive={target:'sheet.motive',value:'편지 주인을 찾는다',reason:'편지와 연결했다'}
const reflection={summary:'등대와 편지에 관해 이야기했다',changes:[intro,motive]}

// 방 대화의 원문과 모델이 실제로 본 문맥을 구분해서 확인한다.
async function fixture(player='friend'){
  const storage=new Map(),replies=new Map(),answers=[],prompts=[]
  const cards=[
    {id:'gm',name:'진행자',personality:'진행자성향_123'},
    {id:'friend',name:'친구',personality:'친구성향_456'}
  ]
  const chat={character_id:'gm',metadata:{}}
  let receive,intercept,index=0,campaign
  start({
    userStorage:{
      exists:(path,user)=>storage.has(user+path),
      getJson:(path,o)=>structuredClone(storage.get(o.userId+path)),
      setJson:(path,v,o)=>storage.set(o.userId+path,structuredClone(v))
    },
    chats:{get:()=>chat},
    personas:{getActive:()=>({id:'me',name:'나'})},
    characters:{get:id=>cards.find(c=>id===c.id),list:()=>({data:cards,total:cards.length})},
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
    if(result.ok&&result.list?.length)campaign=result.list[0]
    return result
  }
  async function ok(type,extra={}){
    const r=await send(type,extra)
    assert.ok(r.ok,type+' '+r.error)
    return r
  }
  async function talk(room,speaker,text,answer){
    answers.push({text:answer})
    await ok('talk',{room,speaker,text})
    return JSON.stringify(prompts.at(-1))
  }
  async function reflect(room,reply=reflection,sheet=pc){
    answers.push(reply)
    await ok('reflect',{room,sheet})
    return JSON.stringify(prompts.at(-1))
  }
  await ok('create',{title:'바닷가 마을',gm:'gm',player})
  return {get c(){return campaign},send,ok,talk,reflect,prompts,answers,chat,
    memory:()=>intercept([],{userId:'owner',chatId:'room',generationType:'normal'})}
}

test('단체방·GM·친구·도우미의 대화 이력과 응답자 카드가 분리된다',async()=>{
  const f=await fixture()
  await f.ok('save',{sheet:pc})
  const gm=await f.talk('gm','gm','진행질문_A','진행답변_A')
  assert.match(gm,/진행자성향_123/)
  assert.doesNotMatch(gm,/친구성향_456|비밀단서_791/)
  const friend=await f.talk('friend','friend','친구질문_B','친구답변_B')
  assert.match(friend,/친구성향_456/)
  assert.doesNotMatch(friend,/진행자성향_123|진행질문_A|진행답변_A|비밀단서_791/)
  const helper=await f.talk('helper','helper','초안질문_C','초안답변_C')
  assert.doesNotMatch(helper,/진행자성향_123|친구성향_456|진행답변_A|친구답변_B|비밀단서_791/)
  await f.talk('group','gm','모두질문_D','모두답변_D')
  const group=await f.talk('group','friend','모두질문_E','모두답변_E')
  assert.match(group,/친구성향_456/)
  assert.match(group,/모두답변_D/)
  assert.match(group,/모두질문_E/)
  assert.doesNotMatch(group,/진행자성향_123|진행답변_A|친구답변_B|초안답변_C|비밀단서_791/)
  await f.ok('open')
  assert.deepEqual(f.c.rooms.group.messages.map(m=>m.text),['모두질문_D','모두답변_D','모두질문_E','모두답변_E'])
  for(const room of ['gm','friend','helper'])assert.equal(f.c.rooms[room].messages.length,2)
  const prompt=await f.reflect('friend')
  assert.match(prompt,/친구답변_B/)
  assert.doesNotMatch(prompt,/진행답변_A|초안답변_C|모두답변_D|비밀단서_791/)
})

test('방과 맞지 않는 화자·없는 친구·빈 글·긴 글을 거절하고 중복 대화를 한 번만 생성한다',async()=>{
  const f=await fixture('')
  for(const [room,speaker,text] of [
    ['group','friend','안녕'],['friend','friend','안녕'],['gm','helper','안녕'],
    ['helper','gm','안녕'],['other','gm','안녕'],['gm','gm','  '],['gm','gm','가'.repeat(1001)]
  ])assert.equal((await f.send('talk',{room,speaker,text})).ok,false)
  assert.equal(f.prompts.length,0)
  const p={room:'gm',speaker:'gm',text:'한 번만',requestId:'repeat',rev:f.c.rev}
  f.answers.push({text:'확인했어'})
  await f.ok('talk',p)
  await f.ok('talk',p)
  assert.equal(f.prompts.length,1)
  assert.deepEqual(f.c.rooms.gm.messages.map(m=>m.text),['한 번만','확인했어'])
})

test('부분 채택은 로컬 편집본의 선택한 칸만 고치고 승인판과 타 방의 원문을 보존한다',async()=>{
  const f=await fixture()
  await f.ok('submit',{sheet:pc})
  f.answers.push({approve:true,comment:'승인했어'})
  await f.ok('review')
  const version=f.c.version
  await f.talk('gm','gm','검토할래?','해보자')
  const other=f.c.rooms.gm
  await f.talk('helper','helper','등대와 편지를 넣을까?','그게 좋겠어')
  const local={...pc,relation:'직접 편집한 관계'}
  const prompt=await f.reflect('helper',reflection,local)
  assert.match(prompt,/직접 편집한 관계/)
  assert.doesNotMatch(prompt,/비밀단서_791/)
  await f.ok('open')
  assert.deepEqual(f.c.draft,pc)
  assert.equal(f.c.rooms.helper.cursor,0)
  assert.deepEqual(f.c.rooms.helper.proposal.changes.map(change=>change.target),['sheet.intro','sheet.motive'])
  await f.ok('applyReflection',{room:'helper',sheet:local,fields:['sheet.intro']})
  assert.deepEqual(f.c.draft,{...local,intro:intro.value})
  assert.deepEqual(f.c.approved,pc)
  assert.equal(f.c.status,'작성 중')
  assert.equal(f.c.version,version+1)
  assert.equal(f.c.rooms.helper.cursor,2)
  assert.equal(f.c.rooms.helper.summary,reflection.summary)
  assert.deepEqual(f.c.rooms.helper.lastApplied.map(e=>[e.target,e.label,e.value]),[['sheet.intro','공개 소개',intro.value]])
  assert.ok(!f.c.rooms.helper.proposal)
  assert.deepEqual(f.c.rooms.gm,other)
  assert.equal((await f.send('applyReflection',{room:'helper',sheet:local,fields:['sheet.motive']})).ok,false)
})

test('반영할 때 기준 시트나 요청 판본이 바뀌면 저장하지 않고, 버리면 원문과 시트가 남는다',async()=>{
  const f=await fixture()
  await f.ok('save',{sheet:pc})
  await f.talk('group','gm','관계를 다시 정할까?','먼저 소개부터 보자')
  const rev=f.c.rev
  await f.reflect('group')
  const p={room:'group',sheet:pc,fields:['sheet.intro']}
  assert.equal((await f.send('applyReflection',{...p,rev})).ok,false)
  const stale=await f.send('applyReflection',{...p,sheet:{...pc,intro:'직접 고친 소개'}})
  assert.match(stale.error,/공개 소개 · 제안 이후 바뀌었어요/)
  await f.ok('open')
  assert.ok(f.c.rooms.group.proposal)
  const before=f.c.rooms.group.messages
  await f.ok('discardReflection',{room:'group'})
  assert.deepEqual(f.c.rooms.group.messages,before)
  assert.ok(!f.c.rooms.group.proposal)
  assert.deepEqual(f.c.draft,pc)
  assert.equal(f.prompts.length,2)
})

test('개인방의 새 값, 수동 수정은 전에 반영했던 전체방으로 자동 전달하지 않는다',async()=>{
  const f=await fixture()
  await f.talk('group','gm','소개를 정할게','좋아')
  await f.reflect('group')
  await f.ok('applyReflection',{room:'group',fields:['sheet.intro'],sheet:pc})
  await f.talk('gm','gm','다시 정할게','알겠어')
  const privateValue='개인방에서_채택한_962'
  await f.reflect('gm',{changes:[{...intro,value:privateValue}],summary:'개인요약_161'},f.c.draft)
  await f.ok('applyReflection',{room:'gm',fields:['sheet.intro'],sheet:f.c.draft})
  const prompt=await f.talk('group','gm','뭘 정했지?','기억나')
  assert.match(prompt,/이후 다른 곳에서 바뀜/)
  assert.doesNotMatch(prompt,/개인방에서_채택한_962|개인요약_161/)
  await f.ok('save',{sheet:{...pc,intro:'수동_964'}})
  assert.doesNotMatch(await f.talk('gm','gm','수정했어','좋아'),/수동_964/)
})

test('요약만 반영하면 제출이나 판본 변경 없이 다음 미반영 구간으로 넘어간다',async()=>{
  const f=await fixture()
  await f.ok('submit',{sheet:pc})
  const prep=f.c.preparation
  await f.talk('group','friend','말만 해보자','그래')
  await f.reflect('group')
  await f.ok('applyReflection',{room:'group',fields:[],sheet:pc})
  assert.equal(f.c.rooms.group.cursor,2)
  assert.equal(f.c.rooms.group.lastApplied.length,0)
  assert.deepEqual(f.c.draft,pc)
  assert.equal(f.c.status,'제출')
  assert.deepEqual(f.c.preparation,prep)
  assert.equal((await f.send('reflect',{room:'group',sheet:pc})).ok,false)
  assert.equal(f.prompts.length,2)
})

test('잠긴 항목이나 비밀을 대화 제안으로 덮어쓸 수 없다',async()=>{
  const f=await fixture()
  await f.ok('save',{sheet:pc})
  await f.ok('locks',{locks:['intro']})
  await f.talk('helper','helper','동기만 써 줘','좋아')
  await f.reflect('helper',{...reflection,changes:[motive]})
  for(const field of ['sheet.intro','sheet.secret','intro']){
    assert.equal((await f.send('applyReflection',{room:'helper',sheet:pc,fields:[field]})).ok,false)
  }
  // 잠근 칸이나 비밀을 바꾸는 제안은 모델 출력 단계에서 거절한다.
  for(const target of ['sheet.intro','sheet.secret']){
    await f.ok('discardReflection',{room:'helper'})
    const bad={changes:[{target,value:'덮어쓰기',reason:'시험'}],summary:'시험'}
    f.answers.push(bad,bad)
    assert.equal((await f.send('reflect',{room:'helper',sheet:pc})).ok,false)
    await f.reflect('helper',{...reflection,changes:[motive]})
  }
  await f.ok('applyReflection',{room:'helper',sheet:pc,fields:['sheet.motive']})
  assert.deepEqual(f.c.draft,{...pc,motive:motive.value})
})

test('20개를 넘긴 대화는 반영 완료한 분량 이후부터 순서대로 제안한다',async()=>{
  const f=await fixture()
  for(let i=1;i<=11;i++)await f.talk('helper','helper','문의['+i+']','답변['+i+']')
  const first=await f.reflect('helper',{changes:[intro],summary:'처음스무개_601'})
  assert.match(first,/문의\[1\]/)
  assert.match(first,/답변\[10\]/)
  assert.doesNotMatch(first,/문의\[11\]/)
  await f.ok('applyReflection',{room:'helper',sheet:pc,fields:['sheet.intro']})
  assert.equal(f.c.rooms.helper.cursor,20)
  const next=await f.reflect('helper',{changes:[motive],summary:'두번째묶음_602'},f.c.draft)
  assert.match(next,/문의\[11\]/)
  assert.match(next,/답변\[11\]/)
  assert.doesNotMatch(next,/문의\[1\]|답변\[10\]/)
  await f.ok('applyReflection',{room:'helper',sheet:f.c.draft,fields:['sheet.motive']})
  assert.equal(f.c.rooms.helper.cursor,22)
  assert.equal(f.c.rooms.helper.messages.length,22)
})

test('제출·검수·반론을 거쳐도 준비 기록과 친구가 읽는 본편 기억에 비밀과 개인 대화가 섞이지 않는다',async()=>{
  const f=await fixture()
  await f.talk('gm','gm','개인문의_656','개인답변_657')
  await f.ok('mode',{mode:'detail'})
  const check=()=>{
    const {session,version,status,summary}=f.c.preparation
    assert.equal(session,1)
    assert.equal(version,f.c.version)
    assert.equal(status,f.c.status)
    assert.ok(typeof summary==='string'&&summary.trim())
    assert.doesNotMatch(summary,/비밀단서_791|개인문의_656|개인답변_657|비공개반론_658|검수전용_659/)
  }
  await f.ok('submit',{sheet:pc})
  check()
  f.answers.push({approve:false,comment:'검수전용_659'})
  await f.ok('review')
  check()
  await f.ok('reply',{text:'비공개반론_658'})
  check()
  f.answers.push({approve:true,comment:'승인'})
  await f.ok('review')
  check()
  f.chat.metadata.character_ids=['gm','friend']
  const memory=JSON.stringify(await f.memory())
  assert.match(memory,/하늘/)
  assert.doesNotMatch(memory,/비밀단서_791|개인문의_656|개인답변_657|비공개반론_658|검수전용_659/)
})
