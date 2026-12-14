import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {buildSheet,sheetKit} from '../rules.js'
import {buildPicker,sheetEditor,sheetValues} from '../sheet-ui.js'
import {compose} from '../creation.js'
const {JSDOM}=createRequire(import.meta.url)('jsdom')

const dw='dw.kr@1'
const pc={
  name:'미르',job:'마법사',race:'엘프',alignment:'중립',intro:'겨울의 기록을 모은다.',
  str:8,dex:12,con:9,int:16,wis:15,cha:13,secret:'비밀_105',look:'파란 눈',
  focus:'첫 주문 기록',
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
  function button(parent,title,click){
    const b=el('button',title);b.type='button';b.onclick=click;parent.append(b);return b
  }
  return {root,find,texts,set,ui:{el,field,button,openGuide:()=>{}}}
}
function complete(kit,raw){
  const s=kit.read(raw)
  s.picks=kit.start.recommend(s)
  for(const g of kit.start.view(s).groups)if(g.text&&g.min>0)s.picks[g.key]=['직접 입력']
  return s
}

test('새 모임 선택창은 룰과 변형만 고르고 룰마다 하나의 시트 양식을 쓴다',t=>{
  const {root,find,set,ui}=fixture(t)
  const select=buildPicker(root,ui)
  assert.deepEqual(select(),{ruleId:dw,changes:[]})
  assert.equal(find('[data-rule=form]'),null)
  assert.equal(buildSheet(dw).formId,'dw.playbook@2')
  assert.equal(buildSheet().formId,'simple.pc@1')
  find('[value="dw.extra-hp@1"]').click()
  assert.deepEqual(select(),{ruleId:dw,changes:['dw.extra-hp@1']})
  set(find('[data-rule=book]'),'simple@1')
  assert.deepEqual(select(),{ruleId:'simple@1',changes:[]})
  const saved=buildPicker(root,ui,buildSheet(dw,['dw.shared-job@1']))
  assert.deepEqual(saved(),{ruleId:dw,changes:['dw.shared-job@1']})
})

test('직업 변경으로 맞지 않는 종족은 다시 선택하라고 표시하고 선택 전까지 제출을 막는다',t=>{
  const {root,find,set,ui}=fixture(t)
  const kit=sheetKit(buildSheet(dw))
  const read=sheetEditor(root,kit,kit.read(pc),null,()=>{},ui)
  set(find('[data-sheet=job]'),'성기사')
  assert.equal(read().race,'')
  assert.throws(()=>kit.validate(read()),/종족/)
  set(find('[data-sheet=race]'),'인간')
  set(find('[data-sheet=alignment]'),'선')
  assert.doesNotMatch(kit.issue(read())||'',/종족|가치관/)
})

test('능력치 중복·수정치·파생값과 모임별 보너스가 입력 직후 화면에 반영된다',t=>{
  const {root,find,texts,set,ui}=fixture(t)
  const kit=sheetKit(buildSheet(dw,['dw.extra-hp@1']))
  const read=sheetEditor(root,kit,complete(kit,pc),null,()=>{},ui)
  assert.deepEqual(texts('.tt-results strong').slice(0,3),['15','6','d4'])
  assert.deepEqual(texts('.stats .tt-mod'),['-1','0','0','+2','+1','+1'])
  const ok=()=>[...root.querySelectorAll('.tt-success')].find(n=>/제출 조건/.test(n.textContent))
  assert.ok(ok())
  set(find('[data-sheet=con]'),16)
  assert.equal(root.querySelectorAll('.stats [aria-invalid=true]').length,2)
  assert.equal(ok(),undefined)
  assert.match(root.textContent,/남은 값\s+9/)
  assert.throws(()=>kit.validate(read()))
  set(find('[data-sheet=int]'),9)
  assert.equal(root.querySelectorAll('.stats [aria-invalid=true]').length,0)
  assert.deepEqual(texts('.tt-results strong').slice(0,3),['22','6','d4'])
  assert.ok(ok())
  kit.validate(read())
})

test('반영 지침과 친구 작성 자료는 공개 칸만 쓰고 GM 비밀은 제외한다',t=>{
  const {root,ui}=fixture(t)
  const kit=sheetKit(buildSheet(dw))
  const sheet=kit.read(pc),shared=kit.visible(sheet)
  const c={title:'겨울 나루',me:{name:'하늘'}}
  const messages=compose(c,'reflect',{name:'AI 도우미'},null,{current:{sheet:shared}},kit)
  const prompt=JSON.stringify(messages)
  assert.doesNotMatch(prompt,/비밀_105|GM에게만 전할 비밀/)
  for(const k of ['look','focus','alignmentNote'])assert.equal(JSON.parse(messages.at(-1).content).current.sheet[k],pc[k])
  const contract=JSON.parse(kit.guidance('friend',{job:['마법사']}))
  assert.ok(!('secret' in contract.output))
  assert.ok(!('마법사' in contract.start.jobs))
  assert.ok(!contract.options.some(r=>r.job==='마법사'))
  assert.ok(JSON.stringify(contract).length<JSON.stringify(JSON.parse(kit.guidance('friend'))).length)
  sheetValues(root,kit,shared,ui)
  assert.ok(root.textContent.includes(pc.focus))
  assert.doesNotMatch(root.textContent,/비밀_105/)
})

test('문제 칸으로 이동은 직업 중복이면 직업 칸으로, 능력치 합계 오류면 능력치 칸으로 간다',t=>{
  const {root,find,ui}=fixture(t)
  const jump=()=>{
    [...root.querySelectorAll('button')].find(b=>b.textContent==='문제 칸으로 이동').click()
    return root.ownerDocument.activeElement.dataset.sheet
  }
  const kit=sheetKit(buildSheet(dw))
  const other=complete(kit,{...pc,name:'친구'})
  sheetEditor(root,kit,complete(kit,pc),other,()=>{},ui)
  assert.match(kit.issue(complete(kit,pc),[other]),/직업 중복/)
  assert.equal(jump(),'job')

  root.replaceChildren()
  const simple=sheetKit(buildSheet())
  const sheet=simple.read({name:'하늘',job:'기자',intro:'항구를 취재한다',motive:'동생을 찾는다',relation:'옛 동료',observe:'5',talk:'4',act:'3'})
  sheetEditor(root,simple,sheet,null,()=>{},ui)
  assert.match(simple.issue(sheet),/9/)
  assert.ok(simple.scores.keys.includes(jump()))
})
