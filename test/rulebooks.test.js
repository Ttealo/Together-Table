import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSheet,sheetKit,normalizeBuild} from '../rules.js'
import {start} from '../backend.js'

const dw='dw.kr@1'
const shared='dw.shared-job@1', hp='dw.extra-hp@1'
const raw={
  name:'노을',job:'마법사',intro:'편지를 모으는 여행자',race:'인간',alignment:'중립',
  str:8,dex:12,con:9,int:16,wis:15,cha:13,secret:'미공개_914',look:'강마을 출신'
}
const simple={name:'해질녘',job:'기자',intro:'항구를 취재한다',observe:3,talk:4,act:2,secret:'미공개_074'}
const values=(kit,sheet)=>kit.derived(sheet).slice(0,3).map(row=>row.value)
// 시작 선택까지 채운 제출 가능한 던전월드 시트
function complete(kit,base){
  const s=kit.read(base)
  s.picks=kit.start.recommend(s)
  for(const g of kit.start.view(s).groups)if(g.text&&g.min>0)s.picks[g.key]=['직접 입력']
  return s
}
const dwKit=sheetKit(buildSheet(dw))
const hero=complete(dwKit,raw)
const companion={...dwKit.visible(complete(dwKit,{...raw,name:'아침',job:'사냥꾼',race:'엘프',intro:'잃어버린 길을 찾는다',secret:''})),reason:'먼 곳을 좋아해'}

test('모임에는 룰·양식·변형 ID만 저장하고 같은 변형은 순서와 무관하게 같은 판이 된다',()=>{
  const a=buildSheet(dw,[shared,hp]),b=buildSheet(dw,[hp,shared])
  assert.deepEqual(a,b)
  assert.deepEqual(a,{ruleId:dw,formId:'dw.playbook@2',options:[shared,hp]})
  assert.deepEqual(buildSheet(),{ruleId:'simple@1',formId:'simple.pc@1',options:[]})
  const kit=sheetKit(a),s=complete(kit,raw)
  kit.validate(s,[s])
  assert.deepEqual(values(kit,s),[15,6,'d4'])
  assert.match(kit.summary,/같은 직업 허용/)
  assert.doesNotMatch(kit.summary,/직업 중복 불가/)
  const plain=sheetKit(buildSheet(dw))
  assert.throws(()=>plain.validate(s,[s]),/중복/)
  assert.deepEqual(values(plain,s),[13,6,'d4'])
  // 변형은 모임별 사본에만 적용된다.
  assert.deepEqual(sheetKit(buildSheet(dw)).rule.unique,['job'])
})

test('미등록 판본·다른 룰의 변형·중복 변형을 거절하고 옛 전체 사본은 ID로 읽는다',()=>{
  for(const args of [['dw.kr@404'],['simple@1',[shared]],[dw,[hp,hp]],[dw,['dw.custom@9']],[dw,[{id:shared}]]])
    assert.throws(()=>buildSheet(...args))
  assert.deepEqual(normalizeBuild({rule:{id:dw,name:'x'},form:{id:'dw.playbook@2'},patches:[{id:hp,path:['x']}],start:{}}),
    {ruleId:dw,formId:'dw.playbook@2',options:[hp]})
  assert.deepEqual(normalizeBuild(undefined),buildSheet())
  for(const stored of [{ruleId:dw,formId:'dw.pc@1',options:[]},{ruleId:'x@1',formId:'simple.pc@1',options:[]},
    {ruleId:'simple@1',formId:'simple.pc@1',options:[hp]}])assert.throws(()=>sheetKit(stored))
})

test('던전월드 수치 여섯 개를 각각 한 번만 배정하고 원점과 수정치를 구분한다',()=>{
  const kit=dwKit
  const normalized=kit.read({...raw,hp:800,load:300,observe:4})
  assert.equal(normalized.str,'8')
  assert.ok(!('hp' in normalized||'load' in normalized||'observe' in normalized))
  assert.deepEqual([3,4,5,6,8,9,12,13,15,16,17,18].map(kit.modifier),[-3,-2,-2,-1,-1,0,0,1,1,2,2,3])
  assert.deepEqual(values(kit,kit.read({})),['–','–','–'])
  assert.deepEqual(values(kit,kit.read({job:'마법사',con:9})),[13,'–','d4'])
  for(const patch of [{str:9},{wis:14,cha:14},{int:''},{con:'09'},{dex:'12.5'}]){
    assert.throws(()=>kit.validate({...hero,...kit.read({...raw,...patch}),picks:hero.picks}))
  }
  assert.throws(()=>kit.read({...raw,con:9.5}))
  assert.throws(()=>kit.read({...raw,name:'가'.repeat(601)}))
})

test('직업 8종의 파생값, 종족·가치관 조건, 가치관 미공개를 검사한다',()=>{
  const kit=dwKit
  const expected={
    도적:[15,8,'d8'],드루이드:[15,5,'d6'],마법사:[13,6,'d4'],사냥꾼:[17,10,'d8'],
    사제:[17,9,'d6'],성기사:[19,11,'d10'],음유시인:[15,8,'d6'],전사:[19,11,'d10']
  }
  assert.deepEqual(kit.values('job').sort(),Object.keys(expected).sort())
  for(const [job,result] of Object.entries(expected)){
    const sheet=complete(kit,{...raw,job,alignment:''})
    kit.validate(sheet)
    assert.deepEqual(values(kit,sheet),result,job)
  }
  assert.deepEqual(kit.values('race',{job:'성기사'}),['인간'])
  kit.validate(complete(kit,{...raw,job:'성기사',alignment:'질서'}))
  for(const patch of [{job:'탐정'},{race:''},{race:'드워프'},{alignment:'질서'}]){
    assert.throws(()=>kit.validate({...kit.read({...raw,...patch}),picks:hero.picks}))
  }
})

// 실제 프리셋·사용자 저장소·모델이 없는 가짜 호스트다. 옛 데이터도 메모리에서만 만든다.
function host(){
  const files=new Map(),prompts=[],answers=[],results=new Map()
  const cards=[{id:'gm',name:'진행자'},{id:'friend',name:'친구'}]
  let receive,n=0
  start({
    userStorage:{
      exists:(p,u)=>files.has(u+p),
      getJson:(p,o)=>structuredClone(files.get(o.userId+p)),
      setJson:(p,v,o)=>files.set(o.userId+p,structuredClone(v))
    },
    chats:{get:()=>({character_id:'gm',metadata:{}})},
    personas:{getActive:()=>({id:'me',name:'나'})},
    characters:{get:id=>cards.find(c=>c.id===id),list:()=>({data:cards,total:cards.length})},
    generate:{quiet:({messages})=>{
      prompts.push(structuredClone(messages))
      return JSON.stringify(answers.shift())
    }},
    registerInterceptor:()=>{},onFrontendMessage:f=>{receive=f},
    sendToFrontend:r=>results.set(r.requestId,structuredClone(r))
  })
  async function send(c,type,extra={}){
    const requestId='req'+(++n)
    await receive({type,chatId:'room',requestId,id:c?.id,rev:c?.rev,...extra},'owner','tab')
    const r=results.get(requestId)
    assert.ok(r,'응답 누락 '+type)
    return r
  }
  async function ok(c,type,extra={}){
    const r=await send(c,type,extra)
    assert.ok(r.ok,type+' '+r.error)
    return c?r.list.find(row=>row.id===c.id):r.list[0]
  }
  const create=opts=>ok(null,'create',{gm:'gm',player:'friend',title:'모험',...opts})
  return {create,send,ok,prompts,answers,stored:()=>[...files.values()][0].list[0]}
}

test('지원하지 않는 판본이 있어도 다른 모임의 조회와 저장이 가능하다',async()=>{
  const f=host()
  const old=await f.create()
  const missing=await f.create({ruleId:dw})
  f.stored().build={ruleId:dw,formId:'dw.story@1',options:[]}
  const opened=await f.send(old,'open')
  assert.equal(opened.list.find(c=>c.id===missing.id).unavailable,true)
  assert.equal((await f.send(missing,'save',{sheet:hero})).ok,false)
  assert.equal((await f.ok(old,'save',{sheet:simple})).draft.name,simple.name)
  assert.equal(f.stored().build.formId,'dw.story@1')
})

test('0.6.0 모임의 전체 사본은 다음 저장 때 ID만 남기고 승인판과 계산은 그대로다',async()=>{
  const f=host()
  let c=await f.create({ruleId:dw,changes:[hp]})
  c=await f.ok(c,'submit',{sheet:hero})
  f.stored().build={rule:{id:dw,derived:[{bonus:999}]},form:{id:'dw.playbook@2',name:'예전 제목'},patches:[{id:hp}],start:{moves:{}}}
  f.stored().settingsVersion=3
  f.stored().rooms={gm:{messages:[{role:'me',text:'안녕'},{role:'gm',text:'반가워'}],cursor:2,summary:'인사',
    plan:{cursor:0,summary:'캠페인 미정',proposal:{changes:[]}},proposal:{changes:[{field:'intro'}]},accepted:{}}}
  c=await f.ok(c,'open')
  assert.deepEqual(c.build,buildSheet(dw,[hp]))
  assert.equal(c.rooms.gm.cursor,0)
  assert.equal(c.rooms.gm.proposal,undefined)
  assert.match(c.rooms.gm.summary,/캠페인 미정/)
  f.answers.push({approve:true,comment:'확인했어'})
  c=await f.ok(c,'review')
  const stored=f.stored()
  assert.deepEqual(stored.build,buildSheet(dw,[hp]))
  assert.equal(stored.settingsVersion,undefined)
  assert.ok(JSON.stringify(stored).length<12000)
  const info=JSON.parse(f.prompts[0].at(-1).content)
  assert.deepEqual(info.computed.slice(0,3).map(row=>row.value),[15,6,'d4'])
  assert.equal(info.submitted.secret,hero.secret)
})

test('저장된 판본이 없는 옛 모임은 간편 양식을 유지하고 옛 제출판도 검수 가능하다',async()=>{
  const f=host()
  let c=await f.create()
  assert.deepEqual(c.build,buildSheet())
  c=await f.ok(c,'submit',{sheet:simple})
  delete f.stored().build
  c=await f.ok(c,'open')
  assert.deepEqual(c.build,buildSheet())
  f.answers.push({approve:true,comment:'좋아'})
  c=await f.ok(c,'review')
  assert.equal(c.approved.observe,'3')
  assert.equal(c.approved.secret,simple.secret)
  assert.doesNotMatch(JSON.stringify(f.prompts),/던전월드|공개할 가치관/)
  assert.equal((await f.send(c,'submit',{sheet:{...simple,act:5}})).ok,false)
  assert.equal((await f.send(c,'submit',{sheet:hero})).ok,false)
})

test('요청으로 넘긴 임의의 판본·계산식은 무시하고 저장된 ID의 규칙을 쓴다',async()=>{
  const f=host()
  let c=await f.create({ruleId:dw,changes:[hp]})
  const original=structuredClone(f.stored().build)
  const bad=await f.send(c,'submit',{sheet:simple,build:buildSheet(),ruleId:'simple@1'})
  assert.equal(bad.ok,false)
  c=await f.ok(c,'submit',{sheet:{...hero,hp:800},build:buildSheet()})
  assert.ok(!('hp' in c.draft))
  assert.deepEqual(c.build,original)
})

test('잘못된 변형의 모임 생성과 불완전한 던전월드 제출을 거절하고 초안은 유지한다',async()=>{
  const f=host()
  for(const patch of [{ruleId:'dw.kr@404'},{changes:['wrong']}]){
    const r=await f.send(null,'create',{title:'잘못된 조합',gm:'gm',player:'friend',ruleId:dw,...patch})
    assert.equal(r.ok,false)
  }
  assert.deepEqual((await f.send(null,'open')).list,[])
  let c=await f.create({ruleId:dw})
  c=await f.ok(c,'save',{sheet:{...hero,con:''}})
  assert.equal(c.status,'작성 중')
  assert.equal((await f.send(c,'submit')).ok,false)
  assert.deepEqual(await f.ok(c,'open'),c)
  assert.equal(f.prompts.length,0)
  c=await f.ok(c,'submit',{sheet:hero})
  assert.equal(c.status,'제출')
  assert.doesNotMatch(JSON.stringify(c.preparation),/미공개_914/)
})

test('같은 채팅의 두 모임에서 검수·친구 작성은 해당 룰, 승인된 공개 범위만 사용한다',async()=>{
  const f=host()
  let a=await f.create({title:'간편판_104'})
  let b=await f.create({title:'모험판_207',ruleId:dw,changes:[hp]})
  a=await f.ok(a,'submit',{sheet:simple})
  b=await f.ok(b,'submit',{sheet:hero})
  f.answers.push({approve:true,comment:'단독검수_253'},{approve:true,comment:'진행자메모_754'},
    {...simple,secret:'',name:'저녁',reason:'취재가 좋아'},companion)
  a=await f.ok(a,'review')
  b=await f.ok(b,'review')
  a=await f.ok(a,'friend')
  b=await f.ok(b,'friend')
  assert.equal(f.prompts.length,4)
  for(const i of [0,2]){
    const input=JSON.stringify(f.prompts[i])
    assert.match(input,/간편판_104/)
    assert.match(input,/간편 룰/)
    assert.doesNotMatch(input,/던전월드|모험판_207|미공개_914|사냥꾼/)
  }
  for(const i of [1,3]){
    const input=JSON.stringify(f.prompts[i])
    assert.match(input,/모험판_207/)
    assert.match(input,/던전월드/)
    assert.match(input,/최대 HP에 2 추가/)
    assert.doesNotMatch(input,/간편판_104|미공개_074|observe|합계 9|간편 시트/)
  }
  for(const i of [2,3])assert.doesNotMatch(JSON.stringify(f.prompts[i]),/미공개_|단독검수_|진행자메모_|"secret"/)
  assert.equal(a.friend.job,'기자')
  assert.equal(b.friend.job,'사냥꾼')
  assert.ok(!a.friend.secret&&!b.friend.secret)
  assert.deepEqual(JSON.parse(f.prompts[3].at(-1).content).unavailable.job,[hero.job])
  // 친구 작성 자료에서 이미 고른 직업의 선택 목록은 뺀다.
  assert.ok(!f.prompts[3][0].content.includes('"마법사":{"groups"'))
})

test('승인본과 새 제출본의 직업 모두 친구에게 예약되며 미승인 초안의 내용은 공개되지 않는다',async()=>{
  const f=host()
  let c=await f.create({ruleId:dw})
  c=await f.ok(c,'submit',{sheet:hero})
  f.answers.push({approve:true,comment:'승인'})
  c=await f.ok(c,'review')
  const newer=complete(dwKit,{...raw,job:'전사',intro:'아직비공개_325'})
  c=await f.ok(c,'submit',{sheet:newer})
  f.answers.push({...dwKit.visible(hero),secret:'',reason:'중복1'},{...dwKit.visible(newer),secret:'',reason:'중복2'})
  assert.equal((await f.send(c,'friend')).ok,false)
  assert.equal(f.prompts.length,3)
  assert.deepEqual(await f.ok(c,'open'),c)
  const request=JSON.parse(f.prompts[1].at(-1).content)
  assert.deepEqual(request.unavailable.job,[hero.job,newer.job])
  assert.equal(request.other.intro,hero.intro)
  assert.doesNotMatch(JSON.stringify(request),/아직비공개_325|미공개_914/)
  f.answers.push(companion)
  c=await f.ok(c,'friend')
  assert.equal(c.friend.job,companion.job)
})

test('친구가 선점한 직업은 기본판 제출에서 거절하고 같은 직업 허용 변형에서는 GM이 승인할 수 있다',async()=>{
  const f=host()
  for(const allow of [false,true]){
    let c=await f.create({ruleId:dw,changes:allow?[shared]:[]})
    f.answers.push({...dwKit.visible(hero),secret:'',name:'강',reason:'마법이 좋아'})
    c=await f.ok(c,'friend')
    if(!allow){
      assert.equal((await f.send(c,'submit',{sheet:hero})).ok,false)
      assert.equal((await f.ok(c,'open')).status,'작성 중')
    }else{
      c=await f.ok(c,'submit',{sheet:hero})
      f.answers.push({approve:true,comment:'확인했어'})
      c=await f.ok(c,'review')
      assert.equal(c.approved.job,c.friend.job)
      const system=f.prompts.at(-1)[0].content
      assert.match(system,/같은 직업 허용/)
      assert.doesNotMatch(system,/직업 중복 불가/)
    }
  }
})
