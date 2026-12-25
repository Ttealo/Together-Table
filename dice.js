// Dice the engine rolls before it asks the GM, for the rolls that are not the
// user's: a friend PC's move and damage, and harm from the world. The GM reads
// them in order and settles everything in one reply; the engine checks it.
// The user's own dice are never here, so the GM cannot see them coming.
const diceSides=[4,6,8,10,12]
export const diceRows=8
// The most one reply can use: a check with its damage, and two hits.
export const diceNeed=3

const rollRow=random=>{
  const die=n=>1+Math.floor(random()*n)
  return {'2d6':[die(6),die(6)],...Object.fromEntries(diceSides.map(n=>['d'+n,die(n)]))}
}
// Fills the set up when it is missing or short. Rows already there never
// change. Says whether anything was rolled, so the caller saves it first.
export function fillDice(play,random){
  const set=play.dice??={rows:[],used:0,log:[]}
  if(set.rows.length-set.used>=diceNeed)return false
  while(set.rows.length-set.used<diceRows)set.rows.push(rollRow(random))
  return true
}
// What the GM reads: only the rows this reply could use.
export function diceView(play,friend){
  const {rows,used}=play.dice
  return rows.slice(used,used+(friend?diceNeed:2)).map(row=>{
    const {'2d6':[x,y],...harm}=row
    return friend?{'2d6':x+' + '+y+' = '+(x+y),...harm}:harm
  })
}
// Reads rows in order without spending them; the log is kept on apply.
// A check and its damage share a row (same), so the GM has one place to look.
export function diceReader(play){
  const {rows,used}=play.dice||{rows:[],used:0}
  const log=[]
  let next=used
  return {log,take(formula,label,same){
    const slot=same?next-1:next++,row=rows[slot]
    if(!row)throw Error('준비한 주사위를 모두 썼어요.')
    log.push({slot,formula,label})
    return row[formula]
  }}
}
export function spendDice(play,log){
  if(!log.length)return
  play.dice.used=log.at(-1).slot+1
  play.dice.log.push(...log)
}
