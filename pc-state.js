// What the engine keeps of a PC during play: the sheet values that dice and
// rules change (HP, armor, coin, consumables, debilities). The approved sheet
// stays as written; this record starts from it and carries over between
// sessions. Dungeon World only; other rules keep no state.

// Dungeon World debilities, each −1 to one ability's modifier.
export const debilityList=[
  {id:'weak',label:'약함',stat:'str'},{id:'shaky',label:'떨림',stat:'dex'},{id:'sick',label:'병듦',stat:'con'},
  {id:'stunned',label:'멍함',stat:'int'},{id:'confused',label:'혼란',stat:'wis'},{id:'scarred',label:'흉터',stat:'cha'}
]
export const harmDice=['d4','d6','d8','d10','d12']

const stateCheck=(ok,message)=>{if(!ok)throw Error(message)}

// Consumables are rows with uses (회), a count (개) or ammo (발수 N).
function trackable(items){
  const list=[]
  for(const [i,item] of items.entries()){
    const ammo=Number(/발수\s*(\d+)/.exec(item.detail||'')?.[1])
    const [max,unit]=item.uses?[item.uses,'회']:item.quantity?[item.quantity,'개']:ammo?[ammo,'발']:[0,'']
    if(max)list.push({id:'i'+(i+1),name:item.name,left:max,max,unit})
  }
  return list
}

// The starting record from an approved sheet. growth adds level-up bonuses.
export function pcStateFrom(kit,sheet,conBonus=0,strBonus=0){
  const row=kit.row(sheet)
  if(kit.rule.family!=='dw'||!row||!kit.start)return null
  const hpRule=(kit.rule.derived||[]).find(d=>d.base==='hp')
  const maxHp=row.hp+Number(sheet.con||0)+conBonus+(hpRule?.bonus||0)
  const v=kit.start.view(sheet)
  const str=kit.modifier(String(Number(sheet.str||0)+strBonus))??0
  return {maxHp,hp:maxHp,armor:v.armor||0,coin:v.coins||0,load:row.load+str,weight:v.weight||0,
    items:trackable(v.items||[]),debilities:[],down:false}
}

// A saved record from the last session wins over the sheet, item by item.
export function carryState(fresh,saved){
  if(!fresh||!saved)return fresh
  const items=fresh.items.map(x=>{
    const old=saved.items?.find(o=>o.id===x.id&&o.name===x.name)
    return old?{...x,left:Math.min(x.max,Math.max(0,old.left))}:x
  })
  return {...fresh,hp:Math.min(fresh.maxHp,Math.max(0,saved.hp??fresh.hp)),coin:Math.max(0,saved.coin??fresh.coin),items,
    debilities:(saved.debilities||[]).filter(id=>debilityList.some(d=>d.id===id)),down:!!saved.down}
}

export const debilityPenalty=(state,stat)=>state?.debilities?.some(id=>debilityList.find(d=>d.id===id)?.stat===stat)?1:0

// One line the models read: numbers they must not invent, kept by the engine.
export function stateLine(state){
  if(!state)return undefined
  const deb=state.debilities.map(id=>debilityList.find(d=>d.id===id)?.label).filter(Boolean)
  return {hp:state.hp+'/'+state.maxHp,armor:state.armor,coin:state.coin,load:state.weight+'/'+state.load,
    ...(deb.length?{debilities:deb}:{}),...(state.down?{down:'마지막 숨에 실패해 쓰러졌다'}:{}),
    items:state.items.map(x=>x.name+' '+x.left+'/'+x.max+x.unit)}
}

// Apply one change to a PC record and say what changed. Harm is rolled by
// the caller; everything here is plain arithmetic the table can read back.
export function changeState(state,change){
  const {kind}=change
  stateCheck(state,'이 PC에는 엔진이 관리하는 수치가 없어요.')
  if(kind==='harm'){
    const armor=change.ignoreArmor?0:Math.max(0,state.armor-(change.piercing||0))
    const taken=Math.max(0,change.roll+(change.bonus||0)-armor)
    const from=state.hp
    state.hp=Math.max(0,from-taken)
    return {from,to:state.hp,armor,taken,text:'피해 '+change.die+' → '+change.roll+(change.bonus?(change.bonus<0?' − '+(-change.bonus):' + '+change.bonus):'')+
      (armor?' − 장갑 '+armor:'')+' = '+taken+(taken?' · HP '+from+' → '+state.hp:' · 장갑이 막음 · HP '+from+' 그대로')}
  }
  if(kind==='hp'){
    stateCheck(Number.isInteger(change.amount)&&change.amount!==0,'HP 변화량을 확인해 주세요.')
    const from=state.hp
    state.hp=Math.min(state.maxHp,Math.max(0,from+change.amount))
    if(state.hp>0){state.down=false;delete state.falling}
    return {from,to:state.hp,text:(change.amount>0?'회복 +':'HP ')+change.amount+' · HP '+from+' → '+state.hp}
  }
  if(kind==='coin'){
    stateCheck(Number.isInteger(change.amount)&&change.amount!==0,'소지금 변화량을 확인해 주세요.')
    stateCheck(state.coin+change.amount>=0,'소지금이 모자라요. 지금 '+state.coin+'닢이에요.')
    const from=state.coin
    state.coin+=change.amount
    return {from,to:state.coin,text:'소지금 '+(change.amount>0?'+':'')+change.amount+' · '+from+' → '+state.coin+'닢'}
  }
  if(kind==='item'){
    // The GM reads '투척용 단검 3/3개' and may copy the count with the name.
    const name=String(change.item??'').replace(/\s*\d+\s*\/\s*\d+\s*\S*$/,'').trim()
    const x=state.items.find(i=>i.id===change.item||i.name===change.item)||state.items.find(i=>i.name===name)
    stateCheck(x,'item에 쓸 수 있는 소모품: '+(state.items.map(i=>i.name).join(', ')||'없음')+'.')
    stateCheck(Number.isInteger(change.amount)&&change.amount!==0,'사용 횟수를 확인해 주세요.')
    stateCheck(x.left+change.amount>=0,x.name+'이 '+x.left+x.unit+'밖에 남지 않았어요.')
    const from=x.left
    x.left=Math.min(x.max,from+change.amount)
    return {from,to:x.left,text:x.name+' '+(change.amount>0?'+':'')+change.amount+' · '+from+' → '+x.left+x.unit}
  }
  if(kind==='debility'){
    const d=debilityList.find(x=>x.id===change.debility||x.label===change.debility)
    stateCheck(d,'그런 약화가 없어요.')
    const has=state.debilities.includes(d.id),on=change.on!==false
    stateCheck(has!==on,on?d.label+'은 이미 있어요.':d.label+'은 없어요.')
    state.debilities=on?[...state.debilities,d.id]:state.debilities.filter(x=>x!==d.id)
    return {text:'약화 '+d.label+(on?' 생김':' 풀림')+' (−1)'}
  }
  stateCheck(false,'바꿀 수 없는 항목이에요.')
}
