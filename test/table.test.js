import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {start} from '../dist/backend.js'
import {setup} from '../dist/frontend.js'
const {JSDOM}=createRequire(import.meta.url)('jsdom')

const pc={name:'하늘',job:'기자',intro:'특종을 찾는다',secret:'숨은단서',observe:'4',talk:'3',act:'2'}
const create={type:'create',title:'비 오는 날',gm:'gm',player:'friend'}
function host(){
  const files=new Map(),answers=[],prompts=[]
  const chat={character_id:'gm',metadata:{}}
  const cards=[{id:'gm',name:'진행자'},{id:'friend',name:'친구'}]
  let listener,inject,index=0
  const replies=new Map()
  const api={
    userStorage:{
      exists:(p,u)=>files.has(u+p),
      getJson:(p,o)=>structuredClone(files.get(o.userId+p)),
      setJson:(p,v,o)=>files.set(o.userId+p,structuredClone(v))
    },
    chats:{get:()=>chat},personas:{getActive:()=>({id:'me',name:'나'})},
    characters:{get:id=>cards.find(x=>x.id===id),list:({offset})=>({data:cards.slice(offset,offset+1),total:2})},
    generate:{quiet:({messages})=>{prompts.push(JSON.stringify(messages));return JSON.stringify(answers.shift())}},
    onFrontendMessage:cb=>{listener=cb},registerInterceptor:cb=>{inject=cb},
    sendToFrontend:msg=>{if(!msg.progress)replies.get(msg.requestId)(msg)}
  }
  start(api)
  const send=(p,user='u')=>new Promise(resolve=>{
    const req={requestId:'req'+(++index),chatId:'room',...p}
    replies.set(req.requestId,resolve)
    listener(req,user,'session')
  })
  const context=(extra={})=>inject([],{chatId:'room',userId:'u',generationType:'normal',...extra})
  return {send,context,chat,answers,prompts,api}
}
test('사용자와 채팅 격리, 중복 방지, 동시 편집 충돌',async()=>{
  const {send}=host()
  const p={...create,requestId:'same'}
  await send(p)
  assert.equal((await send(p)).list.length,1)
  assert.equal((await send({type:'open'},'v')).list.length,0)
  assert.equal((await send({type:'open',chatId:'other'})).list.length,0)
  const edits=await Promise.all(['첫째','둘째'].map(next=>send({type:'plan',id:'same',rev:1,next})))
  assert.deepEqual(edits.map(e=>e.ok),[true,false])
})
test('승인, 반론, 비밀 차단, 판본과 기억 범위',async()=>{
  const {send,context,answers,chat,prompts}=host()
  let c=(await send(create)).list[0]
  async function change(type,extra={}){
    const r=await send({id:c.id,rev:c.rev,type,...extra})
    assert.ok(r.ok,r.error)
    c=r.list[0]
  }
  assert.equal((await send({id:c.id,rev:c.rev,type:'submit',sheet:{...pc,act:'5'}})).ok,false)
  await change('submit',{sheet:pc})
  answers.push({approve:false,comment:'숨은단서 근거는?'},{approve:true,comment:'설명 확인'})
  await change('review')
  await change('reply',{text:'전직 기자예요'})
  await change('review')
  assert.equal(c.status,'승인')
  assert.match(prompts[1],/전직 기자/)
  answers.push({}, {...pc,secret:'',name:'별',reason:'탐정이 좋아'})
  await change('friend')
  assert.equal(prompts.length,4)
  assert.doesNotMatch(prompts[2],/숨은단서|전직 기자/)
  await change('mode',{mode:'detail'})
  assert.match(JSON.stringify(await context()),/전직 기자/)
  chat.metadata.character_ids=['gm','friend']
  assert.doesNotMatch(JSON.stringify(await context()),/숨은단서|전직 기자/)
  assert.match(JSON.stringify(await context()),/탐정이 좋아/)
  await change('save',{sheet:{...pc,name:'신규'}})
  assert.equal(c.history[0].sheet.name,'하늘')
  assert.equal(c.approved.name,'하늘')
  assert.deepEqual(await context({generationType:'quiet'}),[])
  chat.metadata.active_persona_id='other'
  assert.deepEqual(await context(),[])
  delete chat.metadata.active_persona_id
  await change('mode',{mode:'off'})
  assert.deepEqual(await context(),[])
})
test('약속 취소와 실제 참석을 구분하고 재조회',async()=>{
  const {send}=host()
  let c=(await send(create)).list[0]
  for(const type of ['held','cancel','held']){
    for(const t of ['plan',type])c=(await send({id:c.id,rev:c.rev,type:t,next:'토요일'})).list[0]
  }
  assert.equal((await send({type:'open'})).list[0].meetings.filter(x=>x.held).length,2)
})
test('서랍 UI에서 생성 → 시트 제출 → GM 승인 → 친구 작성 → 재진입',async()=>{
  const {send,answers}=host()
  const dom=new JSDOM('<body></body>')
  globalThis.document=dom.window.document
  const root=document.body
  let receive
  const stop=setup({ui:{registerDrawerTab:()=>({root})},events:{on:()=>{}},getActiveChat:()=>({chatId:'room'}),
    onBackendMessage:f=>{receive=f},sendToBackend:p=>send(p).then(receive)})
  const tick=()=>new Promise(r=>setImmediate(r))
  const click=async text=>{
    const button=[...root.querySelectorAll('button')].find(n=>n.textContent===text)
    assert.ok(button,text);button.click();await tick()
    // Only confirmation notes may show; anything else is an error.
    const status=root.querySelector('[role=status]').textContent
    assert.ok(status===''||/제출판을 저장했어요/.test(status),status)
  }
  try{
    await tick()
    root.querySelector('input').value='<img>'
    root.querySelectorAll('select')[1].value='friend'
    const rules=root.querySelector('[data-rule="book"]')
    rules.value='simple@1'
    rules.dispatchEvent(new dom.window.Event('change'))
    await click('모임 열기')
    assert.equal(root.querySelector('img'),null)
    await click('내 시트')
    const values=['하늘','기자','소개','','','비밀','4','3','2']
    for(const n of root.querySelector('.tt-columns>div:first-child').querySelectorAll('section input,section textarea,section select')){
      n.value=values.shift();n.dispatchEvent(new dom.window.Event('input'))
    }
    await click('제출하기')
    answers.push({approve:true,comment:'좋아요'},{...pc,name:'별',reason:'해보고 싶어'})
    await click('GM 검수 요청')
    assert.match(root.textContent,/좋아요/)
    await click('친구 PC')
    await click('친구에게 작성 맡기기')
    assert.match(root.textContent,/해보고 싶어/)
    await click('새로고침');await click('이어가기')
    assert.match(root.textContent,/하늘 \/ 승인/)
  }finally{stop();dom.window.close();delete globalThis.document}
})

test('플로팅 창 양쪽 진입, 최대화, 초안 보존과 종료 처리',async()=>{
  const {send}=host()
  await send(create)
  const dom=new JSDOM('<body><aside></aside><main></main></body>')
  const {window}=dom
  globalThis.document=window.document
  const root=document.querySelector('main')
  const drawer=document.querySelector('aside')
  let receive,action,visible=true,full=false,removed=false,options
  const stop=setup({
    ui:{
      registerDrawerTab:()=>({root:drawer}),
      registerInputBarAction:()=>({onClick:cb=>{action=cb;return ()=>{action=null}}}),
      createFloatWidget:opts=>{
        options=opts
        return {root,isVisible:()=>visible,setVisible:v=>{visible=v},isFullscreen:()=>full,
          setFullscreen:v=>{full=v},destroy:()=>{removed=true}}
      }
    },
    events:{on:()=>{}},getActiveChat:()=>({chatId:'room'}),
    onBackendMessage:f=>{receive=f},sendToBackend:p=>send(p).then(receive)
  })
  const click=text=>[...document.querySelectorAll('button')].find(n=>n.textContent===text).click()
  try{
    await new Promise(r=>setImmediate(r))
    assert.ok(options.width>900)
    assert.equal(visible,false)
    click('테이블 열기')
    assert.equal(visible,true)
    click('이어가기');click('내 시트')
    assert.match(root.querySelector('.tt-columns>div:last-child').textContent,/검수/)
    const input=root.querySelector('textarea')
    input.value='작성 중'
    input.dispatchEvent(new window.Event('input'))
    click('전체 화면');assert.equal(full,true)
    click('창 모드');assert.equal(full,false)
    document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',isComposing:true}))
    assert.equal(visible,true)
    document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape'}))
    assert.equal(visible,false)
    action()
    assert.equal(visible,true)
    assert.equal(root.querySelector('textarea').value,'작성 중')
    window.innerWidth=390
    window.dispatchEvent(new window.Event('resize'))
    assert.equal(full,true)
    click('닫기')
    assert.equal(visible,false)
  }finally{stop();window.close();delete globalThis.document}
  assert.equal(removed,true)
  assert.equal(action,null)
})

test('지침 편집 중 모의 블록 선택 → 친구방 대화 → 반영 미리보기 → 잠금·채택·회상',async()=>{
  const {api,send,chat,context,answers,prompts}=host()
  const reads=[]
  const preset={id:'p',name:'예시',prompt_order:[
    {id:'private',sealed:true,content:'제외할 본문'},
    {id:'ko',name:'표현',content:'{{user}}의 제안에 {{char}}가 답한다.'}
  ]}
  api.presets={
    list:()=>{reads.push('list');return {data:[preset],total:1}},
    get:()=>{reads.push('get');return preset}
  }
  await send(create)
  const dom=new JSDOM('<body></body>')
  const {window}=dom
  globalThis.document=window.document
  const root=document.body
  let receive
  const stop=setup({ui:{registerDrawerTab:()=>({root})},events:{on:()=>{}},getActiveChat:()=>({chatId:'room'}),
    onBackendMessage:f=>{receive=f},sendToBackend:p=>send(p).then(receive)})
  const tick=()=>new Promise(r=>setImmediate(r))
  const get=selector=>root.querySelector(selector)
  const click=async label=>{
    const b=[...root.querySelectorAll('button')].find(v=>v.textContent===label)
    assert.ok(b&&!b.disabled,label)
    b.click();await tick()
    assert.doesNotMatch(get('[role=status]').textContent,/실패|없어요|주세요/)
  }
  const fill=(n,v)=>{n.value=v;n.dispatchEvent(new window.Event('input'));n.dispatchEvent(new window.Event('change'))}
  try{
    await tick();await click('이어가기');await click('응답 설정')
    assert.deepEqual(reads,[])
    fill(get('.tt-guide textarea'),'테스트공통')
    await click('프리셋 목록 불러오기');await click('블록 목록 보기')
    assert.equal(root.querySelectorAll('.tt-check input').length,1)
    get('.tt-check input').click()
    await click('응답 설정 저장')
    assert.equal(get('.tt-guide textarea').value,'테스트공통')
    assert.doesNotMatch(root.textContent,/답한다|제외할 본문/)
    await click('준비방')
    fill(get('[data-sheet=name]'),'유진')
    fill(get('[data-sheet=job]'),'기자')
    fill(get('[data-sheet=secret]'),'비밀표식')
    await click('관계')
    await click('친구 · 친구')
    fill(get('.tt-text'),'가족과 엮어 줘')
    answers.push({text:'동생 얘기 어때?'})
    await click('보내기')
    answers.push({summary:'동생을 넣기로 했다',changes:[{target:'sheet.motive',value:'동생의 흔적을 찾는다',reason:'직업과 연결했어'}]})
    await click('지금까지 대화 반영')
    const sent=prompts.join('\n')
    assert.match(sent,/테스트공통/)
    assert.match(sent,/나의 제안에 이번 답변자가 답한다/)
    assert.match(sent,/가족과 엮어 줘/)
    assert.doesNotMatch(sent,/비밀표식|제외할 본문/)
    assert.match(get('.tt-preview').textContent,/반영하면 이렇게 바뀌어요/)
    assert.match(get('.tt-preview').textContent,/동기 · 빈칸 → 동생의 흔적을 찾는다/)
    assert.equal(get('[data-sheet=name]').value,'유진')
    // 체크를 풀면 미리보기도 요약만 남는다.
    get('.tt-reflection input[type=checkbox]').click()
    assert.match(get('.tt-preview').textContent,/요약만 반영해요/)
    get('.tt-reflection input[type=checkbox]').click()
    await click('선택 반영 후 저장')
    const c=(await send({type:'open'})).list[0]
    assert.equal(c.draft.motive,'동생의 흔적을 찾는다')
    assert.equal(c.draft.name,'유진')
    assert.equal(c.draft.secret,'비밀표식')
    assert.deepEqual(c.locks,['relation'])
    assert.deepEqual(reads,['list','get','get'])
    await send({type:'mode',id:c.id,rev:c.rev,mode:'detail'})
    assert.doesNotMatch(JSON.stringify(await context()),/의논해/)
    chat.character_id='friend'
    assert.match(JSON.stringify(await context()),/친구와 의논해 나의 시트에서 정한 것 동기/)
  }finally{stop();window.close();delete globalThis.document}
})

test('모델 형식 오류 두 번 후에도 제출판 보존, 같은 판을 다시 검수',async()=>{
  const {send,answers,prompts}=host()
  const [c]=(await send(create)).list
  const [submitted]=(await send({type:'submit',id:c.id,rev:c.rev,sheet:pc})).list
  const review={type:'review',id:c.id,rev:submitted.rev}
  answers.push({}, {approve:'yes'}, {approve:true,comment:'승인'})
  assert.equal((await send(review)).ok,false)
  assert.equal(prompts.length,2)
  assert.deepEqual((await send({type:'open'})).list[0],submitted)
  assert.equal((await send(review)).list[0].status,'승인')
})

test('던전월드 준비방에서 이야기 시트 작성, 대화 반영, 직접 수정 후 제출 기억까지 이어진다',async()=>{
  const {send,answers,prompts}=host()
  const dom=new JSDOM('<body></body>')
  const {window}=dom
  globalThis.document=window.document
  const root=document.body
  let receive
  const stop=setup({ui:{registerDrawerTab:()=>({root})},events:{on:()=>{}},getActiveChat:()=>({chatId:'room'}),
    onBackendMessage:f=>{receive=f},sendToBackend:p=>send(p).then(receive)})
  const tick=()=>new Promise(r=>setImmediate(r))
  const get=selector=>root.querySelector(selector)
  const click=async label=>{
    const b=[...root.querySelectorAll('button')].find(v=>v.textContent===label)
    assert.ok(b&&!b.disabled,label)
    b.click();await tick()
    assert.doesNotMatch(get('[role=status]').textContent,/실패|없어요|주세요/)
  }
  const fill=(n,v)=>{n.value=v;n.dispatchEvent(new window.Event('input'));n.dispatchEvent(new window.Event('change'))}
  const put=(key,v)=>fill(get('[data-sheet="'+key+'"]'),v)
  try{
    await tick()
    fill(get('input'),'작은 나루')
    fill(root.querySelectorAll('select')[1],'friend')
    assert.equal(get('[data-rule=book]').value,'dw.kr@1')
    assert.equal(get('[data-rule=form]'),null)
    get('[value="dw.extra-hp@1"]').click()
    await click('모임 열기')
    assert.equal(root.querySelectorAll('.stats').length,1)
    assert.equal(root.querySelectorAll('.stats select').length,6)
    assert.equal(root.querySelectorAll('.tt-rooms button').length,4)
    const pc={name:'리안',job:'음유시인',race:'엘프',str:8,dex:13,con:12,int:9,wis:15,cha:16,
      intro:'떠돌이 가수',secret:'미발표비밀'}
    for(const [key,v] of Object.entries(pc))put(key,v)
    assert.equal(get('.tt-results strong').textContent,'20')
    await click('빈 선택 채우기')
    fill(get('.tt-text'),'서리랑 같이 살았을까?')
    await click('AI 도우미')
    assert.equal(get('.tt-text').value,'')
    await click('전체방')
    assert.equal(get('.tt-text').value,'서리랑 같이 살았을까?')
    fill(get('.tt-recipient select'),'friend')
    answers.push({text:'겨울만 같이 지내자'})
    await click('보내기')
    assert.match(get('.tt-feed').textContent,/겨울만/)
    answers.push({summary:'겨울을 함께 보냈다',changes:[{target:'sheet.relation',value:'서리와 겨우살이',reason:'계절을 좁혔다'},
      {target:'plan.tone',value:'겨울 찻집처럼 따뜻하게',reason:'분위기를 정했다'}]})
    await click('지금까지 대화 반영')
    assert.match(get('.tt-reflection').textContent,/인연/)
    assert.match(get('.tt-preview').textContent,/캠페인·룰 · 모임 전체에 공개/)
    assert.doesNotMatch(JSON.stringify(prompts),/미발표비밀/)
    await click('선택 반영 후 저장')
    assert.equal(get('[data-sheet=relation]').value,'서리와 겨우살이')
    put('relation','서리와 보낸 두 번째 겨울')
    await click('제출하기')
    await click('새로고침')
    await click('이어가기')
    assert.equal(get('[data-sheet=secret]').value,'미발표비밀')
    await click('모임 기록')
    assert.match(root.textContent,/겨울 찻집처럼/)
    assert.match(root.textContent,/1회차 준비 기억/)
    assert.match(root.textContent,/두 번째 겨울/)
    assert.doesNotMatch(root.textContent,/미발표비밀|겨우살이/)
  }finally{stop();window.close();delete globalThis.document}
})

test('같은 채팅에서도 다른 페르소나의 모임과 대화는 열거나 고칠 수 없다',async()=>{
  const {send,chat}=host()
  const [c]=(await send(create)).list
  chat.metadata.active_persona_id='someone'
  assert.deepEqual((await send({type:'open'})).list,[])
  assert.equal((await send({id:c.id,rev:c.rev,type:'save',sheet:pc})).ok,false)
  delete chat.metadata.active_persona_id
  assert.equal((await send({type:'open'})).list[0].draft.name,'')
})

test('채팅 전환 및 다른 인물이 포함된 채팅에 기억을 주입하지 않음',async()=>{
  const {send,context,chat}=host()
  await send(create)
  assert.equal((await context()).length,1)
  assert.deepEqual(await context({chatId:'other'}),[])
  chat.metadata.character_ids=['gm','stranger']
  assert.deepEqual(await context(),[])
})
