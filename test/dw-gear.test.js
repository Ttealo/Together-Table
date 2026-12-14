import test from 'node:test'
import assert from 'node:assert/strict'
import {dwGear} from '../dw-gear.js'

// 직업별 선택지 수, 가능한 조합 수, 특징 적용 전 최소·최대 무게, 가능한 장갑.
// 전사의 추가 물품은 4개 중 서로 다른 2개를 고른다.
const expected={
  도적:[[2,2,2],8,3,8,[1]],
  드루이드:[[2,3,4],24,2,4,[1]],
  마법사:[[2,2,2],8,4,5,[0,1]],
  사냥꾼:[[2,2],4,7,7,[1]],
  사제:[[2,3,2],12,3,6,[1]],
  성기사:[[2,2],4,7,8,[2,3]],
  음유시인:[[6,2,2,4],96,3,7,[0,1]],
  전사:[[2,4],12,5,10,[1,2,3]]
}
function combinations(options,count){
  if(count===0)return [[]]
  return options.flatMap((opt,i)=>combinations(options.slice(i+1),count-1)
    .map(items=>opt.items.concat(items)))
}
const sum=(items,k)=>items.reduce((n,v)=>n+(v[k]||0),0)
const option=(job,key,id)=>dwGear[job].groups.find(g=>g.key===key).options.find(o=>o.id===id)

test('시작 장비의 그룹과 선택 ID는 직업 안에서 안정적이고 각 물품에 총 무게가 있다',()=>{
  assert.deepEqual(Object.keys(dwGear).sort(),Object.keys(expected).sort())
  assert.deepEqual(JSON.parse(JSON.stringify(dwGear)),dwGear)
  for(const [job,{items,groups}] of Object.entries(dwGear)){
    const all=[...items]
    assert.equal(new Set(groups.map(g=>g.key)).size,groups.length,job)
    for(const group of groups){
      assert.match(group.key,/^gear[A-Z][a-zA-Z]*$/)
      assert.ok(group.label&&group.hint)
      if(group.text)continue
      assert.equal(group.min,job==='전사'&&group.key==='gearExtra'?2:1)
      assert.equal(group.max,group.min)
      assert.equal(new Set(group.options.map(o=>o.id)).size,group.options.length)
      for(const o of group.options){
        assert.match(o.id,/^[a-z][a-zA-Z]*$/)
        assert.ok(o.label&&o.items.length)
        all.push(...o.items)
      }
    }
    for(const item of all){
      assert.ok(item.name&&Number.isInteger(item.weight)&&item.weight>=0,job)
      for(const k of ['quantity','uses','armor','bonusArmor','coins']){
        if(k in item)assert.ok(Number.isInteger(item[k])&&item[k]>0,job+' '+k)
      }
    }
  }
})

test('8개 직업의 모든 시작 조합에서 행별 무게를 한 번만 더하고 추가 장갑을 구분한다',()=>{
  let total=0
  for(const [job,[sizes,count,min,max,armor]] of Object.entries(expected)){
    const {items,groups}=dwGear[job]
    const picks=groups.filter(g=>!g.text)
    assert.deepEqual(picks.map(g=>g.options.length),sizes,job)
    let outcomes=[items]
    for(const group of picks){
      const rows=combinations(group.options,group.min)
      outcomes=outcomes.flatMap(previous=>rows.map(next=>previous.concat(next)))
    }
    assert.equal(outcomes.length,count,job)
    total+=count
    const weights=outcomes.map(rows=>sum(rows,'weight'))
    assert.deepEqual([Math.min(...weights),Math.max(...weights)],[min,max],job)
    const protection=outcomes.map(rows=>Math.max(0,...rows.map(i=>i.armor||0))+sum(rows,'bonusArmor'))
    assert.deepEqual([...new Set(protection)].sort(),armor,job)
  }
  assert.equal(total,168)
})

test('소모품은 수량과 회분을 나누고 발수는 별도 태그로 유지한다',()=>{
  const books=option('마법사','gearStudy','books').items
  assert.deepEqual(books.map(i=>[i.weight,i.quantity,i.uses]),[[2,undefined,5],[0,3,undefined]])
  assert.equal(option('마법사','gearExtra','antidote').items[0].quantity,3)
  assert.equal(option('사제','gearMain','staff').items.at(-1).uses,3)
  assert.equal(option('드루이드','gearExtra','herbs').items[0].uses,2)
  const arrows=option('사냥꾼','gearExtra','arrows').items[0]
  assert.equal(arrows.detail,'발수 3')
  assert.equal(arrows.uses,undefined)
  assert.equal(arrows.quantity,undefined)
  assert.equal(dwGear.도적.items.find(i=>i.name==='선택한 독').uses,3)
})

test('악기 무게, 시작금, 고유 장비와 직업표 무게 예외를 보존한다',()=>{
  const music=dwGear.음유시인.groups.find(g=>g.key==='gearInstrument')
  assert.ok(music.options.every(o=>o.detail&&o.items[0].weight===0))
  assert.equal(sum(dwGear.도적.items,'coins'),10)
  assert.equal(sum(option('음유시인','gearExtra','money').items,'coins'),3)
  assert.equal(sum(option('전사','gearExtra','money').items,'coins'),22)
  const signatures=Object.values(dwGear).flatMap(v=>v.items).filter(i=>i.signature)
  assert.deepEqual(signatures.map(i=>i.weight),[2])
  const pick=option('성기사','gearMain','sword')
  assert.equal(pick.items[0].weight,1)
  assert.match(pick.items[0].detail,/직업표/)
  assert.equal(sum(pick.items,'bonusArmor'),1)
})

test('성표의 모습은 사제와 성기사만 선택적으로 적고 성표 자체는 처음부터 지급한다',()=>{
  for(const [job,{items,groups}] of Object.entries(dwGear)){
    const expected=['사제','성기사'].includes(job)?1:0
    const prompts=groups.filter(g=>g.text)
    assert.equal(prompts.length,expected)
    assert.equal(items.filter(i=>i.name==='성표'&&i.weight===0).length,expected)
    for(const prompt of prompts)assert.deepEqual([prompt.key,prompt.min,prompt.max],['gearSymbol',0,1])
  }
})
