import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../backend.js'
import {buildSheet,sheetKit} from '../rules.js'
import {previewReflection} from '../rooms.js'

const ruleId='dw.kr@1',formId='dw.playbook@2'
const jobs=['도적','드루이드','마법사','사냥꾼','사제','성기사','음유시인','전사']
const stats={str:16,dex:15,con:13,int:12,wis:9,cha:8}

function character(kit,job,race='인간'){
  const s=kit.read({name:job+' 리안',job,race,intro:'겨울을 기록한다.',secret:'개인단서_601',...stats})
  s.picks=kit.start.recommend(s)
  for(const g of kit.start.view(s).groups){
    if(g.text&&g.min>0)s.picks[g.key]=['직접 입력']
  }
  return s
}

// 실제 사용자 저장소, 카드, 모델을 대신하는 모의 호스트.
// 검수와 친구 작성의 마지막 요청 자료를 기록해 공통 지침 안의 목록과 구별한다.
async function table(){
  const kit=sheetKit(buildSheet(ruleId))
  const prompts=[],answers=[],replies=new Map()
  const cards=[{id:'gm',name:'진행자'},{id:'friend',name:'동료'}]
  let receive,storage,campaign,n=0
  start({
    userStorage:{exists:()=>!!storage,getJson:()=>structuredClone(storage),
      setJson:(_,value)=>{storage=structuredClone(value)}},
    chats:{get:()=>({character_id:'gm',metadata:{}})},
    personas:{getActive:()=>({id:'me',name:'나'})},
    characters:{get:id=>cards.find(c=>c.id===id),list:()=>cards},
    generate:{quiet:({messages})=>{
      prompts.push(structuredClone(messages))
      return JSON.stringify(answers.shift())
    }},
    onFrontendMessage:f=>{receive=f},registerInterceptor:()=>{},
    sendToFrontend:msg=>replies.set(msg.requestId,structuredClone(msg))
  })
  async function send(type,extra={}){
    const requestId='flow-'+(++n)
    await receive({type,requestId,chatId:'room',id:campaign?.id,rev:campaign?.rev,...extra},'owner','tab')
    const response=replies.get(requestId)
    assert.ok(response,type+' 응답 누락')
    if(response.ok&&response.list)campaign=response.list[0]
    return response
  }
  async function ok(type,extra={}){
    const r=await send(type,extra)
    assert.ok(r.ok,type+' '+r.error)
    return campaign
  }
  await ok('create',{ruleId,formId,title:'겨울의 기록',gm:'gm',player:'friend'})
  return {kit,ok,send,answers,prompts,latest:()=>JSON.parse(prompts.at(-1).at(-1).content)}
}

for(const [i,job] of jobs.entries()){
  test('던전월드 직업 시트 · '+job+' 제출, 보완, 재제출, 승인과 친구 PC 공개',async()=>{
    const f=await table()
    const sheet=character(f.kit,job)
    const selected=f.kit.start.view(sheet)
    const move=selected.moves[0].name,item=selected.items[0].name
    assert.ok(move&&item)
    const initial=await f.ok('submit',{sheet})
    assert.equal(initial.status,'제출')
    assert.deepEqual(initial.draft.picks,sheet.picks)
    f.answers.push({approve:false,comment:'검수전용_603'})
    const waiting=await f.ok('review')
    assert.equal(waiting.status,'보완 요청')
    const request=f.latest()
    assert.deepEqual(request.submitted.picks,sheet.picks)
    assert.equal(request.submitted.secret,sheet.secret)
    const labels=[move,item,...selected.automatic.map(o=>o.label),...selected.groups.flatMap(g=>g.labels)]
    for(const label of labels)assert.ok(JSON.stringify(request.starting).includes(label),'GM 검수 자료에서 빠진 항목 '+label)
    assert.equal(request.computed.find(row=>row.label==='장갑').value,selected.armor)
    assert.equal(request.computed.find(row=>row.label==='소지금').value,selected.coins+'닢')
    await f.ok('reply',{text:'개인반론_604'})
    const revised={...sheet,intro:'매년 겨울 나루에서 노래를 채록한다.'}
    const submitted=await f.ok('submit',{sheet:revised})
    assert.equal(submitted.status,'제출')
    assert.equal(submitted.version,2)
    assert.deepEqual(submitted.history[0].sheet.picks,sheet.picks)
    f.answers.push({approve:true,comment:'수정 확인'})
    await f.ok('review')
    assert.match(JSON.stringify(f.latest()),/개인반론_604/)
    const approved=await f.ok('open')
    assert.equal(approved.status,'승인')
    assert.deepEqual(approved.approved.picks,revised.picks)
    assert.equal(approved.preparation.version,2)
    assert.equal(approved.preparation.status,'승인')
    for(const label of [revised.name,revised.intro,...labels]){
      assert.ok(approved.preparation.summary.includes(label),'준비 기억에서 빠진 항목 '+label)
    }
    assert.doesNotMatch(approved.preparation.summary,/겨울을 기록한다|개인단서_601|검수전용_603|개인반론_604/)

    const friend=character(f.kit,jobs[(i+1)%jobs.length])
    f.answers.push({...friend,secret:'친구비밀_602',reason:'함께 기록하고 싶어.'})
    const done=await f.ok('friend')
    assert.equal(f.prompts.length,3)
    assert.doesNotMatch(JSON.stringify(f.prompts.at(-1)),/개인단서_601|검수전용_603|개인반론_604/)
    assert.deepEqual(f.latest().other.picks,revised.picks)
    assert.equal(done.friend.job,friend.job)
    assert.deepEqual(done.friend.picks,friend.picks)
    assert.ok(!Object.hasOwn(done.friend,'secret'))
    assert.doesNotMatch(JSON.stringify((await f.ok('open')).friend),/친구비밀_602/)
  })
}

test('인간 외의 직업별 종족 선택도 제출과 재조회 후 특전과 자동 주문이 이어진다',async()=>{
  const f=await table()
  const checked=new Set()
  for(const job of jobs){
    for(const race of f.kit.values('race',{job}).filter(r=>r!=='인간')){
      const sheet=character(f.kit,job,race)
      const expected=f.kit.start.view(sheet)
      await f.ok('submit',{sheet})
      const {draft,preparation}=await f.ok('open')
      assert.deepEqual(draft.picks,sheet.picks)
      assert.ok(preparation.summary.includes(expected.race),job+' / '+race)
      for(const spell of expected.automatic)assert.ok(preparation.summary.includes(spell.label))
      checked.add(race)
    }
  }
  assert.deepEqual([...checked].sort(),['드워프','엘프','하플링'])
  assert.equal(f.prompts.length,0)
})

test('빈 선택과 잘못된 선택은 제출을 막고 이전 승인 시트와 준비 기억을 보존한다',async()=>{
  const f=await table()
  const sheet=character(f.kit,'마법사','엘프')
  await f.ok('submit',{sheet})
  f.answers.push({approve:true,comment:'확인'})
  const approved=await f.ok('review')
  const {spellBook}=sheet.picks
  const outsideBook=f.kit.start.view(sheet).groups.find(g=>g.key==='spellBook')
    .options.find(o=>!spellBook.includes(o.id))
  assert.ok(outsideBook)
  for(const change of [
    {picks:{}},
    {picks:{...sheet.picks,spellBook:spellBook.slice(1)}},
    {picks:{...sheet.picks,spellBook:Array(3).fill(spellBook[0])}},
    {picks:{...sheet.picks,spellPrepared:[outsideBook.id]}},
    {picks:{...sheet.picks,spellPrepared:['허용되지않은주문']}},
    {picks:{...sheet.picks,spellPrepared:['detect']}}
  ]){
    const r=await f.send('submit',{sheet:{...sheet,...change}})
    assert.equal(r.ok,false)
    assert.ok(r.error)
  }
  assert.equal(f.prompts.length,1)
  assert.deepEqual(await f.ok('open'),approved)
})

test('직업 선택의 필수 문장은 미완성 초안으로만 남길 수 있다',async()=>{
  const f=await table()
  const sheet=character(f.kit,'사제','드워프')
  const prompt=f.kit.start.view(sheet).groups.find(g=>g.text&&g.min>0)
  assert.ok(prompt)
  const incomplete=structuredClone(sheet)
  delete incomplete.picks[prompt.key]
  const draft=await f.ok('save',{sheet:incomplete})
  assert.equal(draft.status,'작성 중')
  assert.equal((await f.send('submit')).ok,false)
  assert.deepEqual(await f.ok('open'),draft)
  const complete=await f.ok('submit',{sheet})
  assert.equal(complete.status,'제출')
  assert.deepEqual(complete.draft.picks[prompt.key],['직접 입력'])
  assert.equal(f.prompts.length,0)
})

test('작성방은 선택 이름을 보되 채택한 직업이 바뀔 때만 이전 선택을 해제한다',async()=>{
  const f=await table(),room='gm'
  const sheet=character(f.kit,'마법사')
  await f.ok('save',{sheet})
  f.answers.push({text:'다른 역할을 맡아 봐도 좋겠어.'})
  await f.ok('talk',{room,speaker:'gm',text:'도적으로 바꾸고 싶어.'})
  assert.doesNotMatch(JSON.stringify(f.latest()),/개인단서_601|spellBook/)
  f.answers.push({changes:[{target:'sheet.job',value:'도적',reason:'직업 변경을 요청했다.'}],summary:'도적으로 변경 희망'})
  const preview=await f.ok('reflect',{room,sheet})
  assert.deepEqual(preview.draft.picks,sheet.picks)
  assert.deepEqual(f.latest().current.starting,f.kit.start.lines(sheet))
  assert.doesNotMatch(JSON.stringify(f.latest()),/개인단서_601/)
  const adopted=await f.ok('applyReflection',{room,sheet,fields:['sheet.job']})
  assert.equal(adopted.draft.job,'도적')
  assert.equal(adopted.draft.secret,sheet.secret)
  assert.equal(adopted.draft.picks,undefined)
  assert.equal((await f.send('submit')).ok,false)
})

test('모임에는 룰 ID만 저장하고 자료는 현재 판에서 읽으며 초안의 임의 공개 키를 거절한다',async()=>{
  const a=buildSheet(ruleId,['dw.extra-hp@1'])
  assert.deepEqual(a,{ruleId,formId:'dw.playbook@2',options:['dw.extra-hp@1']})
  assert.ok(JSON.stringify(a).length<120)
  const kit=sheetKit(a),sheet=character(kit,'마법사')
  assert.ok(kit.start.lines(sheet).length)
  // 0.6.0 저장본은 전체 사본을 담았지만 ID만 다시 읽는다.
  const legacy={rule:{id:ruleId},form:{id:'dw.playbook@2'},patches:[{id:'dw.extra-hp@1'}],start:{moves:{}}}
  assert.deepEqual(sheetKit(legacy).derived(sheet),kit.derived(sheet))
  assert.equal(sheetKit({ruleId,formId:'dw.story@1',options:[]}).form.id,'dw.playbook@2')
  assert.throws(()=>sheetKit({ruleId,formId:'dw.story@9',options:[]}),/지원하지 않아요/)
  const f=await table()
  sheet.picks.secret=['비공개']
  assert.equal((await f.send('save',{sheet})).ok,false)
  assert.equal(f.prompts.length,0)
})

test('친구의 존재하지 않는 주문 선택은 재시도 후에도 자동 승인하지 않는다',async()=>{
  const f=await table()
  const before=await f.ok('open')
  const invalid=character(f.kit,'사제','드워프')
  invalid.picks.spellPrepared=['허용되지않은주문']
  const answer={...invalid,reason:'준비해 봤어.'}
  f.answers.push(answer,answer)
  assert.equal((await f.send('friend')).ok,false)
  assert.equal(f.prompts.length,2)
  assert.deepEqual(await f.ok('open'),before)
})

test('직업 변경 뒤 남은 선택, 중복 장비, 배열이 아닌 입력을 거절한다',async()=>{
  const f=await table()
  const sheet=character(f.kit,'전사')
  const draft=await f.ok('save',{sheet})
  for(const invalid of [
    {spellPrepared:['heal']},
    {gearExtra:[sheet.picks.gearExtra[0],sheet.picks.gearExtra[0]]},
    {gearExtra:'money'},
    {gearExtra:[{id:'money'}]}
  ]){
    const response=await f.send('submit',{sheet:{...sheet,picks:{...sheet.picks,...invalid}}})
    assert.equal(response.ok,false)
  }
  assert.deepEqual(await f.ok('open'),draft)
  assert.equal(f.prompts.length,0)
})

test('GM과 합의하지 않은 성기사 임무와 맹세는 친구 PC에 저장하지 않고 GM이 말하지 않은 단체방 구간에서도 반영하지 않는다',async()=>{
  const f=await table()
  const quest={quest:['active'],questPurpose:['defend'],questTarget:['수도원'],blessings:['lies'],vows:['truth']}
  const friend=character(f.kit,'성기사')
  Object.assign(friend.picks,quest)
  f.answers.push({...friend,reason:'수도원을 지키고 싶어.'})
  const done=await f.ok('friend')
  assert.equal(f.prompts.length,1)
  for(const key of Object.keys(quest))assert.ok(!Object.hasOwn(done.friend.picks,key),key+' 남음')
  assert.equal(f.kit.start.view(done.friend).issue,'')

  const mine=character(f.kit,'성기사')
  Object.assign(mine.picks,{quest:['active'],questPurpose:['defend'],questTarget:['수도원']})
  await f.ok('save',{sheet:mine})
  const vow={summary:'맹세 이야기',changes:[{target:'pick.vows',value:['truth'],reason:'진실을 맹세'}]}
  f.answers.push({text:'진실의 맹세가 어울려.'})
  await f.ok('talk',{room:'group',speaker:'friend',text:'맹세는 뭐가 좋을까?'})
  f.answers.push(vow,vow)
  assert.equal((await f.send('reflect',{room:'group',sheet:mine})).ok,false)
  assert.equal(JSON.parse(f.prompts.at(-1).findLast(m=>m.content.includes('"editable"')).content).editable.picks.vows,undefined)

  // GM이 보류만 한 구간: 근거 발언이 없으면 제안에서 빠지고 이름만 남는다.
  f.answers.push({text:'맹세는 아직 정하지 말고 다음에 정하자.'})
  await f.ok('talk',{room:'group',speaker:'gm',text:'맹세는 어떻게 할까요?'})
  f.answers.push(vow)
  let room=(await f.ok('reflect',{room:'group',sheet:mine})).rooms.group
  assert.equal(f.latest().editable.picks.vows.decidedBy,'gm')
  assert.deepEqual(room.proposal.changes,[])
  assert.deepEqual(room.proposal.held,['pick.vows'])
  // 요약이 확정처럼 적어도 반영 후 다음 요청에는 미결로 따로 간다.
  room=(await f.ok('applyReflection',{room:'group',sheet:mine,fields:[]})).rooms.group
  assert.deepEqual(room.notAdopted.map(x=>[x.label,x.why]),[['GM이 정한 맹세','GM이 정한 발언을 찾지 못해 제안에서 뺌']])
  f.answers.push({text:'맹세는 아직 정하지 말고 다음에 정하자.'})
  await f.ok('talk',{room:'group',speaker:'gm',text:'다시 묻지만 맹세는요?'})
  assert.deepEqual(f.latest().notAdopted,[{item:'GM이 정한 맹세',why:'GM이 정한 발언을 찾지 못해 제안에서 뺌'}])

  // 보류 발언을 근거로 인용해도 사용자가 따로 확인하지 않으면 반영되지 않는다.
  const quoted=quote=>({summary:'맹세 이야기',changes:[
    {target:'pick.vows',value:['truth'],reason:'진실을 맹세',quote},
    {target:'sheet.intro',value:'수도원을 지키는 성기사',reason:'임무와 연결'}]})
  f.answers.push(quoted('맹세는 아직 정하지 말고'))
  room=(await f.ok('reflect',{room:'group',sheet:mine})).rooms.group
  assert.equal(room.proposal.changes[0].quote,'맹세는 아직 정하지 말고')
  assert.deepEqual(room.proposal.changes[0].said,['맹세는 아직 정하지 말고 다음에 정하자.'])
  const refused=await f.send('applyReflection',{room:'group',sheet:mine,fields:['pick.vows','sheet.intro']})
  assert.match(refused.error,/GM 발언을 보고 따로 확인/)
  const kept=await f.ok('applyReflection',{room:'group',sheet:mine,fields:['sheet.intro']})
  assert.equal(kept.draft.intro,'수도원을 지키는 성기사')
  assert.ok(!kept.draft.picks.vows)
  // 반영하지 않은 맹세는 다음 요청에 미결로 따로 간다.
  f.answers.push({text:'좋아.'})
  await f.ok('talk',{room:'group',speaker:'friend',text:'다음은?'})
  assert.deepEqual(f.latest().notAdopted,[{item:'GM이 정한 맹세',why:'사용자가 반영하지 않음'}])

  // GM이 직접 정하고 사용자가 확인하면 반영되고 재조회 후에도 남는다.
  f.answers.push({text:'그대의 맹세는 진실이다.'})
  await f.ok('talk',{room:'group',speaker:'gm',text:'이제 정해 주세요.'})
  f.answers.push({summary:'맹세 확정',changes:[{target:'pick.vows',value:['truth'],reason:'GM이 정함',quote:'그대의 맹세는 진실이다.'}]})
  await f.ok('reflect',{room:'group',sheet:kept.draft})
  await f.ok('applyReflection',{room:'group',sheet:kept.draft,fields:['pick.vows'],confirmed:['pick.vows']})
  assert.deepEqual((await f.ok('open')).draft.picks.vows,['truth'])
})

test('근거 인용이 없는 이전 버전의 맹세 제안은 그 항목만 막고 다른 항목은 반영할 수 있다',()=>{
  const kit=sheetKit(buildSheet(ruleId))
  const sheet=kit.read({name:'빛',job:'성기사',race:'인간',alignment:'선',picks:{quest:['active'],questPurpose:['defend'],questTarget:['수도원']}})
  const c={build:buildSheet(ruleId),locks:[],plan:{},history:[]}
  const proposal={format:2,summary:'',from:0,to:1,base:{'pick.vows':undefined,'sheet.intro':''},changes:[
    {target:'pick.vows',value:['truth'],reason:'친구 추천'},{target:'sheet.intro',value:'수도원 기사',reason:'임무'}]}
  assert.match(previewReflection(c,kit,sheet,proposal,['pick.vows','sheet.intro'],['pick.vows']).error,/근거가 없는 이전 제안/)
  assert.equal(previewReflection(c,kit,sheet,proposal,['sheet.intro']).error,'')
})

test('제안 뒤 직업이나 임무가 바뀌면 그 선택 제안만 막고, 미리보기와 다른 반영은 거절한다',async()=>{
  const f=await table()
  // 음유시인 기준 추가 물품 제안 뒤 전사로 바꾸면 같은 ID라도 막힌다.
  const bard=f.kit.read({name:'노래',job:'음유시인',race:'인간',alignment:'선',...stats})
  await f.ok('save',{sheet:bard})
  f.answers.push({text:'돈을 챙겨.'})
  await f.ok('talk',{room:'gm',speaker:'gm',text:'추가 물품은?'})
  f.answers.push({summary:'물품',changes:[{target:'pick.gearExtra',value:['money'],reason:'돈'},{target:'sheet.intro',value:'떠돌이 가수',reason:'소개'}]})
  await f.ok('reflect',{room:'gm',sheet:bard})
  const fighter={...bard,job:'전사'}
  const moved=await f.send('applyReflection',{room:'gm',sheet:fighter,fields:['pick.gearExtra','sheet.intro']})
  assert.match(moved.error,/직업이나 앞선 선택이 바뀌었어요/)
  const intro=await f.ok('applyReflection',{room:'gm',sheet:fighter,fields:['sheet.intro']})
  assert.equal(intro.draft.job,'전사')
  assert.equal(intro.draft.intro,'떠돌이 가수')
  assert.ok(!intro.draft.picks?.gearExtra)

  // 맹세 제안 뒤 임무 대상이 바뀌면 확인해도 막힌다. GM의 긴 발언 전체 인용도 받는다.
  const paladin=f.kit.read({name:'빛',job:'성기사',race:'인간',alignment:'선',...stats,
    picks:{quest:['active'],questPurpose:['defend'],questTarget:['수도원']}})
  await f.ok('save',{sheet:paladin})
  const long='수도원을 지키는 동안 '+'거짓 없이 '.repeat(60)+'그대의 맹세는 진실이다.'
  f.answers.push({text:long})
  await f.ok('talk',{room:'gm',speaker:'gm',text:'맹세를 정해 주세요.'})
  f.answers.push({summary:'진실의 맹세로 확정했다.',changes:[{target:'pick.vows',value:['truth'],reason:'GM',quote:long}]})
  const room=(await f.ok('reflect',{room:'gm',sheet:paladin})).rooms.gm
  assert.deepEqual(room.proposal.changes[0].said,[long])
  const lighthouse={...paladin,picks:{...paladin.picks,questTarget:['등대']}}
  const refused=await f.send('applyReflection',{room:'gm',sheet:lighthouse,fields:['pick.vows'],confirmed:['pick.vows']})
  assert.match(refused.error,/직업이나 앞선 선택이 바뀌었어요/)
  const seen=await f.send('applyReflection',{room:'gm',sheet:paladin,fields:['pick.vows'],confirmed:['pick.vows'],seen:'예전 미리보기'})
  assert.match(seen.error,/미리보기 이후 바뀐 내용/)
  await f.ok('applyReflection',{room:'gm',sheet:paladin,fields:['pick.vows'],confirmed:['pick.vows']})
  assert.deepEqual((await f.ok('open')).draft.picks.vows,['truth'])
})
