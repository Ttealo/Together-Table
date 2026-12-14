import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {buildSheet,sheetKit} from '../rules.js'
import {buildPicker,sheetEditor,sheetValues} from '../sheet-ui.js'
import {compose,partialRequest} from '../creation.js'
const {JSDOM}=createRequire(import.meta.url)('jsdom')

const dw='dw.kr@1',playbook='dw.playbook@1'
const pc={
  name:'미르',job:'마법사',race:'엘프',alignment:'중립',intro:'겨울의 기록을 모은다.',
  str:8,dex:12,con:9,int:16,wis:15,cha:13,secret:'비밀_105',look:'파란 눈',
  focus:'첫 주문 기록',specialization:'연구 중인 특전',starting:'오늘의 준비 기록',
  relation:'어릴 때 같이 공부했다.',alignmentNote:'잃어버린 기록을 복구한다.'
}

// 실제 호스트에 연결하지 않고 시트 모듈이 사용하는 두 DOM 도우미만 제공한다.
function fixture(t){
  const dom=new JSDOM('<body></body>')
  t.after(()=>dom.window.close())
  const {document,Event}=dom.window
  const root=document.body
  function el(tag,text,cls){
    const node=document.createElement(tag)
    if(text!=null)node.textContent=text
    if(cls)node.className=cls
    return node
  }
  function field(parent,title,value,options,long){
    const label=el('label',title)
    const input=el(options?'select':long?'textarea':'input')
    for(const [key,name] of options||[])input.append(new dom.window.Option(name,key))
    input.value=value
    label.append(input);parent.append(label)
    return input
  }
  const find=s=>root.querySelector(s)
  const texts=s=>[...root.querySelectorAll(s)].map(n=>n.textContent)
  function set(node,value){
    node.value=value
    node.dispatchEvent(new Event(node.tagName==='SELECT'?'change':'input'))
  }
  return {root,find,texts,set,ui:{el,field}}
}

test('새 모임 선택창은 직업 시트를 권장하며 기존 판본의 기본값과 수동 선택은 존중한다',t=>{
  const {root,find,set,ui}=fixture(t)
  const select=buildPicker(root,ui)
  assert.deepEqual(select(),{ruleId:dw,formId:'dw.playbook@2',changes:[]})
  assert.equal(buildSheet(dw).form.id,'dw.pc@1')
  assert.equal(buildSheet().form.id,'simple.pc@1')
  for(const id of ['dw.pc@1','dw.story@1']){
    set(find('[data-rule=form]'),id)
    assert.equal(select().formId,id)
    const legacy=sheetKit(buildSheet(dw,id))
    assert.equal('starting' in legacy.read(pc),false)
    assert.doesNotMatch(legacy.guidance('friend'),/jobPrompts|specialization/)
  }
  find('[value="dw.extra-hp@1"]').click()
  set(find('[data-rule=book]'),'simple@1')
  assert.deepEqual(select(),{ruleId:'simple@1',formId:'simple.pc@1',changes:[]})
  set(find('[data-rule=book]'),dw)
  assert.deepEqual(select(),{ruleId:dw,formId:'dw.playbook@2',changes:[]})
  const legacy=buildPicker(root,ui,buildSheet(dw,playbook))
  assert.equal(legacy().formId,playbook)
})

test('직업을 바꾸면 질문 세 개가 갱신되고 작성한 문장은 보존된다',t=>{
  const {root,find,texts,set,ui}=fixture(t)
  const kit=sheetKit(buildSheet(dw,playbook))
  let latest
  const read=sheetEditor(root,kit,kit.read(pc),null,s=>{latest=s},ui)
  assert.equal(find('.tt-playbook .tt-job-info strong').textContent.includes(pc.job),true)
  assert.match(texts('.tt-choice')[0],/주문서/)
  assert.match(texts('.tt-choice')[2],/준비한 주문/)
  set(find('[data-sheet=starting]'),'직접 보완한 준비 기록')
  const seen=new Set()
  for(const job of kit.values('job')){
    set(find('[data-sheet=job]'),job)
    const questions=texts('.tt-choice')
    assert.equal(questions.length,3)
    assert.ok(questions.every(q=>q.trim()))
    if(job==='사냥꾼')assert.match(questions[0],/동물 친구/)
    if(job==='드루이드')assert.match(questions[0],/결연/)
    seen.add(questions.join('|'))
    assert.equal(read().focus,pc.focus)
    assert.equal(read().specialization,pc.specialization)
    assert.equal(read().starting,'직접 보완한 준비 기록')
    assert.equal(read().secret,pc.secret)
    assert.deepEqual(read(),latest)
  }
  assert.equal(seen.size,8)
  assert.match(find('.tt-job-info').textContent,/이전 메모/)
  assert.ok(find('textarea[data-sheet=relation]'))
  assert.ok(find('textarea[data-sheet=alignmentNote]'))
})

test('직업 변경으로 맞지 않는 종족은 다시 선택하라고 표시하고 선택 전까지 제출을 막는다',t=>{
  const {root,find,set,ui}=fixture(t)
  const kit=sheetKit(buildSheet(dw,playbook))
  const read=sheetEditor(root,kit,kit.read(pc),null,()=>{},ui)
  set(find('[data-sheet=job]'),'성기사')
  assert.equal(read().race,'엘프')
  assert.match(find('[data-sheet=race]').selectedOptions[0].textContent,/다시 선택/)
  assert.match(root.textContent,/종족 선택/)
  assert.throws(()=>kit.validate(read()),/종족 선택/)
  set(find('[data-sheet=race]'),'인간')
  assert.throws(()=>kit.validate(read()),/가치관 선택/)
  set(find('[data-sheet=alignment]'),'선')
  kit.validate(read())
  assert.ok(find('.tt-success'))
})

test('능력치 중복·수정치·파생값과 모임별 보너스가 입력 직후 화면에 반영된다',t=>{
  const {root,find,texts,set,ui}=fixture(t)
  const kit=sheetKit(buildSheet(dw,playbook,['dw.extra-hp@1']))
  const read=sheetEditor(root,kit,kit.read(pc),null,()=>{},ui)
  assert.deepEqual(texts('.tt-results strong'),['15','6','d4'])
  assert.deepEqual(texts('.stats .tt-mod'),['-1','0','0','+2','+1','+1'])
  assert.match(find('.tt-success').textContent,/GM 검수/)
  set(find('[data-sheet=con]'),16)
  assert.equal(root.querySelectorAll('.stats [aria-invalid=true]').length,2)
  assert.equal(find('.tt-success'),null)
  assert.match(root.textContent,/남은 값\s+9/)
  assert.throws(()=>kit.validate(read()))
  set(find('[data-sheet=int]'),9)
  assert.equal(root.querySelectorAll('.stats [aria-invalid=true]').length,0)
  assert.deepEqual(texts('.tt-results strong'),['22','6','d4'])
  assert.ok(find('.tt-success'))
  kit.validate(read())
})

test('직업 질문은 해당 모임의 AI 입력과 공개 시트에 연결하고 GM 비밀은 제외한다',t=>{
  const {root,ui}=fixture(t)
  const snapshot=buildSheet(dw,playbook)
  const kit=sheetKit(JSON.parse(JSON.stringify(snapshot)))
  const sheet=kit.read(pc),shared=kit.visible(sheet)
  const c={title:'겨울 나루',me:{name:'하늘'}}
  const request=partialRequest(c,{mode:'assist',field:'starting'},shared,kit.writable)
  const messages=compose(c,'assist',{name:'도우미'},null,request,kit)
  const prompt=JSON.stringify(messages)
  assert.match(prompt,/직업 시트/)
  assert.ok(prompt.includes(kit.form.jobPrompts[pc.job].starting))
  assert.doesNotMatch(prompt,/비밀_105|GM에게만 전할 비밀/)
  for(const k of ['look','specialization','starting','alignmentNote']){
    assert.ok(k in kit.writable)
    assert.equal(JSON.parse(messages.at(-1).content).sheet[k],pc[k])
  }
  const contract=JSON.parse(kit.guidance('friend'))
  assert.deepEqual(contract.jobPrompts,snapshot.form.jobPrompts)
  assert.ok('specialization' in contract.output)
  assert.ok(!('secret' in contract.output))
  sheetValues(root,kit,shared,ui)
  assert.ok(root.textContent.includes(kit.form.jobPrompts[pc.job].starting))
  assert.ok(root.textContent.includes(pc.starting))
  assert.doesNotMatch(root.textContent,/비밀_105/)
})
