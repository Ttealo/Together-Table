// Each room owns its transcript, accepted summary and in-flight proposal.
// A conversation by itself never changes a PC or the session record.
export const roomBatch = 20
function roomCheck(ok,message){
  if(!ok)throw Error(message)
}

export function roomOptions(c){
  const rooms=[{id:'gm',label:'GM · '+c.gm.name,speakers:['gm']}]
  if(c.player){
    rooms.unshift({id:'group',label:'전체방',speakers:['gm','friend']})
    rooms.push({id:'friend',label:'친구 · '+c.player.name,speakers:['friend']})
  }
  rooms.push({id:'helper',label:'AI 도우미',speakers:['helper']})
  return rooms
}

function roomText(value,label,limit=1000){
  roomCheck(typeof value==='string' && value.trim() && value.length<=limit,
    label+' 내용을 1~'+limit+'자로 작성해 주세요.')
  return value.trim()
}

function roomShape(data,keys){
  roomCheck(data && typeof data==='object' && !Array.isArray(data) &&
    Object.keys(data).every(k=>keys.includes(k)) && keys.every(k=>Object.hasOwn(data,k)),
    '응답 형식이 맞지 않아요.')
}

function roomProposal(data,editable,kit,base,other){
  roomShape(data,['changes','summary'])
  const seen=new Set()
  roomCheck(Array.isArray(data.changes) && data.changes.length<=Object.keys(editable).length,
    '선택할 수 있는 항목만 제안해 주세요.')
  const changes=data.changes.map(item=>{
    roomShape(item,['field','value','reason'])
    const {field}=item
    roomCheck(typeof field==='string' && Object.hasOwn(editable,field) && !seen.has(field),
      '고정된 항목, 허용되지 않은 항목 또는 중복된 제안이 있어요.')
    seen.add(field)
    const value=kit.scores.keys.includes(field)&&Number.isInteger(item.value)?String(item.value):item.value
    return {field,value:roomText(value,'제안',600),reason:roomText(item.reason,'이유',600)}
  })
  const projected={...base,...Object.fromEntries(changes.map(v=>[v.field,v.value]))}
  for(const {field,value} of changes){
    const options=kit.values(field,projected)
    roomCheck(!options||options.includes(value),'허용되지 않은 선택지예요.')
    roomCheck(!kit.rule.unique.includes(field)||other?.[field]!==value,'이미 선택한 값이에요.')
  }
  return {changes,summary:roomText(data.summary,'요약')}
}

// A room can only know values adopted there. A later edit withdraws the
// previous value permanently, even if another room later restores the text.
export function refreshRoomValues(c,tools){
  if(!c.rooms)return
  const current=tools.visible(c.draft)||{}
  for(const r of Object.values(c.rooms)){
    if(!r.note)continue
    const label=key=>tools.editable[key]||key
    const now=Object.keys(r.accepted).map(k=>{
      if(!Object.hasOwn(tools.editable,k)||!Object.hasOwn(current,k)||r.accepted[k]!==current[k]){
        r.accepted[k]=null
      }
      return label(k)+' · '+(r.accepted[k]??'이후 직접 변경됨 · 현재값 미공유')
    })
    r.summary=[
      '이 방에서 반영한 항목 · 현재 저장·제출본 우선',
      ...(now.length?now:['없음']),
      '이번 채택 · '+(r.taken.map(label).join(', ')||'없음'),
      '이번 보류 · '+(r.deferred.map(label).join(', ')||'없음'),
      '대화 요약 · 보류하거나 바꾼 내용은 미확정',
      r.note
    ].join('\n')
  }
}

async function roomApply(c,p,r,tools,locks){
  const candidate=r.proposal
  roomCheck(candidate,'먼저 이 방의 대화를 정리해 주세요.')
  const sheet=tools.read(p.sheet??c.draft)
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  const stored=tools.visible(c.draft)
  roomCheck(candidate.from===r.cursor && candidate.settingsVersion===(c.settingsVersion||0)
    && (candidate.planVersion||0)===(c.planVersion||0)
    && same(candidate.locks,locks) && same(candidate.base,tools.visible(sheet))
    && (same(candidate.stored,stored)||same(candidate.base,stored)),
    '시트나 잠금, 지침이 바뀌었어요. 제안을 버리고 다시 정리해 주세요.')
  const fields=p.fields
  roomCheck(Array.isArray(fields) && new Set(fields).size===fields.length &&
    fields.every(k=>Object.hasOwn(tools.editable,k) && !locks.includes(k) &&
      candidate.changes.some(item=>item.field===k)), '제안에 있는 항목만 선택해 주세요.')
  const selected=candidate.changes.filter(item=>fields.includes(item.field))
  for(const {field,value} of selected)sheet[field]=value
  if(tools.start&&sheet.picks){
    if(sheet.job!==candidate.base.job)delete sheet.picks
    else if(sheet.race!==candidate.base.race){
      const picks=tools.start.prune(sheet)
      if(Object.keys(picks).length)sheet.picks=picks
      else delete sheet.picks
    }
  }
  if(selected.length)await tools.save(sheet)
  r.taken=selected.map(item=>item.field)
  r.deferred=candidate.changes.filter(item=>!fields.includes(item.field)).map(item=>item.field)
  r.accepted??={}
  const saved=tools.visible(c.draft)||{}
  for(const key of r.taken)r.accepted[key]=saved[key]??null
  r.note=candidate.summary
  if(selected.length){
    // Preserve the witnesses and transcript range, not a guessed sole author.
    const {from,to}=candidate
    const participants=[...new Set(r.messages.slice(from,to).map(m=>m.role))]
    const at=Date.now()
    r.lastApplied=selected.map(({field,reason})=>({field,reason,at,participants,from,to,version:c.version}))
  }
  r.cursor=candidate.to
  delete r.proposal
  refreshRoomValues(c,tools)
}

export async function roomAction(c,p,model,tools){
  const option=roomOptions(c).find(item=>item.id===p.room)
  roomCheck(option,'참여할 수 있는 방을 골라 주세요.')
  const r=c.rooms?.[option.id]??{messages:[],cursor:0,summary:''}
  const locks=[...(c.locks||[])].sort()
  if(p.type==='discardReflection'){
    roomCheck(r.proposal,'버릴 제안이 없어요.')
    delete r.proposal
    return
  }
  if(p.type==='applyReflection')return roomApply(c,p,r,tools,locks)
  roomCheck(!r.proposal&&!r.plan?.proposal,'이 방의 제안을 먼저 반영하거나 버려 주세요.')
  const actors={gm:c.gm,friend:c.player,helper:null}
  const participants={me:c.me.name}
  for(const role of option.speakers)participants[role]=actors[role]?.name||'AI 도우미'
  refreshRoomValues(c,tools)
  const lastApplied=(r.lastApplied||[]).map(entry=>({...entry,superseded:r.accepted[entry.field]==null}))
  const context={room:option.id,participants,summary:r.summary,lastApplied}
  if(p.type==='talk'||p.type==='regenerate'){
    const retry=p.type==='regenerate'
    const last=r.messages.at(-1)
    if(retry)roomCheck(r.messages.length>=2 && r.messages.at(-2).role==='me' &&
      Math.max(r.cursor,r.plan?.cursor||0)<=r.messages.length-2,'이미 반영한 답변은 다시 받을 수 없어요.')
    const speaker=retry?last.role:p.speaker
    roomCheck(option.speakers.includes(speaker),'이 방에 있는 답변자를 골라 주세요.')
    const text=roomText(retry?r.messages.at(-2).text:p.text,'대화')
    const history=retry?r.messages.slice(0,-2):r.messages
    const latest={...context,speaker,messages:history.slice(-roomBatch),text,planSummary:r.plan?.summary||''}
    if(retry)latest.previousAnswer=last.text
    if(option.id==='gm')latest.sheetStatus=c.status
    const answer=await model('talk',actors[speaker],latest,data=>{
      roomShape(data,['text'])
      return roomText(data.text,'답변')
    })
    if(retry)last.text=answer
    else r.messages.push({role:'me',text},{role:speaker,text:answer})
  }else{
    roomCheck(p.type==='reflect','지원하지 않는 대화 작업이에요.')
    const from=r.cursor,to=Math.min(r.messages.length,from+roomBatch)
    roomCheck(from<to,'아직 정리하지 않은 대화가 없어요.')
    const base=tools.visible(tools.read(p.sheet??c.draft))
    const editable=Object.fromEntries(Object.entries(tools.editable).filter(([k])=>!locks.includes(k)))
    const unavailable=Object.fromEntries(tools.rule.unique.map(k=>[k,c.friend?[c.friend[k]]:[]]))
    const latest={...context,speaker:'helper',sheet:base,editable,unavailable,
      messages:r.messages.slice(from,to)}
    if(tools.start)latest.starting=tools.start.lines(base)
    const answer=await model('reflect',null,latest,data=>roomProposal(data,editable,tools,base,c.friend))
    r.proposal={...answer,from,to,base,stored:tools.visible(c.draft),locks,
      settingsVersion:c.settingsVersion||0,planVersion:c.planVersion||0}
  }
  c.rooms??={}
  c.rooms[option.id]=r
}

export function updatePreparation(c,tools){
  refreshRoomValues(c,tools)
  if(!['제출','보완 요청','승인'].includes(c.status))return
  const sheet=tools.visible(c.draft)
  const lines=[c.me.name+'의 PC · '+sheet.name+(sheet.job?' ('+sheet.job+')':''),tools.rule.name+' · '+[tools.form.name,...tools.changes].join(' / ')]
  for(const [key,label] of Object.entries(tools.editable)){
    if(['name','job'].includes(key)||tools.scores.keys.includes(key))continue
    if(sheet[key])lines.push(label+' · '+sheet[key])
  }
  if(tools.scores.keys.length)lines.push(tools.scores.keys.map(k=>tools.labels[k]+' '+sheet[k]).join(' / '))
  const computed=tools.derived(sheet)
  if(computed.length)lines.push(computed.map(x=>x.label+' '+x.value).join(' / '))
  if(tools.start)for(const [key,value] of tools.start.lines(sheet))lines.push(key+' · '+value)
  c.preparation={session:1,version:c.version,status:c.status,summary:lines.join('\n')}
}
