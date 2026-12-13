import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSheet,sheetKit} from '../rules.js'
import {start} from '../backend.js'

const dw='dw.kr@1', basic='dw.pc@1', story='dw.story@1'
const shared='dw.shared-job@1', hp='dw.extra-hp@1'
const hero={
  name:'노을',job:'마법사',intro:'편지를 모으는 여행자',race:'인간',alignment:'중립',
  str:8,dex:12,con:9,int:16,wis:15,cha:13,secret:'미공개_914',
  hometown:'강마을',habit:'이름을 두 번 부른다'
}
const companion={...hero,name:'아침',job:'사냥꾼',intro:'잃어버린 길을 찾는다',reason:'먼 곳을 좋아해'}
const simple={name:'해질녘',job:'기자',intro:'항구를 취재한다',observe:3,talk:4,act:2,secret:'미공개_074'}
const values=(kit,sheet)=>kit.derived(sheet).map(row=>row.value)

test('같은 룰에 다른 양식을 결합해도 판정 조건은 유지하고 각 판의 설정은 독립적이다',()=>{
  const a=buildSheet(dw),b=buildSheet(dw,story)
  assert.equal(a.form.id,basic)
  assert.deepEqual(a.rule,b.rule)
  assert.ok(!('habit' in sheetKit(a).read(hero)))
  assert.equal(sheetKit(b).read(hero).habit,hero.habit)
  assert.ok(!('hometown' in sheetKit(a).writable))
  assert.ok('hometown' in sheetKit(b).writable)
  assert.ok(!('secret' in sheetKit(b).writable))
  a.rule.choices.rows[0].race.length=0
  a.form.fields[0].label='임시'
  assert.deepEqual(b,buildSheet(dw,story))
  assert.notEqual(buildSheet(dw).form.fields[0].label,'임시')
})

test('직업이나 능력치가 없는 독립 양식도 같은 편집·공개·검사 계약을 쓴다',()=>{
  const kit=sheetKit({
    rule:{method:'free@1',family:'diary',name:'편지',required:['name','promise'],unique:[]},
    form:{family:'diary',name:'수첩',fields:[
      {key:'name',label:'이름'},{key:'promise',label:'약속',assist:true},{key:'sealed',label:'속마음',audience:'gm'}
    ]},patches:[]
  })
  const s=kit.read({name:'민',promise:'편지를 부친다',sealed:'개인적 사정',job:'전사',con:18})
  assert.deepEqual(kit.visible(s),{name:'민',promise:'편지를 부친다'})
  assert.equal(kit.scores.progress(s),'')
  assert.deepEqual(kit.derived(s),[])
  assert.doesNotMatch(kit.guidance('friend'),/sealed|직업|job|관찰|HP/)
  assert.throws(()=>kit.validate({...s,promise:''}))
  kit.validate(s)
})

test('다른 계열의 양식과 미등록 판본·변형·중복 변형을 거절한다',()=>{
  for(const args of [
    ['dw.kr@404'],[dw,'simple.pc@1'],['simple@1',story],[dw,'dw.pc@404'],
    ['simple@1',undefined,[shared]],[dw,basic,[hp,hp]],[dw,basic,['dw.custom@9']],
    [dw,basic,[{id:shared,path:['unique'],value:[]}]]
  ])assert.throws(()=>buildSheet(...args))
  for(const alter of [
    b=>{b.rule.method='scores@99'},
    b=>{b.form.family='simple'},
    b=>{b.form.fields=b.form.fields.filter(f=>f.key!=='con')},
    b=>b.form.fields.push({...b.form.fields[0]})
  ]){
    const b=buildSheet(dw)
    alter(b)
    assert.throws(()=>sheetKit(b))
  }
})

test('등록한 두 변형을 순서에 무관하게 적용하고 원래 판의 직업 제한과 HP를 보존한다',()=>{
  for(const ids of [[shared,hp],[hp,shared]]){
    const b=buildSheet(dw,story,ids)
    const kit=sheetKit(JSON.parse(JSON.stringify(b)))
    assert.deepEqual(b.patches.map(p=>p.id),ids)
    const s=kit.read(hero)
    kit.validate(s,[s])
    assert.deepEqual(values(kit,s),[15,6,'d4'])
    assert.match(kit.summary,/같은 직업 허용/)
    assert.doesNotMatch(kit.summary,/직업 중복 불가/)
  }
  const plain=sheetKit(buildSheet(dw))
  const s=plain.read(hero)
  assert.throws(()=>plain.validate(s,[s]),/중복/)
  assert.deepEqual(values(plain,s),[13,6,'d4'])
})

test('던전월드 수치 여섯 개를 각각 한 번만 배정하고 원점과 수정치를 구분한다',()=>{
  const kit=sheetKit(buildSheet(dw))
  const normalized=kit.read({...hero,hp:800,load:300,observe:4})
  assert.equal(normalized.str,'8')
  assert.ok(!('hp' in normalized||'load' in normalized||'observe' in normalized))
  assert.deepEqual([3,4,5,6,8,9,12,13,15,16,17,18].map(kit.modifier),[-3,-2,-2,-1,-1,0,0,1,1,2,2,3])
  assert.deepEqual(values(kit,kit.read({})),['–','–','–'])
  assert.deepEqual(values(kit,kit.read({job:'마법사',con:9})),[13,'–','d4'])
  for(const patch of [{str:9},{wis:14,cha:14},{int:''},{con:'09'},{dex:'12.5'}]){
    assert.throws(()=>kit.validate(kit.read({...hero,...patch})))
  }
  assert.throws(()=>kit.read({...hero,con:9.5}))
  assert.throws(()=>kit.read({...hero,name:'가'.repeat(601)}))
})

test('직업 8종의 파생값, 종족·가치관 조건, 가치관 미공개를 검사한다',()=>{
  const kit=sheetKit(buildSheet(dw))
  // 체력 원점 9, 근력 수정치 -1을 적용한 1레벨 값
  const expected={
    도적:[15,8,'d8'],드루이드:[15,5,'d6'],마법사:[13,6,'d4'],사냥꾼:[17,10,'d8'],
    사제:[17,9,'d6'],성기사:[19,11,'d10'],음유시인:[15,8,'d6'],전사:[19,11,'d10']
  }
  assert.deepEqual(kit.values('job').sort(),Object.keys(expected).sort())
  for(const [job,result] of Object.entries(expected)){
    const sheet=kit.read({...hero,job,alignment:''})
    kit.validate(sheet)
    assert.deepEqual(values(kit,sheet),result,job)
  }
  assert.deepEqual(kit.values('race',{job:'성기사'}),['인간'])
  kit.validate(kit.read({...hero,job:'성기사',alignment:'질서'}))
  for(const patch of [{job:'탐정'},{race:''},{race:'드워프'},{alignment:'질서'},{job:'성기사',race:'엘프',alignment:'선'}]){
    assert.throws(()=>kit.validate(kit.read({...hero,...patch})))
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

test('지원하지 않는 계산기 판본이 있어도 다른 모임의 조회와 저장이 가능하다',async()=>{
  const f=host()
  const old=await f.create()
  const missing=await f.create({ruleId:dw})
  f.stored().build.rule.method='scores@99'
  const opened=await f.send(old,'open')
  assert.equal(opened.list.find(c=>c.id===missing.id).unavailable,true)
  assert.equal((await f.send(missing,'save',{sheet:hero})).ok,false)
  assert.equal((await f.ok(old,'save',{sheet:simple})).draft.name,simple.name)
  assert.equal(f.stored().build.rule.method,'scores@99')
})

test('준비방은 같은 판의 직업과 능력치를 제안하고 허용되지 않은 값과 잠금은 거른다',async()=>{
  const f=host()
  let c=await f.create({ruleId:dw,formId:story,changes:[hp]})
  const room='helper'
  f.answers.push({text:'마법사로 해 볼까?'})
  c=await f.ok(c,'talk',{room,text:'아예 시트 초안을 제안해 줘',speaker:'helper'})
  c=await f.ok(c,'locks',{locks:['name']})
  const change=(field,value)=>({field,value,reason:'대화에서 정한 값'})
  const answer=changes=>({changes,summary:'마법사로 정했다'})
  const sheet={name:'보라',secret:'내비밀'}
  for(const [k,v] of [['name','이름교체'],['job','없는직업'],['wis',99],['hp','30'],['secret','테스트']]){
    const bad=answer([change(k,v)])
    f.answers.push(bad,bad)
    assert.equal((await f.send(c,'reflect',{room,sheet})).ok,false)
  }
  const {name,secret,...values}=hero
  const keys=Object.keys(values)
  f.answers.push(answer(keys.map(k=>change(k,values[k]))))
  c=await f.ok(c,'reflect',{room,sheet})
  assert.doesNotMatch(JSON.stringify(f.prompts),/내비밀|미공개_914/)
  c=await f.ok(c,'applyReflection',{room,sheet,fields:keys})
  assert.equal(c.draft.name,'보라')
  assert.equal(c.draft.secret,sheet.secret)
  assert.equal(c.draft.int,'16')
  c=await f.ok(c,'submit')
  assert.match(c.preparation.summary,/최대 HP 15/)
  assert.match(c.preparation.summary,/강마을/)
  assert.doesNotMatch(c.preparation.summary,/내비밀/)
})

test('저장된 판본이 없는 옛 모임은 간편 양식을 유지하고 옛 제출판도 검수 가능하다',async()=>{
  const f=host()
  let c=await f.create()
  assert.deepEqual(c.build,buildSheet())
  c=await f.ok(c,'submit',{sheet:simple})
  delete f.stored().build
  const before=structuredClone(f.stored())
  c=await f.ok(c,'open')
  assert.deepEqual(f.stored(),before)
  assert.deepEqual(c.build,buildSheet())
  f.answers.push({approve:true,comment:'좋아'})
  c=await f.ok(c,'review')
  assert.equal(c.approved.observe,'3')
  assert.equal(c.approved.secret,simple.secret)
  assert.doesNotMatch(JSON.stringify(f.prompts),/던전월드|공개할 가치관/)
  assert.equal((await f.send(c,'submit',{sheet:{...simple,act:5}})).ok,false)
  assert.equal((await f.send(c,'submit',{sheet:hero})).ok,false)
})

test('저장 당시의 계산 규칙과 양식을 재사용하며 요청으로 넘긴 임의의 계산식을 무시한다',async()=>{
  const f=host()
  let c=await f.create({ruleId:dw,formId:story,changes:[hp]})
  assert.deepEqual(c.build,buildSheet(dw,story,[hp]))
  // 이미 발행한 양식의 제목이 나중에 목록에서 바뀐 상황을 모사한다.
  f.stored().build.form.name='예전 시트 제목'
  const original=structuredClone(f.stored().build)
  c.build.rule.derived[0].bonus=999
  c=await f.ok(c,'open')
  assert.deepEqual(c.build,original)
  const bad=await f.send(c,'submit',{sheet:simple,build:buildSheet(),ruleId:'simple@1'})
  assert.equal(bad.ok,false)
  c=await f.ok(c,'submit',{sheet:{...hero,hp:800},build:buildSheet()})
  assert.equal(c.draft.hometown,hero.hometown)
  assert.ok(!('hp' in c.draft))
  assert.deepEqual(c.build,original)
  f.answers.push({approve:true,comment:'확인했어'})
  await f.ok(c,'review')
  assert.match(f.prompts[0][0].content,/예전 시트 제목/)
  const info=JSON.parse(f.prompts[0].at(-1).content)
  assert.deepEqual(info.computed.map(row=>row.value),[15,6,'d4'])
  assert.equal(info.submitted.secret,hero.secret)
})

test('양식·변형이 잘못된 모임 생성과 불완전한 던전월드 제출을 거절하고 초안은 유지한다',async()=>{
  const f=host()
  for(const patch of [{formId:'simple.pc@1'},{changes:['wrong']}]){
    const r=await f.send(null,'create',{title:'잘못된 조합',gm:'gm',player:'friend',ruleId:dw,...patch})
    assert.equal(r.ok,false)
  }
  assert.deepEqual((await f.send(null,'open')).list,[])
  let c=await f.create({ruleId:dw})
  c=await f.ok(c,'save',{sheet:{...hero,con:''}})
  assert.equal(c.status,'작성 중')
  assert.ok(!('hometown' in c.draft))
  assert.equal((await f.send(c,'submit')).ok,false)
  assert.deepEqual(await f.ok(c,'open'),c)
  assert.equal(f.prompts.length,0)
  c=await f.ok(c,'submit',{sheet:hero})
  assert.equal(c.status,'제출')
  assert.doesNotMatch(JSON.stringify(c.preparation),/미공개_914/)
})

test('같은 채팅의 두 모임에서 검수·친구 작성은 해당 룰과 양식, 승인된 공개 범위만 사용한다',async()=>{
  const f=host()
  let a=await f.create({title:'간편판_104'})
  let b=await f.create({title:'모험판_207',ruleId:dw,formId:story,changes:[hp]})
  a=await f.ok(a,'submit',{sheet:simple})
  b=await f.ok(b,'submit',{sheet:hero})
  f.answers.push({approve:true,comment:'단독검수_253'},{approve:true,comment:'진행자메모_754'},
    {...simple,name:'저녁',reason:'취재가 좋아'},companion)
  a=await f.ok(a,'review')
  b=await f.ok(b,'review')
  a=await f.ok(a,'friend')
  b=await f.ok(b,'friend')
  assert.equal(f.prompts.length,4)
  for(const i of [0,2]){
    const input=JSON.stringify(f.prompts[i])
    assert.match(input,/간편판_104/)
    assert.match(input,/간편 룰/)
    assert.match(input,/observe/)
    assert.doesNotMatch(input,/던전월드|모험판_207|미공개_914|hometown|사냥꾼/)
  }
  for(const i of [1,3]){
    const input=JSON.stringify(f.prompts[i])
    assert.match(input,/모험판_207/)
    assert.match(input,/던전월드/)
    assert.match(input,/hometown/)
    assert.match(input,/최대 HP에 2 추가/)
    assert.doesNotMatch(input,/간편판_104|미공개_074|observe|합계 9|간편 시트/)
  }
  for(const i of [2,3])assert.doesNotMatch(JSON.stringify(f.prompts[i]),/미공개_|단독검수_|진행자메모_|secret/)
  assert.equal(a.friend.job,'기자')
  assert.equal(b.friend.hometown,hero.hometown)
  assert.ok(!('secret' in a.friend||'secret' in b.friend))
  assert.deepEqual(JSON.parse(f.prompts[3].at(-1).content).unavailable.job,[hero.job])
})

test('기본 시트에 없는 항목은 제안과 AI 출력에서 제외하며 이야기 양식만 해당 제안을 받는다',async()=>{
  const f=host()
  let a=await f.create({ruleId:dw})
  let b=await f.create({ruleId:dw,formId:story})
  const request={mode:'assist',field:'hometown',sheet:hero}
  assert.equal((await f.send(a,'suggest',request)).ok,false)
  assert.equal(f.prompts.length,0)
  f.answers.push({value:'산마을',reason:'초안에서 장소만 변경'},companion)
  b=await f.ok(b,'suggest',request)
  b=await f.ok(b,'accept',{sheet:hero})
  assert.equal(b.draft.hometown,'산마을')
  assert.equal(b.draft.secret,hero.secret)
  assert.doesNotMatch(JSON.stringify(f.prompts[0]),/미공개_914/)
  a=await f.ok(a,'friend')
  assert.ok(!('hometown' in a.friend||'habit' in a.friend))
  assert.doesNotMatch(JSON.stringify(f.prompts[1]),/hometown|habit|이야기 시트/)
})

test('승인본과 새 제출본의 직업 모두 친구에게 예약되며 미승인 초안의 내용은 공개되지 않는다',async()=>{
  const f=host()
  let c=await f.create({ruleId:dw})
  c=await f.ok(c,'submit',{sheet:hero})
  f.answers.push({approve:true,comment:'승인'})
  c=await f.ok(c,'review')
  const newer={...hero,job:'전사',intro:'아직비공개_325'}
  c=await f.ok(c,'submit',{sheet:newer})
  f.answers.push({...hero,reason:'중복1'},{...newer,reason:'중복2'})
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
    f.answers.push({...hero,name:'강',reason:'마법이 좋아'})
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
