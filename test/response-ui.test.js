import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {setup} from '../dist/frontend.js'
import {start} from '../dist/backend.js'
const {JSDOM}=createRequire(import.meta.url)('jsdom')

async function screen(t){
  const dom=new JSDOM('<body></body>')
  globalThis.document=dom.window.document
  const root=document.body
  const cards=[{id:'gm',name:'진행자'},{id:'friend',name:'친구'}]
  const connections=[{id:'a',name:'가',provider:'mock',is_default:true,model:'A'},
    {id:'b',name:'나',provider:'mock',model:'B',api_url:'개인정보_623'}]
  const calls=[],answers=[],reads=[],stages=[]
  let listener,receive,db
  const off=start({
    userStorage:{exists:()=>!!db,getJson:()=>structuredClone(db),setJson:(_,v)=>{db=structuredClone(v)}},
    chats:{get:()=>({character_id:'gm',metadata:{}})},personas:{getActive:()=>({id:'me',name:'나'})},
    characters:{get:id=>cards.find(x=>x.id===id),list:()=>cards},
    connections:{list:()=>connections,get:id=>connections.find(x=>x.id===id),
      getModels:id=>{reads.push(id);return [{id:'other',label:'직접 고른 모델'}]}},
    generate:{quiet:args=>{
      calls.push(args)
      const answer=answers.shift()
      if(typeof answer==='function')return answer(args)
      return JSON.stringify(answer)
    }},
    registerInterceptor:()=>{},onFrontendMessage:f=>{listener=f},
    sendToFrontend:r=>{
      receive(structuredClone(r))
      if(r.progress)stages.push(root.querySelector('[role=status]').textContent)
    }
  })
  const stop=setup({ui:{registerDrawerTab:()=>({root})},events:{on:()=>{}},getActiveChat:()=>({chatId:'test'}),
    onBackendMessage:f=>{receive=f},sendToBackend:p=>listener(structuredClone(p),'u','tab')})
  t.after(()=>{stop();off();dom.window.close();delete globalThis.document})
  const tick=()=>new Promise(resolve=>setImmediate(resolve))
  const get=s=>root.querySelector(s)
  const all=s=>[...root.querySelectorAll(s)]
  const click=async label=>{
    const b=all('button').find(n=>n.textContent===label)
    assert.ok(b&&!b.disabled,label+' '+get('[role=status]').textContent)
    b.click();await tick()
  }
  const fill=(n,value)=>{
    n.value=value
    for(const k of ['input','change'])n.dispatchEvent(new dom.window.Event(k,{bubbles:true}))
  }
  await tick()
  fill(get('input'),'모험')
  fill(all('select')[1],'friend')
  await click('모임 열기')
  return {get,all,click,fill,calls,answers,reads,stages,get c(){return db.list[0]}}
}

test('연결·모델과 대화 지침을 저장하고, 생성 중단과 실패를 거쳐 작성하던 말로 다시 시도한다',async t=>{
  const f=await screen(t)
  const {get,all,click,fill,calls,answers,reads,stages}=f
  await click('응답 설정')
  await click('연결 목록 불러오기')
  fill(get('.tt-guide select'),'talk')
  fill(all('.tt-guide select')[1],'b')
  assert.deepEqual(reads,[])
  await click('모델 목록 불러오기')
  assert.deepEqual(reads,['b'])
  fill(all('.tt-guide select')[2],'other')
  fill(get('.tt-guide textarea'),'질문 하나만')
  fill(all('.tt-guide input[type=number]')[1],'0')
  await click('응답 설정 저장')
  assert.doesNotMatch(document.body.textContent,/개인정보_623/)
  await click('준비방')
  fill(get('.tt-text'),'모험을 정하자')
  answers.push(()=>new Promise(()=>{}))
  await click('보내기')
  assert.equal(calls[0].connection_id,'b')
  assert.equal(calls[0].parameters.model,'other')
  assert.equal(calls[0].parameters.temperature,0)
  assert.match(calls[0].messages[0].content,/질문 하나만/)
  assert.match(get('.tt-progress').textContent,/진행자.*응답 대기/)
  assert.ok(get('.tt-pending'))
  await click('중단')
  assert.equal(calls[0].signal.aborted,true)
  assert.equal(get('.tt-text').value,'모험을 정하자')
  assert.equal(f.c.rooms,undefined)
  answers.push(()=>{throw Error('429 비공개 API key')})
  await click('다시 시도')
  assert.match(get('.tt-failure').textContent,/요청 한도/)
  assert.doesNotMatch(get('.tt-failure').textContent,/비공개/)
  answers.push({broken:true},{text:'숲은 어때?'})
  await click('다시 시도')
  assert.ok(stages.some(s=>s.includes('자동 재요청')))
  assert.equal(get('.tt-text').value,'')
  assert.equal(f.c.rooms.group.messages.length,2)
  answers.push({text:'나루는 어때?'})
  await click('답변 다시 받기')
  assert.equal(f.c.rooms.group.messages.at(-1).text,'나루는 어때?')
  assert.equal(f.c.rooms.group.messages.length,2)
})

test('준비방에서 결정한 룰을 바꿔도 대화와 캠페인을 보존하고 로컬 입력이 있으면 전환하지 않는다',async t=>{
  const f=await screen(t)
  const {get,click,fill,answers}=f
  fill(get('.tt-text'),'룰은 이야기하면서 고르자.')
  answers.push({text:'간편 룰은 어때?'})
  await click('보내기')
  await click('캠페인·룰')
  fill(get('[data-plan=premise]'),'나루에 배가 닿는다')
  await click('캠페인 저장')
  fill(get('[data-rule=book]'),'simple@1')
  await click('이 룰로 변경')
  assert.equal(f.c.build.ruleId,'simple@1')
  assert.ok(get('[data-sheet=observe]'))
  await click('캠페인·룰')
  fill(get('[data-rule=book]'),'dw.kr@1')
  await click('이 룰로 변경')
  assert.equal(f.c.build.formId,'dw.playbook@2')
  assert.equal(f.c.rooms.group.messages.length,2)
  assert.equal(f.c.plan.premise,'나루에 배가 닿는다')
  fill(get('[data-sheet=name]'),'잃어버리지 말아야 할 초안')
  await click('캠페인·룰')
  assert.equal(get('[data-rule=book]'),null)
  get('.tt-choose-doc button').click()
  assert.equal(get('[data-sheet=name]').value,'잃어버리지 말아야 할 초안')
})

test('캠페인 직접 작성 후 한 번의 대화 반영으로 캠페인·변형·시트가 함께 바뀌고 미리보기가 다시 계산된 값을 보여 준다',async t=>{
  const f=await screen(t)
  const {get,click,fill,answers}=f
  fill(get('[data-sheet=job]'),'음유시인')
  fill(get('[data-sheet=con]'),'12')
  fill(get('[data-sheet=secret]'),'비밀')
  fill(get('.tt-text'),'최대 HP를 2 늘리고 나루에서 시작하자')
  answers.push({text:'그렇게 해 보자.'})
  await click('보내기')
  await click('캠페인·룰')
  fill(get('[data-plan=tone]'),'미스터리')
  await click('캠페인 저장')
  assert.equal(f.c.plan.tone,'미스터리')
  answers.push({summary:'나루에서 시작',changes:[
    {target:'plan.opening',value:'나루에서 시작한다.',reason:'장소 합의'},
    {target:'option.dw.extra-hp@1',value:true,reason:'체력 보정 합의'},
    {target:'sheet.intro',value:'나루의 떠돌이 가수',reason:'시작 장소와 연결'}]})
  await click('지금까지 대화 반영')
  const preview=get('.tt-preview').textContent
  assert.match(preview,/최대 HP 에 2 추가|최대 HP에 2 추가 · 사용 안 함 → 사용/)
  assert.match(preview,/최대 HP · 18 → 20/)
  assert.match(preview,/공개 소개 · 빈칸 → 나루의 떠돌이 가수/)
  await click('선택 반영 후 저장')
  assert.equal(f.c.rooms.group.cursor,2)
  assert.equal(f.c.plan.opening,'나루에서 시작한다.')
  assert.equal(f.c.plan.tone,'미스터리')
  assert.deepEqual(f.c.build.options,['dw.extra-hp@1'])
  get('.tt-choose-doc button').click()
  assert.equal(get('.tt-results strong').textContent,'20')
  assert.equal(get('[data-sheet=secret]').value,'비밀')
  assert.equal(get('[data-sheet=intro]').value,'나루의 떠돌이 가수')
  assert.match(get('.tt-reflect').textContent,/미반영 대화 0개/)
  assert.equal(get('.tt-feed button'),null)
})
