import {reflectionScope} from '../rooms.js'
import {buildSheet,sheetKit} from '../rules.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dwMoves} from '../dw-moves.js'
import {ruleBooks} from '../packs.js'
import {startingKit,startingPacks} from '../starting.js'

const jobs=ruleBooks.find(r=>r.id==='dw.kr@1').choices.rows
const kit=startingKit(startingPacks['dw.start@1'].data)
const group=(s,key)=>kit.view(s).groups.find(g=>g.key===key)
const draft=(job,picks={},race='인간')=>{
  const s={job,race,picks}
  return {...s,picks:kit.recommend(s)}
}

test('8개 직업의 핵심 액션과 종족·가치관은 한국어 공개판의 직업표와 일치한다',()=>{
  const moveCount={도적:5,드루이드:5,마법사:5,사냥꾼:4,사제:5,성기사:4,음유시인:4,전사:3}
  assert.deepEqual(new Set(Object.keys(dwMoves)),new Set(jobs.map(r=>r.job)))
  for(const {job,race,alignment} of jobs){
    const data=dwMoves[job]
    assert.ok(data.guide.trim())
    assert.deepEqual(Object.keys(data.races),race)
    assert.deepEqual(Object.keys(data.alignments),alignment)
    assert.equal(data.moves.length,moveCount[job])
    assert.equal(new Set(data.moves.map(m=>m.name)).size,data.moves.length)
    for(const m of data.moves)assert.ok(m.name.trim()&&m.detail.trim())
    for(const r of race)for(const a of alignment){
      const v=kit.view({job,race:r,alignment:a})
      assert.ok(v.race.trim()&&v.alignment.trim())
      assert.deepEqual(v.moves,data.moves)
    }
  }
})

test('시작 선택은 고유한 키와 설명을 가지며 선행 선택만 참조한다',()=>{
  for(const [job,data] of Object.entries(dwMoves)){
    const seen=new Map()
    for(const g of data.groups){
      assert.match(g.key,/^[a-z][a-zA-Z0-9]*$/)
      assert.ok(!seen.has(g.key)&&g.label.trim(),job+' '+g.key)
      assert.ok(g.min>=0&&g.max>=g.min)
      if(g.text){
        assert.ok(g.hint.trim())
        assert.equal(g.max,1)
      }else{
        assert.ok(g.options.length>=g.max)
        assert.equal(new Set(g.options.map(o=>o.id)).size,g.options.length)
        for(const o of g.options)assert.ok(o.id&&o.label.trim()&&o.detail.trim())
      }
      if(g.when?.race)assert.ok(Object.hasOwn(data.races,g.when.race))
      if(g.when?.key)assert.ok(seen.get(g.when.key).options.some(o=>o.id===g.when.id))
      if(g.excludeKey)assert.deepEqual(g.options.map(o=>o.id),seen.get(g.excludeKey).options.map(o=>o.id))
      if(g.countBy){
        const {key,counts}=g.countBy
        assert.deepEqual(Object.keys(counts),seen.get(key).options.map(o=>o.id))
        assert.ok(Object.values(counts).every(n=>g.min<=n&&n<=g.max))
      }
      seen.set(g.key,g)
    }
  }
})

test('동물 친구의 능력치로 특성·추가 훈련·약점의 개수를 정하고 변경 시 초과분만 걷어낸다',()=>{
  const keys=['companionTraits','companionTraining','companionWeaknesses']
  assert.ok(!group({job:'사냥꾼'},keys[0]))
  const expected={sturdy:[2,1,1],clever:[2,2,1],steady:[1,2,1],fierce:[3,1,2]}
  for(const [id,counts] of Object.entries(expected)){
    const s=draft('사냥꾼',{companionName:['설이'],companionStats:[id]})
    assert.equal(kit.view(s).issue,'')
    keys.forEach((key,i)=>{
      const g=group(s,key)
      assert.equal(g.min,counts[i])
      assert.equal(g.max,counts[i])
      assert.equal(s.picks[key].length,counts[i])
      const short={...s,picks:{...s.picks,[key]:s.picks[key].slice(1)}}
      assert.ok(group(short,key).issue)
    })
  }
  const s=draft('사냥꾼',{companionName:['설이'],companionStats:['fierce']})
  s.picks.companionStats=['steady']
  s.picks=kit.prune(s)
  assert.equal(s.picks.companionTraits.length,1)
  assert.equal(s.picks.companionWeaknesses.length,1)
  assert.ok(group(s,'companionTraining').issue)
  assert.deepEqual(s.picks.companionName,['설이'])
})

test('전사의 특징 28개 조합은 무게, 추가 거리, 발광 조건을 각각 반영한다',()=>{
  const job='전사'
  const ids=group({job},'signatureTraits').options.map(o=>o.id)
  assert.equal(ids.length,8)
  for(const [i,id] of ids.entries())for(const second of ids.slice(i+1)){
    const traits=[id,second]
    const s=draft(job,{signatureTraits:traits,glowTarget:['망령']})
    const v=kit.view(s)
    assert.equal(v.issue,'',traits.join(', '))
    assert.equal(v.items.find(item=>item.signature).weight,2+Number(traits.includes('heavy'))-Number(traits.includes('masterwork')))
    assert.equal(!!group(s,'glowTarget'),traits.includes('glow'))
    const extra=group(s,'extraReach')
    assert.equal(!!extra,traits.includes('versatile'))
    if(extra){
      assert.equal(extra.options.length,2)
      s.picks.extraReach=s.picks.signatureReach
      assert.ok(group(s,'extraReach').issue)
      assert.ok(!kit.prune(s).extraReach)
    }
  }
  const elf=draft(job,{},'엘프')
  assert.ok(group(elf,'elfPrecision').issue)
  elf.picks.elfPrecision=['도검']
  assert.equal(kit.view(elf).issue,'')
  assert.ok(!kit.prune({...elf,race:'드워프'}).elfPrecision)
})

test('성기사의 임무는 선택 사항이며 활성화 시 목적·대상·GM의 맹세와 선택한 축복의 상세가 필요하다',()=>{
  const s=draft('성기사')
  assert.equal(kit.view(s).issue,'')
  assert.ok(!group(s,'vows'))
  s.picks.quest=['active']
  for(const key of ['questPurpose','questTarget','vows'])assert.ok(group(s,key).issue)
  assert.equal(group(s,'blessings').issue,'')
  Object.assign(s.picks,{questPurpose:['defend'],questTarget:['수도원'],vows:['truth']})
  assert.equal(kit.view(s).issue,'')
  s.picks.blessings=['direction','immunity']
  assert.ok(group(s,'directionTarget').issue&&group(s,'immunityTarget').issue)
  Object.assign(s.picks,{directionTarget:['수도원'],immunityTarget:['주술']})
  assert.equal(kit.view(s).issue,'')
  s.picks.blessings.push('voice')
  assert.ok(group(s,'blessings').issue)
  delete s.picks.quest
  assert.deepEqual(kit.prune(s),draft('성기사').picks)
})

test('도적은 고른 종류의 독 하나만 3회분으로 받고 다른 직업의 고유 선택도 검수 자료에 들어간다',()=>{
  const poisons=group({job:'도적'},'poison').options
  assert.equal(poisons.length,4)
  for(const {id,label} of poisons){
    const items=kit.view(draft('도적',{poison:[id]})).items
    const selected=items.filter(i=>poisons.some(o=>o.label===i.name))
    assert.deepEqual(selected.map(i=>[i.name,i.uses]),[[label,3]])
  }
  for(const [job,picks,key,count] of [
    ['드루이드',{mark:['얼음빛 눈']},'land',10],
    ['사제',{deity:['한울']},'domain',6],
    ['사제',{deity:['한울']},'doctrine',4],
    ['음유시인',{},'lore',7]
  ]){
    const s=draft(job,picks),g=group(s,key)
    assert.equal(g.options.length,count)
    assert.equal(kit.view(s).issue,'')
    assert.ok(kit.lines(s,true).some(([label,value])=>label===g.label&&value.includes(g.labels[0])))
  }
})

test('GM이 정하는 맹세는 GM이 있는 방에서만 대화 반영 대상이 되고 빈 선택 채우기에서도 비워 둔다',()=>{
  const kit=sheetKit(buildSheet('dw.kr@1'))
  const sheet=kit.read({name:'빛',job:'성기사',race:'인간',alignment:'선',picks:{quest:['active']}})
  const c={build:buildSheet('dw.kr@1'),locks:[],submitted:false,history:[]}
  assert.equal(reflectionScope(c,kit,sheet,true).picks.vows.decidedBy,'gm')
  assert.equal(reflectionScope(c,kit,sheet,false).picks.vows,undefined)
  assert.ok(reflectionScope(c,kit,sheet,false).picks.blessings)
  assert.equal(kit.start.recommend(sheet).vows,undefined)
})

test('공개판 대조 · 독의 사용법, 유지형 주문, 무기 거리 태그를 시트 설명에 담는다',()=>{
  const kit=sheetKit(buildSheet('dw.kr@1'))
  const poison=kit.start.view({job:'도적',race:'인간',picks:{}}).groups.find(g=>g.key==='poison')
  assert.deepEqual(poison.options.map(o=>o.detail.split(' · ')[0]),['투여','접촉','투여','접촉'])
  const rogue=kit.start.view({job:'도적',race:'인간',picks:{poison:['blood'],gearClose:['rapier'],gearRange:['knives'],gearExtra:['potion']}})
  assert.equal(rogue.items.filter(i=>/박혈초|독/.test(i.name)).length,1)
  assert.match(kit.start.lines({job:'도적',race:'인간',picks:{gearClose:['rapier']}},true).map(x=>x[1]).join('\n'),/레이피어 · 한걸음, 정밀/)
  const wizard=kit.start.view({job:'마법사',race:'엘프',picks:{}}).groups.find(g=>g.key==='spellBook')
  assert.match(wizard.options.find(o=>o.id==='charm').detail,/^유지형.*괴물·짐승/)
  const fighter=kit.start.view({job:'전사',race:'인간',picks:{gearProtection:['mail']}})
  assert.ok(fighter.items.some(i=>i.name==='모험 장비'&&i.uses===5))
})

test('친구 작성 지침은 비어 있는 직업만 담고 길이를 일정 범위로 유지하며, GM이 정할 맹세를 만들지 말라고 적는다',()=>{
  const kit=sheetKit(buildSheet('dw.kr@1'))
  const all=kit.guidance('friend',{job:[]}),taken=kit.guidance('friend',{job:['사냥꾼']})
  // 0.8.0 기준 약 10,600자. 자료를 늘릴 때 이 상한을 함께 검토한다.
  assert.ok(all.length<12000,'친구 작성 지침 '+all.length+'자')
  assert.ok(taken.length<all.length-1500)
  assert.doesNotMatch(taken,/companionStats/)
  assert.match(all,/GM과 합의하지 않은 신성한 임무와 맹세를 만들지 않는다/)
  for(const task of ['talk','reflect','review'])assert.ok(kit.guidance(task).length<2500,task)
})
