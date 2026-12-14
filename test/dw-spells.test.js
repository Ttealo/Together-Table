import test from 'node:test'
import assert from 'node:assert/strict'
import {dwSpells,spellState} from '../dw-spells.js'

const state=(job,race,picks={})=>spellState(dwSpells[job],{job,race,picks})
const wizard=(race,picks)=>state('마법사',race,picks)
const cleric=(race,picks)=>state('사제',race,picks)
const group=(output,key)=>output.groups.find(g=>g.key===key)
const ids=(output,key)=>group(output,key).options.map(o=>o.id)
const book=['mind','alarm','spirit']

test('직업별 1레벨 주문 7개, 자동 주문 3개와 인간 차용 후보를 구분한다',()=>{
  for(const [job,key] of [['마법사','spellBook'],['사제','spellPrepared']]){
    const result=state(job,'인간')
    assert.equal(result.automatic.length,3)
    assert.ok(result.automatic.every(o=>o.level===0))
    assert.equal(ids(result,key).length,7)
    assert.ok(group(result,key).options.every(o=>o.level===1))
    const choice=group(result,'spellBorrowed')
    assert.deepEqual([choice.min,choice.max],[1,1])
    assert.equal(choice.options.filter(o=>o.level===1).length,7)
    assert.equal(choice.options.filter(o=>o.level===0).length,2)
    assert.ok(!choice.options.some(o=>o.id==='light'))
    const prep=group(result,'spellPrepared')
    assert.deepEqual([prep.min,prep.max],[1,2])
    for(const g of result.groups){
      assert.equal(new Set(g.options.map(o=>o.id)).size,g.options.length)
      assert.ok(g.options.every(o=>o.label&&o.detail))
    }
  }
  assert.deepEqual(ids(wizard('인간'),'spellPrepared'),[])
  assert.deepEqual(spellState(undefined,{job:'도적'}),{automatic:[],groups:[],summary:'',issue:''})
})

test('엘프의 마법 탐지는 자동 주문이며 주문서 세 칸과 준비 레벨에 포함되지 않는다',()=>{
  const elf=wizard('엘프',{spellBook:book,spellPrepared:['mind','alarm']})
  assert.equal(group(elf,'spellBorrowed'),undefined)
  assert.equal(elf.automatic.find(o=>o.label==='마법 탐지').level,0)
  assert.ok(!ids(elf,'spellBook').includes('detect'))
  assert.deepEqual([group(elf,'spellBook').min,group(elf,'spellBook').max],[3,3])
  assert.deepEqual(ids(elf,'spellPrepared').sort(),book.slice().sort())
  assert.equal(elf.issue,'')
  assert.match(elf.summary,/3\/3.*2\/2.*자동 준비 4개/)
  const changed=wizard('엘프',{spellBook:['mind','alarm','detect'],spellPrepared:['detect']})
  assert.ok(changed.issue)
  assert.ok(!ids(changed,'spellPrepared').includes('detect'))
})

test('인간 마법사가 고른 사제 주문은 주문서에 적은 뒤에만 준비할 수 있다',()=>{
  const picks={spellBorrowed:['heal'],spellBook:['alarm','detect','heal'],spellPrepared:['heal']}
  const human=wizard('인간',picks)
  assert.equal(ids(human,'spellBook').length,8)
  assert.ok(ids(human,'spellBook').includes('heal'))
  assert.ok(!ids(human,'spellBook').includes('bless'))
  assert.equal(human.issue,'')
  assert.match(human.summary,/1\/2/)
  for(const patch of [{spellBook:book},{spellBorrowed:['bless']}]){
    const next=wizard('인간',{...picks,...patch})
    assert.ok(!ids(next,'spellPrepared').includes('heal'))
    assert.ok(next.issue)
  }
  assert.ok(!ids(wizard('엘프',picks),'spellBook').includes('heal'))
})

test('사제는 주문서 없이 준비한다. 드워프의 목석의 말은 돌에만 적용되는 자동 주문이다',()=>{
  const picks={spellBorrowed:['alarm'],spellPrepared:['alarm','heal']}
  const human=cleric('인간',picks)
  assert.equal(group(human,'spellBook'),undefined)
  assert.ok(ids(human,'spellPrepared').includes('alarm'))
  assert.ok(!ids(human,'spellPrepared').includes('spirit'))
  assert.match(human.summary,/2\/2/)
  assert.equal(human.issue,'')
  const dwarf=cleric('드워프',picks)
  assert.equal(group(dwarf,'spellBorrowed'),undefined)
  assert.equal(ids(dwarf,'spellPrepared').length,7)
  const stone=dwarf.automatic.find(o=>o.label==='목석의 말')
  assert.equal(stone.level,0)
  assert.match(stone.detail,/돌/)
  assert.ok(dwarf.issue)
  assert.match(cleric('드워프',{spellPrepared:['heal','fear','dead']}).issue,/합계/)
})

test('인간의 0레벨 차용은 자동 준비되고 이전 선택을 바꿔도 저장 판본은 변하지 않는다',()=>{
  for(const [job,chosen] of [['마법사','guide'],['사제','trick']]){
    const data=JSON.parse(JSON.stringify(dwSpells[job]))
    const s={job,race:'인간',picks:{spellBorrowed:[chosen]}}
    const previous=structuredClone({data,s})
    const result=spellState(data,s)
    assert.ok(result.automatic.some(o=>o.id===chosen&&o.level===0))
    assert.match(result.summary,/0\/2.*자동 준비 4개/)
    assert.ok(!ids(result,'spellPrepared').includes(chosen))
    assert.deepEqual({data,s},previous)
  }
})
