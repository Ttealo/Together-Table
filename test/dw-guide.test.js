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
  const build=buildSheet('dw.kr@1','dw.playbook@2',['dw.extra-hp@1'])
  const sheet={job:'마법사',race:'엘프',str:'8',con:'9',secret:'비밀문구',picks:{spellBook:['alarm']}}
  const before=structuredClone({build,sheet})
  const ui=bookFixture(t,build,sheet)
  assert.equal(ui.job.value,'마법사')
  assert.match(ui.find('aside').textContent,/최대 HP 15/)
  assert.equal(ui.job.options.length,8)
  for(const row of build.rule.choices.rows){
    ui.set(ui.job,row.job)
    for(const race of row.race){
      ui.set(ui.race,race)
      ui.click('직업과 액션')
      assert.ok(ui.page.textContent.includes(build.start.moves[row.job].races[race]))
      ui.click('주문')
      assert.match(ui.page.textContent,build.start.spells[row.job]?/자동 준비/:/준비 주문 목록/)
      ui.click('장비')
      assert.match(ui.page.textContent,/기본 지급/)
      assert.doesNotMatch(ui.page.textContent,/undefined|NaN|비밀문구/)
    }
  }
  ui.click('내 시트로 돌아가기')
  assert.equal(ui.back,1)
  assert.deepEqual({build,sheet},before)
})

test('모임에 저장된 직업 자료에서 검색해 다른 직업의 해당 쪽을 펼친다',t=>{
  const build=buildSheet('dw.kr@1','dw.playbook@2')
  build.start.moves.드루이드.moves[0].detail='모임 전용 기억 <img src=x>'
  const ui=bookFixture(t,build,{job:'성기사',race:'인간'})
  ui.search('모임전용')
  ui.find('.tt-book-hit').click()
  assert.equal(ui.job.value,'드루이드')
  assert.match(ui.find('details[open]').textContent,/모임 전용 기억/)
  assert.equal(ui.find('img'),null)
  ui.search('팬파이프')
  ui.find('.tt-book-hit').click()
  assert.equal(ui.job.value,'음유시인')
  assert.match(ui.find('details[open]').textContent,/팬파이프/)
  ui.search('없는낱말_900')
  assert.equal(ui.find('.tt-book-hit'),null)
  ui.click('검색 지우기')
  assert.equal(ui.find('input').value,'')
})

test('예전 던전월드 시트에서도 레벨별 주문과 인간 특전, 출처를 조회한다',t=>{
  for(const id of ['dw.pc@1','dw.story@1','dw.playbook@1']){
    const ui=bookFixture(t,buildSheet('dw.kr@1',id),{job:'마법사',race:'인간'})
    ui.click('주문')
    assert.match(ui.page.textContent,/인간 특전/)
    assert.match(ui.page.textContent,/주문서/)
    ui.set(ui.race,'엘프')
    ui.click('주문')
    assert.doesNotMatch(ui.page.textContent,/인간 특전/)
    assert.match(ui.find('details[open]').textContent,/마법 탐지/)
    assert.ok(ui.find('a[href*="creativecommons.org/licenses/by/3.0"]'))
    assert.ok(ui.find('a[href="https://sites.google.com/view/dwtemporary/"]'))
  }
})
