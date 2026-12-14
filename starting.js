import {activeGroup,readPicks,checkDraftPicks,resolvePicks,own} from './choices.js'
import {dwMoves} from './dw-moves.js'
import {dwGear} from './dw-gear.js'
import {dwSpells,spellState} from './dw-spells.js'

// Persist one catalogue per table. A sheet only owns its selections. Recompute
// every grant, dependency and total from that table's edition on both sides.
export const startingPacks={
  'dw.start@1':{data:{moves:dwMoves,gear:dwGear,spells:dwSpells},create:startingKit}
}

export function itemLine(item){
  const {name,weight,quantity,uses,coins,armor,bonusArmor,detail}=item
  return [name,quantity&&quantity+'개',uses&&uses+'회',coins&&coins+'닢',armor&&'장갑 '+armor,
    bonusArmor&&'장갑 +'+bonusArmor,detail,'무게 '+weight].filter(Boolean).join(' · ')
}
export function startingKit(data){
  const {moves,gear,spells}=data
  function groupsFor(s,spell=spellState(own(spells,s.job),s)){
    const job=own(moves,s.job),itemsForJob=own(gear,s.job)
    return [
      ...(job?.groups||[]).flatMap(g=>activeGroup(g,s,'직업')),
      ...spell.groups.flatMap(g=>activeGroup(g,s,'주문')),
      ...(itemsForJob?.groups||[]).flatMap(g=>activeGroup(g,s,'장비'))
    ]
  }
  function view(s){
    const job=own(moves,s.job),itemsForJob=own(gear,s.job)
    const spell=spellState(own(spells,s.job),s),groups=groupsFor(s,spell)
    const selected=groups.flatMap(g=>g.options.filter(o=>g.values.includes(o.id)))
    const traits=s.picks?.signatureTraits||[]
    const items=[...(itemsForJob?.items||[]),...selected.flatMap(o=>o.items||[])].map(i=>{
      if(i.signature)return {...i,weight:i.weight+Number(traits.includes('heavy'))-Number(traits.includes('masterwork'))}
      if(i.choiceKey)return {...i,name:groups.find(g=>g.key===i.choiceKey)?.labels[0]||i.name}
      return i
    })
    const sum=key=>items.reduce((n,i)=>n+(i[key]||0),0)
    const coins=sum('coins'),weight=sum('weight')+Math.floor(coins/100)
    const armor=Math.max(0,...items.map(i=>i.armor||0))+sum('bonusArmor')
    const stale=Object.keys(s.picks||{}).some(key=>!groups.some(g=>key===g.key))
    const issue=stale?'지금 직업과 종족에 맞지 않는 선택이 남아 있어요.':spell.issue||groups.find(g=>g.issue)?.issue||''
    return {guide:job?.guide,moves:job?.moves||[],race:job&&own(job.races,s.race),alignment:job&&own(job.alignments,s.alignment),
      groups,automatic:spell.automatic,spellSummary:spell.summary,items,weight,armor,coins,issue}
  }

  // Dependencies only point backwards. Re-resolve after each change, so e.g.
  // switching a borrowed spell cannot leave it in the book or prepared list.
  function reconcile(s,fill=false){
    const job=own(moves,s.job)
    if(!job)return {}
    const order=[...job.groups,...(own(spells,s.job)?.groups||[]),...gear[s.job].groups]
    return resolvePicks(s,order,groupsFor,fill)
  }
  // A group the GM decides (a paladin's vows) can't be settled without the
  // GM. Drop it with the choice that opened it, then re-resolve dependents.
  function withoutGm(s){
    const picks={...s.picks}
    let dropped=false
    for(const g of groupsFor(s))if(g.manual){
      dropped=true
      delete picks[g.key]
      if(g.when?.key)delete picks[g.when.key]
    }
    if(!dropped)return s
    const next={...s,picks:reconcile({...s,picks})}
    if(!Object.keys(next.picks).length)delete next.picks
    return next
  }
  function readSelection(sheet,raw){
    const picks=readPicks(raw)
    if(Object.keys(picks).length)checkDraftPicks(groupsFor({...sheet,picks}),picks)
    return picks
  }
  function lines(s,detail=false){
    const v=view(s)
    const describe=o=>o.name||o.label
    const list=options=>options.map(o=>describe(o)+(detail&&o.detail?' · '+o.detail:'')).join(detail?'\n':', ')
    return [
      ['시작 액션',list(v.moves)],['종족 특전',v.race],['가치관 행동',v.alignment],
      ...v.groups.map(g=>[g.label,g.text?g.values.join(', '):list(g.options.filter(o=>g.values.includes(o.id)))]),
      ['자동 준비',list(v.automatic)],['주문 현황',v.spellSummary],
      ['시작 소지품',v.items.map(i=>detail?itemLine(i):i.name).join(detail?'\n':', ')]
    ].filter(([,v])=>v)
  }
  function optionsFor(job){
    const spell=own(spells,job)
    return [...moves[job].groups,...(spell?.groups||[]),...gear[job].groups].map(g=>{
      const {key,label,min,max,when,countBy,excludeKey}=g
      const options=g.text?'직접 입력':Object.fromEntries(g.options.map(o=>[o.id,o.label+(o.level==null?'':' Lv'+o.level)]))
      return {key,label,min,max,when,countBy,excludeKey,options}
    })
  }
  // Friend creation needs every open job, but not the reader-facing guide
  // text or jobs already taken by another PC.
  function guidance(exclude=[]){
    return {format:'picks는 그룹 key별로 options의 ID 배열이다. 단일 선택과 직접 입력도 배열이다. min~max개, 중복 없이 고른다. 선택하지 않은 키는 생략한다. when은 종족 또는 선행 선택 조건, excludeKey와 중복 불가. countBy는 선행 선택에 따른 정확한 개수다.',
      quest:'성기사는 GM과 합의하지 않은 신성한 임무와 맹세를 만들지 않는다. 이 경우 quest를 생략한다.',
      spells:'인간 사제와 인간 마법사는 spellBorrowed 하나. 0레벨은 자동, 1레벨은 후보에만 추가. 다른 직업의 나머지 주문은 제외. 엘프는 detect 자동이라 선택 불가. 마법사 spellBook은 1레벨 3개, spellPrepared는 그중 1~2개. 사제는 예배로 1레벨 1~2개.',
      jobs:Object.fromEntries(Object.keys(moves).filter(k=>!exclude.includes(k)).map(k=>{
        const borrowed=own(spells,k)?.groups.find(g=>g.key==='spellBorrowed')
        return [k,{groups:optionsFor(k).map(g=>{
          if(!borrowed||!['spellBook','spellPrepared'].includes(g.key))return g
          return {...g,options:Object.fromEntries(Object.entries(g.options).filter(([id])=>!borrowed.options.some(o=>o.id===id)))}
        })}]
      }))}
  }
  function extraStats(s,base){
    const {armor,weight,coins}=view(s)
    const limit=base.load
    return [{label:'장갑',value:armor,formula:'기본 + 추가 장갑'},
      {label:'짐 무게',value:weight+' / '+limit,formula:weight>limit?'하중 초과 · GM과 상의':'현재 무게 / 하중'},
      {label:'소지금',value:coins+'닢',formula:'시작 장비 기준'}]
  }
  const review='starting에 직업별 자동 지급과 선택 결과가 있다. 수치와 개수는 이미 확인했다. 선택 사항, 공개하지 않은 가치관, 공개 소개와 무관한 빈칸은 보완 사유가 아니다. 선언한 설정과의 모순, 합의가 필요한 임무와 맹세, 하중 초과를 함께 살핀다.'
  return {data,view,readSelection,withoutGm,prune:s=>reconcile(s),recommend:s=>reconcile(s,true),lines,guidance,extraStats,review}
}
