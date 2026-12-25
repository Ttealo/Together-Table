// Foes the engine keeps while a session is played: name, HP and armor. The GM
// names a foe once; from then on only the engine changes its numbers, so a hit
// is worked out before the GM tells what came of it.
import {changeState} from './pc-state.js'

export const foeLimits={reply:4,kept:24,hp:60,armor:5}
const foeCheck=(ok,message)=>{if(!ok)throw Error(message)}
const foeKey=name=>String(name??'').replace(/\s+/g,'')
export const findFoe=(foes,name)=>foes.find(f=>f.name===name)||foes.find(f=>foeKey(f.name)===foeKey(name))
export const foeStands=f=>f.hp>0&&!f.out

// What a reply says of foes: a new one with its numbers, or one that left.
export function parseFoes(foes,list,taken=[]){
  foeCheck(Array.isArray(list)&&list.length<=foeLimits.reply,'foes는 '+foeLimits.reply+'개까지 써요.')
  const known=structuredClone(foes),steps=[]
  for(const x of list){
    foeCheck(x&&typeof x==='object'&&Object.keys(x).every(k=>['name','hp','armor','out','reason'].includes(k)),'foes 형식 오류')
    const name=String(x.name??'').trim()
    foeCheck(name&&name.length<=40&&!taken.some(t=>foeKey(t)===foeKey(name)),'foes의 name에는 PC가 아닌 적의 이름을 40자 안으로 써요.')
    const had=findFoe(known,name)
    if(x.out===true){
      foeCheck(had,'등록되지 않은 적이에요: '+name)
      if(!foeStands(had))continue
      const reason=String(x.reason??'').trim().slice(0,100)
      steps.push({name:had.name,out:true,...(reason?{reason}:{})})
    }else{
      foeCheck(!had||had.hp>0,had?.name+' · 이미 쓰러진 적이에요. 새 적이면 다른 이름을 써요.')
      // One already standing keeps the engine's numbers; one that left returns with them.
      if(had&&!had.out)continue
      if(!had){
        foeCheck(Number.isInteger(x.hp)&&x.hp>=1&&x.hp<=foeLimits.hp&&Number.isInteger(x.armor??0)&&(x.armor??0)>=0&&(x.armor??0)<=foeLimits.armor,
          name+'의 hp는 1~'+foeLimits.hp+', armor는 0~'+foeLimits.armor+'의 정수로 써요.')
        foeCheck(known.length<foeLimits.kept,'이 회차에 등록할 수 있는 적을 모두 썼어요.')
      }
      steps.push(had?{name:had.name,back:true}:{name,hp:x.hp,armor:x.armor??0})
    }
    stepFoe(known,steps.at(-1))
  }
  return {steps,known}
}
// One step on a list of foes. Says what the record shows.
export function stepFoe(foes,step,id){
  const had=findFoe(foes,step.name)
  if(step.out){had.out=true;return {foe:had,text:'장면에서 빠짐'+(step.reason?' · '+step.reason:'')}}
  if(step.back){delete had.out;return {foe:had,text:'다시 나타남 · HP '+had.hp+' / '+had.maxHp}}
  const foe={id,name:step.name,hp:step.hp,maxHp:step.hp,armor:step.armor}
  foes.push(foe)
  return {foe,text:'적으로 등장 · HP '+foe.hp+' · 장갑 '+foe.armor}
}
// The foe an attack aims at. It has to be named and still standing.
export function aimFoe(foes,name,key){
  const standing=foes.filter(foeStands).map(f=>f.name)
  const hint=standing.length?'지금 맞설 수 있는 적: '+standing.join(', ')+'. 다른 적이면 이 응답의 foes에 이름·hp·armor로 함께 등록해요.':
    '아직 등록된 적이 없어요. 이 응답의 foes에 맞서는 적을 이름·hp·armor로 함께 등록해요.'
  foeCheck(typeof name==='string'&&name.trim(),key+'.target에 공격받는 적의 이름을 써요. '+hint)
  const foe=findFoe(foes,name.trim())
  foeCheck(foe&&foeStands(foe),(foe?foe.name+' · 이미 쓰러졌거나 자리를 떠났어요. ':name.trim().slice(0,40)+' · 등록되지 않은 적이에요. ')+hint)
  return foe
}
// A PC's damage on a foe: the same sum as harm on a PC. less is what a shot
// gave up as its price.
export function hitFoe(foe,damage){
  const less=damage.less||0,grazed=less>=damage.roll
  const r=changeState(foe,{kind:'harm',die:damage.die,roll:damage.roll,bonus:-less})
  return {id:foe.id,name:foe.name,armor:r.armor,taken:r.taken,from:r.from,to:r.to,max:foe.maxHp,...(less?{less}:{}),...(grazed?{grazed}:{}),
    text:(less?'피해 감소 d6 → '+less+' · ':'')+(grazed?r.text.replace('장갑이 막음','스치기만 함'):r.text)+(r.to===0?' · 쓰러짐':'')}
}
export const hitView=h=>({name:h.name,armor:h.armor,taken:h.taken,hp:h.from+' → '+h.to+' / '+h.max,
  ...(h.to===0?{fallen:true}:{}),...(h.grazed?{grazed:true}:h.taken===0?{blocked:true}:{})})
// What models read of the foes. damage is a hit already prepared for this
// reply: what it would do to each one standing. A shot that pays with its
// damage has its own sum.
const ifView=(f,damage)=>(({taken,hp,fallen,blocked,grazed})=>({taken,hp,...(fallen?{fallen}:{}),...(blocked?{blocked}:{}),...(grazed?{grazed}:{})}))(hitView(hitFoe({...f},damage)))
export const foeView=(foes,damage,less)=>foes.map(f=>({name:f.name,hp:f.hp+'/'+f.maxHp,armor:f.armor,
  ...(f.hp===0?{fallen:true}:f.out?{out:true}:damage?{ifHit:ifView(f,damage),...(less?{ifWeakVolley:ifView(f,{...damage,less})}:{})}:{})}))
