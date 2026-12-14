import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {buildSheet,sheetKit} from '../rules.js'
import {ruleGuide} from '../guide-ui.js'
const {JSDOM}=createRequire(import.meta.url)('jsdom')

function bookFixture(t,build,sheet){
  const dom=new JSDOM('<body><main></main><aside></aside></body>')
  t.after(()=>dom.window.close())
  const {document,Event}=dom.window
  const find=q=>document.querySelector(q)
  const el=(tag,text,cls)=>{
    const n=document.createElement(tag)
    if(text!=null)n.textContent=text
    if(cls)n.className=cls
    return n
  }
  const panel=(title,parent=find('main'))=>{
    const box=el('section')
    box.append(el('h3',title));parent.append(box);return box
  }
  const button=(parent,title,click)=>{
    const b=el('button',title)
    b.onclick=click;parent.append(b);return b
  }
  const field=(parent,title,value='',options)=>{
    const label=el('label',title),n=el(options?'select':'input')
    for(const [id,name] of options||[])n.append(new dom.window.Option(name,id))
    n.value=value;label.append(n);parent.append(label);return n
  }
  const kit=sheetKit(build)
  let back=0
  ruleGuide(kit,sheet,panel,find('aside'),{el,field,button},()=>back++)
  const [job,race]=document.querySelectorAll('select')
  const set=(n,text)=>{
    n.value=text
    n.dispatchEvent(new Event(n.tagName==='INPUT'?'input':'change'))
  }
  const click=title=>{
    const btn=[...document.querySelectorAll('button')].find(n=>n.textContent===title)
    assert.ok(btn,title);btn.click()
  }
  return {find,job,race,set,click,search:q=>set(find('input'),q),page:find('.tt-book-page'),get back(){return back}}
}

test('입문서의 8직업과 종족은 실제 시트를 바꾸지 않고 모든 장을 열람할 수 있다',t=>{
  const build=buildSheet('dw.kr@1',['dw.extra-hp@1'])
  const sheet={job:'마법사',race:'엘프',str:'8',con:'9',secret:'비밀문구',picks:{spellBook:['alarm']}}
  const before=structuredClone({build,sheet})
  const ui=bookFixture(t,build,sheet)
  assert.equal(ui.job.value,'마법사')
  assert.match(ui.find('aside').textContent,/최대 HP 15/)
  assert.equal(ui.job.options.length,8)
  const kit=sheetKit(build),data=kit.start.data
  for(const row of kit.rule.choices.rows){
    ui.set(ui.job,row.job)
    for(const race of row.race){
      ui.set(ui.race,race)
      ui.click('직업과 액션')
      assert.ok(ui.page.textContent.includes(data.moves[row.job].races[race]))
      ui.click('주문')
      assert.match(ui.page.textContent,data.spells[row.job]?/자동 준비/:/준비 주문 목록/)
      ui.click('장비')
      assert.match(ui.page.textContent,/기본 지급/)
      assert.doesNotMatch(ui.page.textContent,/undefined|NaN|비밀문구/)
    }
  }
  ui.click('내 시트로 돌아가기')
  assert.equal(ui.back,1)
  assert.deepEqual({build,sheet},before)
})

test('직업 자료에서 검색해 다른 직업의 해당 쪽을 펼친다',t=>{
  const build=buildSheet('dw.kr@1')
  const ui=bookFixture(t,build,{job:'성기사',race:'인간'})
  ui.search('본질의 연구')
  ui.find('.tt-book-hit').click()
  assert.equal(ui.job.value,'드루이드')
  assert.match(ui.find('details[open]').textContent,/본질의 연구/)
  ui.search('팬파이프')
  ui.find('.tt-book-hit').click()
  assert.equal(ui.job.value,'음유시인')
  assert.match(ui.find('details[open]').textContent,/팬파이프/)
  ui.search('없는낱말_900')
  assert.equal(ui.find('.tt-book-hit'),null)
  ui.click('검색 지우기')
  assert.equal(ui.find('input').value,'')
})

test('룰북은 종족에 따라 인간 특전 주문과 자동 주문, 출처를 보여 준다',t=>{
  const ui=bookFixture(t,buildSheet('dw.kr@1'),{job:'마법사',race:'인간'})
  ui.click('주문')
  assert.match(ui.page.textContent,/인간 특전/)
  assert.match(ui.page.textContent,/주문서/)
  ui.set(ui.race,'엘프')
  ui.click('주문')
  assert.doesNotMatch(ui.page.textContent,/인간 특전/)
  assert.match(ui.find('details[open]').textContent,/마법 탐지/)
  assert.ok(ui.find('a[href*="creativecommons.org/licenses/by/3.0"]'))
  assert.ok(ui.find('a[href="https://sites.google.com/view/dwtemporary/"]'))
})

test('첫걸음의 낱말 안내는 언제·지금 정할 것·예 순서로 읽고, 검색어를 받아 바로 펼친다',t=>{
  const build=buildSheet('dw.kr@1')
  const ui=bookFixture(t,build,{job:'마법사',race:'엘프'})
  const words=[...ui.page.querySelectorAll('details')].find(d=>/처음 보는 낱말/.test(d.textContent))
  assert.ok(words)
  for(const entry of words.querySelectorAll('.tt-book-entry'))assert.match(entry.textContent,/언제 · .*지금 정할 것 · .*예 · /s)
  ui.search('예비')
  assert.ok([...ui.page.querySelectorAll('.tt-book-hit')].some(b=>/처음 보는 낱말/.test(b.textContent)))
})
