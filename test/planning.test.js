import test from 'node:test'
import assert from 'node:assert/strict'
import {planningAction,canChangeRules} from '../planning.js'
import {buildSheet,sheetKit} from '../rules.js'

const extra='dw.extra-hp@1',shared='dw.shared-job@1'
const change=(field,value)=>({field,value,reason:'합의한 안'})
const draft={premise:'성문이 열리지 않는다',tone:'긴장감',opening:'새벽의 성문',agreements:''}
function planningFixture(){
  const messages=Array.from({length:22},(_,i)=>({role:i%2?'helper':'me',text:'도우미 대화 '+i}))
  const c={
    me:{name:'나'},gm:{name:'진행자'},player:{name:'친구'},status:'작성 중',version:1,history:[],
    build:buildSheet('dw.kr@1','dw.story@1',[extra]),rules:'원래 제작 조건',
    draft:{job:'도적',con:'12',secret:'시트 비밀'},plan:{...draft},
    rooms:{
      helper:{messages,cursor:2,summary:'시트 관련 정리',proposal:{from:2,to:4}},
      gm:{messages:[{role:'gm',text:'비공개 대화'}],plan:{cursor:1,summary:'비공개 요약'}}
    }
  }
  const calls=[],answers=[]
  const model=async(task,actor,latest,parse)=>{
    assert.equal(task,'plan')
    assert.equal(actor,null)
    calls.push(structuredClone(latest))
    return parse(answers.shift())
  }
  const send=(type,args={})=>planningAction(c,{type,room:'helper',...args},model,sheetKit(c.build))
  const reflect=changes=>{
    answers.push({changes,summary:'장르와 변형을 의논했다.'})
    return send('planReflect')
  }
  return {c,r:c.rooms.helper,send,reflect,calls}
}

test('캠페인 정리는 대화 20개 단위로 시트·다른 방과 분리하고 선택된 항목만 반영한다',async()=>{
  const {c,r,send,reflect,calls}=planningFixture()
  const before=structuredClone(c)
  assert.equal(await reflect([change('tone','미스터리'),change('opening','보류할 도입'),change(extra,false),change(shared,true)]),false)
  assert.deepEqual(c.plan,before.plan)
  assert.deepEqual(c.build,before.build)
  assert.deepEqual(calls[0].messages,r.messages.slice(0,20))
  assert.deepEqual(calls[0].plan,before.plan)
  assert.deepEqual(calls[0].houseOptions.map(x=>[x.id,x.enabled]),[[shared,false],[extra,true]])
  assert.doesNotMatch(JSON.stringify(calls[0]),/비공개|시트 비밀|시트 관련 정리/)
  await assert.rejects(send('planApply',{fields:['tone','tone']}))
  await assert.rejects(send('planApply',{fields:['premise']}))
  assert.equal(await send('planApply',{fields:['tone',extra,shared]}),true)
  assert.deepEqual(c.build,buildSheet('dw.kr@1','dw.story@1',[shared]))
  assert.deepEqual(c.plan,{...draft,tone:'미스터리'})
  assert.equal(c.rules,before.rules)
  assert.deepEqual(c.draft,before.draft)
  assert.deepEqual(c.rooms.gm,before.rooms.gm)
  assert.deepEqual(r.proposal,before.rooms.helper.proposal)
  assert.equal(r.cursor,2)
  assert.equal(r.plan.cursor,20)
  assert.deepEqual(r.plan.deferred,['opening'])
  assert.equal(r.plan.proposal,undefined)
  await assert.rejects(send('planApply',{fields:['tone']}))
  await reflect([])
  assert.deepEqual(calls[1].messages,r.messages.slice(20))
  assert.equal(calls[1].summary,r.plan.summary)
  assert.equal(await send('planApply',{fields:[]}),false)
  await assert.rejects(send('planReflect'))
  assert.equal(calls.length,2)
})

test('직접 저장은 문장과 허용된 변형만 바꾸며 지원하지 않는 조합은 통째로 거절한다',async()=>{
  const {c,send}=planningFixture()
  const before=structuredClone(c)
  for(const args of [
    {plan:{secret:'감춤'}},{plan:{tone:'x'.repeat(1201)}},{plan:{tone:42}},
    {plan:{tone:'바꿔'},changes:['unknown']},{plan:{},changes:[extra,extra]},
    {plan:{},changes:[{id:extra}]}
  ])await assert.rejects(send('editPlan',args))
  assert.deepEqual(c,before)
  assert.equal(await send('editPlan',{plan:draft,changes:[extra]}),false)
  assert.equal(await send('editPlan',{plan:{opening:'',agreements:'말로 한 합의'}}),true)
  assert.deepEqual(c.build,before.build)
  assert.equal(c.plan.opening,'')
  assert.equal(c.plan.premise,draft.premise)
  assert.equal(await send('editPlan',{plan:{},changes:[]}),true)
  assert.deepEqual(c.build,buildSheet('dw.kr@1','dw.story@1'))
})

test('잘못된 모델 출력과 다른 방 요청은 읽기 위치나 문서를 바꾸지 않는다',async()=>{
  const {c,r,send,reflect,calls}=planningFixture()
  const before=structuredClone(c)
  await assert.rejects(send('planReflect',{room:'stranger'}))
  assert.equal(calls.length,0)
  for(const changes of [
    [change('job','마법사')],[change('tone','긴장'),change('tone','불안')],
    [change('tone','')],[change('rules','교체')],[change(extra,'true')],[change('unknown',true)],
    [{...change('tone','긴장'),path:'secret'}]
  ])await assert.rejects(reflect(changes))
  assert.deepEqual(c,before)
  assert.equal(r.plan,undefined)
})

test('지침·기준 문서·적용판이 바뀌면 제안을 다시 받아야 하며 버려도 커서는 유지된다',async()=>{
  for(const mutate of [
    c=>c.settingsVersion=1,c=>c.planVersion=1,c=>c.plan.tone='밝게',
    c=>c.build=buildSheet('dw.kr@1','dw.story@1')
  ]){
    const {c,r,send,reflect,calls}=planningFixture()
    await reflect([change('tone','후보')])
    mutate(c)
    await assert.rejects(send('planApply',{fields:['tone']}))
    assert.notEqual(c.plan.tone,'후보')
    assert.equal(await send('planDiscard'),false)
    assert.equal(r.plan.cursor,0)
    await reflect([])
    assert.deepEqual(calls[1].messages,calls[0].messages)
  }
})

test('시트 첫 제출 이후·친구 확정·보존판 불일치 시 적용 직전에도 변형은 잠그고 본문 편집은 유지한다',async()=>{
  for(const mutate of [
    c=>c.status='제출',c=>c.status='보완 요청',c=>c.approved={name:'승인'},
    c=>c.version++,c=>c.history.push({status:'제출'}),c=>c.friend={name:'동료'},
    c=>c.build.form.name='보존한 양식',c=>c.build.rule.name='보존한 룰',
    c=>c.build.patches[0].label='과거 변형'
  ]){
    const {c,send,reflect,calls}=planningFixture()
    assert.equal(canChangeRules(c),true)
    await reflect([change(extra,false),change('tone','제안')])
    mutate(c)
    assert.equal(canChangeRules(c),false)
    const original=structuredClone(c.build)
    await assert.rejects(send('planApply',{fields:['tone',extra]}))
    await assert.rejects(send('editPlan',{plan:{tone:'새 설정'},changes:[]}))
    assert.equal(c.plan.tone,draft.tone)
    await send('planDiscard')
    await assert.rejects(reflect([change(shared,true)]))
    assert.deepEqual(calls.at(-1).houseOptions,[])
    assert.equal(await send('editPlan',{plan:{tone:'새 설정'},changes:[extra]}),true)
    assert.deepEqual(c.build,original)
  }
})
