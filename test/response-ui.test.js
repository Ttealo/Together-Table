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
  await click('다시 받기')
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
  // 반영한 대화는 다시 받거나 고쳐 보낼 수 없고 지우기만 남는다.
  assert.deepEqual([...new Set([...document.querySelectorAll('.tt-feed button')].map(b=>b.textContent))],['지우기'])
})

test('화면에서 답변 넘기기, 고쳐 보내기, 두 번 눌러 지우기와 모임 삭제가 동작한다',async t=>{
  const f=await screen(t)
  const {get,all,click,fill,answers}=f
  fill(get('.tt-text'),'숲으로 갈까?')
  answers.push({text:'첫 답'})
  await click('보내기')
  answers.push({text:'둘째 답'})
  await click('다시 받기')
  assert.equal(f.c.rooms.group.messages.at(-1).text,'둘째 답')
  await click('다른 답변 2개 중 넘기기')
  assert.equal(f.c.rooms.group.messages.at(-1).text,'첫 답')
  // 고쳐 보내기는 화면에서만 편집을 시작하고, 쓰던 입력은 취소하면 돌아온다.
  fill(get('.tt-text'),'쓰던 문장')
  await click('고쳐 보내기')
  assert.equal(get('.tt-text').value,'숲으로 갈까?')
  assert.equal(f.c.rooms.group.messages.length,2)
  assert.match(get('.tt-editing').textContent,/대화 2개를 새 대화로/)
  assert.equal(all('.tt-replacing').length,2)
  await click('고치기 취소')
  assert.equal(get('.tt-text').value,'쓰던 문장')
  assert.equal(get('.tt-editing'),null)
  await click('고쳐 보내기')
  fill(get('.tt-text'),'바다로 갈까?')
  // 실패하면 대화와 편집 상태가 그대로 남는다.
  answers.push({},{})
  await click('보내기')
  assert.equal(f.c.rooms.group.messages.length,2)
  assert.equal(get('.tt-text').value,'바다로 갈까?')
  assert.ok(get('.tt-editing'))
  answers.push({text:'바다 좋아'})
  await click('보내기')
  assert.deepEqual(f.c.rooms.group.messages.map(m=>m.text),['바다로 갈까?','바다 좋아'])
  assert.equal(get('.tt-editing'),null)
  assert.equal(get('.tt-text').value,'')
  // 첫 번째 누름은 경고만 보여 주고 지우지 않는다.
  await click('지우기')
  assert.equal(f.c.rooms.group.messages.length,2)
  assert.match(get('.tt-feed').textContent,/이 메시지만 지워요/)
  await click('한 번 더 눌러 지우기')
  assert.deepEqual(f.c.rooms.group.messages.map(m=>m.text),['바다 좋아'])
  await click('새로고침')
  await click('모임 삭제')
  assert.equal(f.c.id!==undefined,true)
  await click('한 번 더 눌러 모임 삭제')
  assert.equal(f.c,undefined)
  assert.match(get('[role=status]').textContent,/모임을 삭제했어요/)
  assert.ok(all('h3').some(h=>h.textContent==='첫 모임을 열어 보세요'))
})

test('캠페인만 반영하면 저장하지 않은 시트 편집과 비밀이 화면에 남고 제출판도 그대로다',async t=>{
  const f=await screen(t)
  const {get,click,fill,answers}=f
  await click('캠페인·룰')
  fill(get('[data-rule=book]'),'simple@1')
  await click('이 룰로 변경')
  const pc={name:'하늘',job:'기자',intro:'소개',observe:'3',talk:'3',act:'3'}
  for(const [k,v] of Object.entries(pc))fill(get('[data-sheet='+k+']'),v)
  await click('제출하기')
  fill(get('[data-sheet=secret]'),'저장 안 한 비밀')
  fill(get('[data-sheet=intro]'),'저장 안 한 소개')
  fill(get('.tt-text'),'숲으로 가자')
  answers.push({text:'좋아'})
  await click('보내기')
  answers.push({summary:'숲',changes:[{target:'plan.premise',value:'숲 모험',reason:'합의'},{target:'sheet.motive',value:'숲을 지킨다',reason:'합의'}]})
  await click('지금까지 대화 반영')
  get('.tt-reflection input[value="sheet.motive"]').click()
  assert.match(get('.tt-preview').textContent,/내 시트는 바뀌지 않아요/)
  get('.tt-reflection input[value="sheet.motive"]').click()
  assert.match(get('.tt-preview').textContent,/화면에서 고친 다른 칸도 함께 저장해요 · 공개 소개, (GM 전용 )?비밀|화면에서 고친 다른 칸도 함께 저장해요 · .*공개 소개/)
  get('.tt-reflection input[value="sheet.motive"]').click()
  await click('선택 반영 후 저장')
  assert.match(get('[role=status]').textContent,/내 시트는 그대로예요/)
  assert.equal(f.c.plan.premise,'숲 모험')
  assert.deepEqual([f.c.status,f.c.version,f.c.draft.intro],['제출',1,'소개'])
  get('.tt-choose-doc button').click()
  assert.equal(get('[data-sheet=secret]').value,'저장 안 한 비밀')
  assert.equal(get('[data-sheet=intro]').value,'저장 안 한 소개')
})

test('내 시트와 캠페인의 판 기록에서 비교를 보고 두 번 눌러 옛 판을 고른다',async t=>{
  const f=await screen(t)
  const {get,all,click,fill}=f
  await click('캠페인·룰')
  fill(get('[data-plan=premise]'),'숲줄거리')
  await click('캠페인 저장')
  fill(get('[data-plan=premise]'),'바다줄거리')
  await click('캠페인 저장')
  const panel=get('.tt-versions')
  assert.match(panel.querySelector('summary').textContent,/캠페인 판 기록 · 2개 · 2번 사용 중/)
  assert.match(panel.textContent,/캠페인 줄거리 · 바다줄거리 → 숲줄거리/)
  await click('이 판 사용')
  assert.equal(f.c.plan.premise,'바다줄거리')
  assert.match(panel.textContent,/저장하지 않은 캠페인 편집은 사라져요/)
  await click('한 번 더 눌러 이 판 사용')
  assert.equal(f.c.plan.premise,'숲줄거리')
  assert.equal(get('[data-plan=premise]').value,'숲줄거리')
  assert.match(get('[role=status]').textContent,/1번 판을 지금 내용으로/)
  get('.tt-choose-doc button').click()
  fill(get('[data-sheet=intro]'),'첫 소개')
  await click('내 시트')
  await click('초안 저장')
  fill(get('[data-sheet=intro]'),'둘째 소개')
  await click('초안 저장')
  assert.ok(all('.tt-versions summary').some(s=>/내 시트 판 기록 · 2개/.test(s.textContent)))
  await click('이 판 사용')
  await click('한 번 더 눌러 이 판 사용')
  assert.equal(get('[data-sheet=intro]').value,'첫 소개')
  assert.equal(f.c.draft.intro,'첫 소개')
})

test('재검수 1·6 · 다른 문서로 넘어가도 저장 안 한 캠페인 편집을 감지하고, 반영한 답변은 넘기지 않는다',async t=>{
  const f=await screen(t)
  const {get,all,click,fill,answers}=f
  fill(get('.tt-text'),'숲으로 가자')
  answers.push({text:'바다답'})
  await click('보내기')
  answers.push({text:'숲답'})
  await click('다시 받기')
  await click('캠페인·룰')
  fill(get('[data-plan=tone]'),'잔잔함')
  get('.tt-choose-doc button').click()
  const trigger=()=>all('button').find(b=>b.textContent==='지금까지 대화 반영')
  assert.equal(trigger().disabled,true)
  assert.match(get('.tt-reflect').parentNode.textContent,/저장하지 않은 캠페인 편집이 있어요/)
  await click('캠페인·룰')
  assert.equal(get('[data-plan=tone]').value,'잔잔함')
  await click('캠페인 저장')
  assert.equal(trigger().disabled,false)
  answers.push({summary:'숲으로 정함',changes:[{target:'plan.premise',value:'숲줄거리',reason:'합의'}]})
  await click('지금까지 대화 반영')
  await click('선택 반영 후 저장')
  assert.deepEqual([f.c.plan.premise,f.c.plan.tone],['숲줄거리','잔잔함'])
  assert.equal(get('[data-plan=premise]').value,'숲줄거리')
  assert.equal(get('[data-plan=tone]').value,'잔잔함')
  // 한 칸만 고치면 그 칸만 보낸다. 저장해도 반영된 줄거리는 그대로다.
  fill(get('[data-plan=opening]'),'항구에서')
  await click('캠페인 저장')
  assert.deepEqual([f.c.plan.premise,f.c.plan.tone,f.c.plan.opening],['숲줄거리','잔잔함','항구에서'])
  await click('새로고침');await click('이어가기')
  assert.equal(all('button').some(b=>/다른 답변/.test(b.textContent)),false)
  assert.equal(f.c.rooms.group.messages[1].text,'숲답')
})

test('재검수 2·3 · 다른 룰의 판이 남아도 새 룰 시트가 열리고, 지운 친구 PC를 두 번 눌러 되돌린다',async t=>{
  const f=await screen(t)
  const {get,all,click,fill,answers,calls}=f
  fill(get('[data-sheet=name]'),'노을');fill(get('[data-sheet=job]'),'마법사')
  await click('초안 저장')
  fill(get('[data-sheet=name]'),'');fill(get('[data-sheet=job]'),'')
  await click('초안 저장')
  await click('캠페인·룰')
  fill(get('[data-rule=book]'),'simple@1')
  await click('이 룰로 변경')
  assert.ok(get('[data-sheet=observe]'))
  await click('내 시트')
  assert.ok(get('[data-sheet=observe]'))
  assert.match(get('.tt-versions').textContent,/던전월드 룰로 쓴 판이에요/)
  assert.equal(all('.tt-versions button').length,0)
  delete f.c.versions.sheet.list[0].build
  await click('새로고침');await click('이어가기');await click('내 시트')
  assert.match(get('.tt-versions').textContent,/어느 룰로 썼는지 기록이 없는 판이에요/)
  assert.equal(all('.tt-versions button').length,0)
  const pc={name:'별',job:'탐정',intro:'비 오는 날의 탐정',observe:'3',talk:'3',act:'3',reason:'해보고 싶어'}
  await click('친구 PC')
  answers.push(pc)
  await click('친구에게 작성 맡기기')
  answers.push({...pc,name:'달',reason:'이번엔 다르게'})
  await click('친구 PC 다시 받기')
  await click('친구 PC 지우기')
  await click('한 번 더 눌러 친구 PC 지우기')
  assert.ok(!f.c.friend)
  const used=calls.length
  assert.match(get('.tt-versions summary').textContent,/친구 PC 판 기록 · 2개/)
  const first=all('.tt-versions button').find(b=>b.textContent==='이 판 사용')
  first.click();await new Promise(r=>setImmediate(r))
  assert.ok(!f.c.friend)
  await click('한 번 더 눌러 이 판 사용')
  assert.equal(f.c.friend.name,'달')
  assert.match(get('section').textContent,/이번엔 다르게/)
  assert.equal(calls.length,used)
})

test('막힌 선택에서 룰북 해당 항목을 열고 돌아와도 입력과 접은 장이 그대로이며, 문제 칸으로 이동한다',async t=>{
  const f=await screen(t)
  const {get,all,click,fill}=f
  await click('내 시트')
  fill(get('[data-sheet=name]'),'그림자');fill(get('[data-sheet=job]'),'도적')
  fill(get('[data-sheet=race]'),'인간')
  const chapter=()=>all('.tt-chapter').find(d=>/시작 장비/.test(d.querySelector('summary').textContent))
  chapter().open=false
  chapter().dispatchEvent(new (get('[data-sheet=name]').ownerDocument.defaultView.Event)('toggle'))
  await click('룰북에서 독의 기술 찾기')
  assert.equal(get('input[type=search]').value,'독의 기술')
  assert.ok(all('.tt-book-hit').some(b=>/독의 기술/.test(b.textContent)))
  await click('내 시트로 돌아가기')
  assert.equal(get('[data-sheet=name]').value,'그림자')
  assert.equal(chapter().open,false)
  await click('문제 칸으로 이동')
  const active=get('[data-sheet=name]').ownerDocument.activeElement
  assert.ok(active.dataset.sheet||active.dataset.pick)
})

test('준비방에서 연 룰북은 준비방으로 돌아가고 입력이 그대로 남는다',async t=>{
  const {get,all,click,fill}=await screen(t)
  await click('내 시트')
  fill(get('[data-sheet=name]'),'그림자');fill(get('[data-sheet=job]'),'도적')
  fill(get('[data-sheet=race]'),'인간')
  await click('준비방에서 의논하기')
  fill(get('.tt-text'),'독을 뭘로 할까')
  await click('룰북에서 독의 기술 찾기')
  assert.equal(get('input[type=search]').value,'독의 기술')
  assert.ok(!all('button').some(b=>b.textContent==='내 시트로 돌아가기'))
  await click('준비방으로 돌아가기')
  assert.equal(get('.tt-text').value,'독을 뭘로 할까')
  assert.equal(get('[data-sheet=name]').value,'그림자')
  await click('룰북')
  assert.ok(all('button').some(b=>b.textContent==='내 시트로 돌아가기'))
})

test('반영 제안 검토 중 시트를 고치면 미리보기가 바로 바뀌고, 다른 방의 미저장 캠페인 편집이 있으면 변형 반영을 막는다',async t=>{
  const f=await screen(t)
  const {get,all,click,fill,answers}=f
  const preview=()=>get('.tt-preview').textContent
  const apply=()=>all('button').find(b=>b.textContent==='선택 반영 후 저장')
  fill(get('[data-sheet=name]'),'노을');fill(get('[data-sheet=job]'),'마법사');fill(get('[data-sheet=race]'),'인간')
  await click('초안 저장')
  await click('준비방')
  fill(get('.tt-text'),'성기사로 바꿀까')
  answers.push({text:'좋아'})
  await click('보내기')
  answers.push({summary:'직업 변경',changes:[
    {target:'sheet.job',value:'성기사',reason:'직업 변경'},
    {target:'option.dw.extra-hp@1',value:true,reason:'HP 합의'}]})
  await click('지금까지 대화 반영')
  assert.doesNotMatch(preview(),/이전 직업의 선택과 장비를 비워요/)
  // 같은 화면의 시트에서 선택을 채우면 지워질 내용이 미리보기에 바로 나온다.
  await click('빈 선택 채우기')
  assert.match(preview(),/이전 직업의 선택과 장비를 비워요/)
  fill(get('[data-sheet=intro]'),'겨울 마법사')
  assert.match(preview(),/화면에서 고친 다른 칸도 함께 저장해요 · .*공개 소개/)
  assert.equal(apply().disabled,false)

  // GM 방의 캠페인·룰에서 다른 변형을 저장하지 않고 돌아오면 변형 반영은 막힌다.
  await click('GM · 진행자')
  await click('캠페인·룰')
  const shared=get('input[value="dw.shared-job@1"]')
  shared.checked=true;shared.dispatchEvent(new (get('.tt-text').ownerDocument.defaultView.Event)('change',{bubbles:true}))
  await click('전체방')
  assert.match(preview(),/저장하지 않은 캠페인·룰 편집이 있어요/)
  assert.equal(apply().disabled,true)
  const box=all('.tt-reflection input[type=checkbox]').find(n=>n.value==='option.dw.extra-hp@1')
  box.checked=false;box.dispatchEvent(new (box.ownerDocument.defaultView.Event)('change'))
  assert.equal(apply().disabled,false)
  await click('선택 반영 후 저장')
  assert.equal(f.c.draft.job,'성기사')
  assert.deepEqual(f.c.build.options,[])
})
