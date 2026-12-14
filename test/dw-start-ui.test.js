import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {buildSheet,sheetKit} from '../rules.js'
import {sheetEditor,sheetValues} from '../sheet-ui.js'
const {JSDOM}=createRequire(import.meta.url)('jsdom')

const pc={name:'겨울',job:'드루이드',race:'인간',alignment:'중립',intro:'잃어버린 강을 찾는다.',
  str:8,dex:12,con:9,int:16,wis:15,cha:13,secret:'GM만 아는 사연'}

function fixture(t,source=pc){
  const {window}=new JSDOM('<body></body>')
  t.after(()=>window.close())
  const root=window.document.body
  const kit=sheetKit(buildSheet('dw.kr@1'))
  function el(tag,text,cls){
    const node=window.document.createElement(tag)
    if(text!=null)node.textContent=text
    if(cls)node.className=cls
    return node
  }
  function field(parent,title,value,options,long){
    const label=el('label',title),input=el(options?'select':long?'textarea':'input')
    for(const [id,name] of options||[])input.append(new window.Option(name,id))
    input.value=value
    label.append(input);parent.append(label)
    return input
  }
  function button(parent,title,click){
    const node=el('button',title)
    node.onclick=click;parent.append(node)
    return node
  }
  const ui={el,field,button}
  const find=selector=>root.querySelector(selector)
  const pick=(key,id)=>find('[data-pick="'+key+'"]'+(id?'[value="'+id+'"]':''))
  const sheet=key=>find('[data-sheet="'+key+'"]')
  let latest
  const read=sheetEditor(root,kit,kit.read(source),null,s=>{latest=s},ui)
  function set(node,value){
    node.value=value
    node.dispatchEvent(new window.Event('input',{bubbles:true}))
    if(node.tagName==='SELECT')node.dispatchEvent(new window.Event('change',{bubbles:true}))
    assert.deepEqual(latest,read())
  }
  return {kit,ui,find,pick,sheet,set,read}
}

test('덜 작성한 시트와 완성한 시트를 다시 열면 수동 입력과 장비 선택이 복원된다',t=>{
  const a=fixture(t)
  assert.throws(()=>a.kit.validate(a.read()),/결연한 땅/)
  a.set(a.pick('land'),'swamp')
  a.set(a.pick('mark'),'이끼빛 눈동자')
  a.set(a.sheet('focus'),'일행과 강을 찾기로 했다.')
  const b=fixture(t,JSON.parse(JSON.stringify(a.read())))
  assert.deepEqual(b.read(),a.read())
  assert.equal(b.pick('mark').value,'이끼빛 눈동자')
  assert.throws(()=>b.kit.validate(b.read()),/보호구/)
  b.set(b.pick('gearProtection'),'wood')
  b.set(b.pick('gearMain'),'staff')
  b.set(b.pick('gearExtra'),'herbs')
  b.kit.validate(b.read())
  assert.ok(b.find('.tt-playbook > .tt-success'))
  const c=fixture(t,JSON.parse(JSON.stringify(b.read())))
  assert.deepEqual(c.read(),b.read())
  assert.equal(c.pick('gearExtra').value,'herbs')
  assert.match(c.find('.tt-bag').textContent,/약초와 연고/)
  const shared=c.ui.el('div')
  sheetValues(shared,c.kit,c.kit.visible(c.read()),c.ui)
  for(const text of ['이끼빛 눈동자','악취 나는 늪','약초와 연고',c.read().focus])assert.ok(shared.textContent.includes(text))
  assert.ok(!shared.textContent.includes(pc.secret))
})

test('직업 변경 시 이전 전용 선택과 맞지 않는 종족·가치관만 지우고 서술은 보존한다',t=>{
  const {sheet,pick,find,set,read,kit}=fixture(t,{...pc,race:'엘프'})
  set(sheet('focus'),'첫 야영은 강가에서.')
  set(pick('mark'),'푸른 무늬')
  find('.tt-lead button').click()
  kit.validate(read())
  assert.equal(pick('mark').value,'푸른 무늬')
  set(sheet('job'),'성기사')
  assert.equal(read().picks,undefined)
  assert.equal(pick('mark'),null)
  assert.equal(sheet('race').value,'')
  assert.equal(sheet('alignment').value,'')
  assert.equal(sheet('focus').value,'첫 야영은 강가에서.')
  assert.equal(read().secret,pc.secret)
  assert.throws(()=>kit.validate(read()),/종족/)
  set(sheet('race'),'인간')
  set(pick('quest'),'active')
  find('.tt-lead button').click()
  assert.ok(!read().picks.vows)
  assert.ok(!read().picks.questTarget)
})

test('종족과 주문서를 바꾸면 차용·자동 준비·선택 주문의 종속 관계가 즉시 갱신된다',t=>{
  const {sheet,pick,find,set,read,kit}=fixture(t,{...pc,job:'마법사'})
  set(pick('spellBorrowed'),'heal')
  for(const id of ['charm','heal','detect'])pick('spellBook',id).click()
  assert.ok(pick('spellBook','alarm').disabled)
  for(const id of ['charm','heal'])pick('spellPrepared',id).click()
  find('.tt-lead button').click()
  kit.validate(read())
  set(sheet('race'),'엘프')
  assert.equal(pick('spellBorrowed'),null)
  assert.equal(pick('spellBook','detect'),null)
  assert.equal(read().picks.spellBorrowed,undefined)
  assert.deepEqual(read().picks.spellBook,['charm'])
  assert.deepEqual(read().picks.spellPrepared,['charm'])
  assert.ok(pick('spellPrepared','charm').checked)
  assert.match(find('.tt-start').textContent,/자동 준비 4개/)
  assert.throws(()=>kit.validate(read()),/주문서/)
  pick('spellBook','charm').click()
  assert.equal(pick('spellPrepared','charm'),null)
  // 주문서에서 빼면 함께 풀린 준비 주문의 이름을 알려 준다.
  assert.match(find('.tt-lead').textContent,/준비한 주문 · 매혹/)
  assert.equal(read().picks.spellPrepared,undefined)
  set(sheet('race'),'인간')
  assert.equal(pick('spellBorrowed').value,'')
  assert.equal(pick('spellBook','detect').checked,false)
  assert.equal(pick('spellBook','heal'),null)
  assert.match(find('.tt-start').textContent,/자동 준비 3개/)
})

test('동물 친구 능력치를 바꾸면 빠진 특성 이름을 알리고 동물의 장갑은 PC 장갑에 넣지 않는다',t=>{
  const {pick,find,set,read,kit}=fixture(t,{...pc,job:'사냥꾼',race:'인간'})
  set(pick('companionStats'),'fierce')
  for(const id of ['keen','strong','fast'])pick('companionTraits',id).click()
  const armor=kit.start.view(read()).armor
  set(pick('companionStats'),'sturdy')
  assert.deepEqual(read().picks.companionTraits,['keen','strong'])
  assert.match(find('.tt-lead').textContent,/동물 친구의 특성 · 빠름/)
  assert.equal(kit.start.view(read()).armor,armor)
})

test('드루이드의 첫 변신 질문은 비워도 제출할 수 있고 적으면 그대로 남는다',t=>{
  const {pick,set,read,kit}=fixture(t)
  const s=kit.read({...read(),picks:{...kit.start.recommend(read()),mark:['이끼 낀 손등']}})
  set(pick('land'),'swamp')
  assert.ok(pick('firstShape'))
  kit.validate({...s,picks:{...s.picks,land:['swamp']}})
  kit.validate({...s,picks:{...s.picks,land:['swamp'],firstShape:['늪을 미끄러지는 수달']}})
  assert.match(kit.start.lines({...s,picks:{...s.picks,firstShape:['수달']}}).map(x=>x.join(' ')).join('\n'),/처음 변신해 보고 싶은 모습 수달/)
})
