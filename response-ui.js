import {responseResolve,responseCap} from './response.js'

export const responseCss=`
.tt-table .tt-progress,.tt-table .tt-failure{display:flex;align-items:center;gap:12px;padding:10px 14px;background:#294c3b;border:1px solid #6f977b;border-radius:9px;margin:3px 0}
.tt-table .tt-failure{background:#412d26;border-color:#ba836a;flex-wrap:wrap;gap:5px}
.tt-table .tt-progress>div,.tt-table .tt-failure>div{flex:1;min-width:140px}
.tt-table .tt-progress button{flex:none;background:#203a30}
.tt-table .tt-progress strong{color:#fff1bf}
.tt-table .tt-progress small,.tt-table .tt-failure small{color:#f3e8cd}
.tt-table .tt-spin{display:inline-block;flex:none;width:20px;height:20px;border:3px solid #dfcc8f5e;border-top-color:#ffedac;border-radius:50%;animation:tt-spin 1s linear infinite}
@keyframes tt-spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.tt-table .tt-spin{animation:none}}
.tt-table .tt-resolved{padding:10px 12px;border-radius:7px;background:#14291f;color:#f6d79b;margin-top:10px}
.tt-table .tt-small-btn{font-size:12px;padding:3px 8px}
.tt-table .tt-resolved small{margin:0}
.tt-table .tt-task-list{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.tt-table .tt-task-list button{margin:0;text-align:left;font-size:12px}
.tt-table .tt-task-list small{font-size:11px;font-weight:400;opacity:.9;color:inherit}
.tt-table .tt-choose-doc{display:flex;gap:4px;margin:0 0 8px}
.tt-table .tt-choose-doc button{flex:1;margin:0;font-size:13px}
.tt-table .tt-plan small{white-space:pre-line}
.tt-table .tt-plan textarea{min-height:74px}
.tt-table .tt-pending{color:#ffe1a1;font-weight:600;display:flex;align-items:center;gap:8px;padding:6px 0}
.tt-table .tt-feed .tt-small-btn{margin:0 0 8px}
.tt-table .tt-chat:has(.tt-pending) .tt-compose,.tt-table .tt-feed:has(.tt-pending) .tt-message-tools{display:none}
.tt-table .tt-message-tools{display:flex;flex-wrap:wrap;gap:4px;opacity:.55}
.tt-table .tt-message:hover .tt-message-tools,.tt-table .tt-message-tools:focus-within,.tt-table .tt-message:last-child .tt-message-tools{opacity:1}
.tt-table .tt-message-tools button{margin:0;font-size:12px;padding:2px 8px;background:transparent}
.tt-table .tt-message-tools small{flex-basis:100%;margin:0}
.tt-table .tt-mine .tt-message-tools{align-self:flex-end;justify-content:flex-end}
.tt-table button.tt-danger{border-color:#e39a7c;color:#ffd3c0;background:#4a2b22}
.tt-table .tt-replacing p{opacity:.45;text-decoration:line-through}
.tt-table .tt-editing{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 10px;margin-bottom:6px;border:1px dashed #d6b57d;border-radius:8px}
.tt-table .tt-editing small{flex:1;min-width:180px;margin:0;color:#ffe1a1}
.tt-table .tt-editing button{margin:0}
.tt-table .tt-legacy{margin:8px 0;padding:8px 12px;border:1px solid #6f977b;border-radius:9px}
.tt-table .tt-versions{margin:10px 0;padding:8px 12px;border:1px solid #50695d;border-radius:9px;background:#1a3028}
.tt-table .tt-versions>summary{cursor:pointer;color:#f4ce89;font-weight:600}
.tt-table .tt-version{padding:8px 0;border-top:1px solid #375245}
.tt-table .tt-version.on strong{color:#ffe2a9}
.tt-table .tt-version .tt-row small{flex:1;margin:0}
.tt-table .tt-version button{margin:0;font-size:12px;padding:3px 9px}
.tt-table .tt-version-diff{font-size:13px;color:#d3e4da;margin:4px 0 0}
.tt-table .tt-badge{font-size:12px;padding:2px 8px;border-radius:10px;background:#ebd2a0;color:#203328}
.tt-table .tt-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.tt-table .tt-feed:has(.tt-pending) .tt-empty{display:none}
.tt-table .tt-review-note{margin-top:4px;color:#f7d693}
.tt-table .tt-preview{border:1px solid #6f977b;border-radius:9px;padding:10px 12px;margin:10px 0;background:#14291f}
.tt-table .tt-preview p{white-space:pre-line;margin:4px 0 8px}
`

const responseScopes=[
  ['default','모임 기본','모임에서 공통으로 지킬 설정과 표현을 적으세요.'],
  ['talk','준비방 대화','GM·친구·도우미의 대화 길이와 질문 방식을 적어요.'],
  ['reflect','대화 반영','합의한 내용과 미결을 구분하고 시트·캠페인 변경 이유를 적어요.'],
  ['friend','친구 PC 작성','자기 취향으로 인물을 고르고 선택 이유를 말해요.'],
  ['gmPrep','GM 진행','GM이 비공개 원고를 준비할 때 지킬 원칙을 적어요.'],
  ['review','GM 검수','제작 조건과 이전 설명을 대조하고 판단 근거를 남겨요.']
]
const scopeKeys=responseScopes.map(([k])=>k)

export function responsePanel(c,form,panel,side,{el,field,button,send,render}){
  if(!form.responses){
    const saved=JSON.parse(JSON.stringify(c.responses||{default:{},tasks:{}}))
    saved.tasks=Object.fromEntries(Object.entries(saved.tasks||{}).filter(([k])=>scopeKeys.includes(k)))
    form.responses=saved
  }
  if(!scopeKeys.includes(form.scope))form.scope='default'
  const scope=form.scope,all=form.responses,connections=form.connections||[]
  const [_,title,hint]=responseScopes.find(row=>row[0]===scope)
  const global=scope==='default',guideKey=global?'common':scope
  const current=global?all.default:(all.tasks[scope]??={})
  const resolved=k=>k==='default'?all.default:responseResolve(all,k)
  const connectionFor=k=>{
    const id=resolved(k).connectionId
    return connections.find(row=>id?row.id===id:row.isDefault)
  }
  const go=k=>{form.scope=k;render()}
  const editor=panel('응답 설정 · '+title)
  editor.classList.add('tt-guide')
  const task=field(editor,'설정할 작업',scope,responseScopes.map(([k,v])=>[k,v]))
  task.onchange=()=>go(task.value)
  editor.append(el('small',global?'모든 작업의 기본값이에요. 공통 지침에는 모두에게 보여도 되는 내용만 적으세요.':
    '비워 둔 설정은 모임 기본값을 사용해요.'))
  const controls=el('div')
  editor.append(controls)
  const choices=[['',global?'Lumiverse 기본 연결':'상위 연결 사용'],...connections.map(row=>[row.id,row.name+(row.isDefault?' · 기본':'')])]
  if(current.connectionId&&!connections.some(row=>row.id===current.connectionId)){
    choices.push([current.connectionId,(form.connections?'목록에 없음 · ':'저장된 연결 · ')+current.connectionId])
  }
  const profile=field(controls,'연결',current.connectionId||'',choices)
  profile.onchange=()=>{
    if(current.connectionId!==profile.value)current.model=''
    current.connectionId=profile.value
    render()
  }
  button(controls,form.connections?'연결 목록 새로고침':'연결 목록 불러오기',()=>send('connectionList'))
  if(form.connections&&!connections.length)controls.append(el('small','연결이 없어요. Lumiverse에서 먼저 추가해 주세요.'))
  const row=connectionFor(scope)
  const model=field(controls,'모델 ID',current.model||'')
  model.maxLength=256
  model.placeholder=global?'비워 두면 연결 설정 사용':'상속 또는 해당 연결의 기본 모델'
  model.oninput=()=>{current.model=model.value.trim();refresh()}
  if(row){
    controls.append(el('small',[row.provider,row.model?'프로필 모델 '+row.model:''].filter(Boolean).join(' · ')))
    if(row.provider!=='model_roulette'){
      button(controls,'모델 목록 불러오기',()=>send('modelList',{connectionId:row.id}))
      const models=form.models?.get(row.id)
      if(models?.length){
        const pick=field(controls,'모델 선택','',[['','목록에서 선택'],...models.map(m=>[m.id,m.label])])
        pick.onchange=()=>{if(pick.value){model.value=pick.value;model.oninput()}}
      }else if(models)controls.append(el('small','조회한 모델이 없어요. 모델 ID를 직접 입력할 수 있어요.'))
    }else controls.append(el('small','모델 룰렛은 모델 ID를 비워 두세요.'))
  }
  controls.append(el('small','모델 목록을 요청하면 해당 공급자에 접속할 수 있어요. 연결을 바꾸면 이 작업의 모델 ID를 비워요.'))
  const grid=el('div',null,'tt-fields')
  editor.append(grid)
  for(const [key,label,min,max,step] of [['maxTokens','최대 출력 토큰',1,65536,1],['temperature','온도',0,2,0.01]]){
    const n=field(grid,label,current[key]??'')
    n.type='number';n.min=min;n.max=max;n.step=step
    if(key==='maxTokens'&&current[key]===0)n.value=''
    n.placeholder='상속'
    n.oninput=()=>{current[key]=n.value===''?null:Number(n.value);refresh()}
  }
  const info=el('div',null,'tt-resolved')
  editor.append(info)
  const guide=field(editor,global?'모임 공통 지침':title+' 추가 지침',form.guides[guideKey]||'',null,true)
  guide.maxLength=global?4000:2000
  guide.placeholder=hint
  guide.oninput=()=>{form.guides[guideKey]=guide.value}
  if(!global)button(editor,'이 작업의 연결·모델·수치 초기화',()=>{delete all.tasks[scope];render()})
  const overview=panel('작업별 응답 설정',side)
  const list=el('div',null,'tt-task-list')
  overview.append(list)
  const summaries=responseScopes.map(([key,label])=>{
    const b=button(list,label,()=>go(key),scope===key)
    const small=el('small')
    b.append(small)
    return [key,small]
  })
  function refresh(){
    const value=resolved(scope)
    const temperature=value.temperature??(scope==='reflect'?0.3:0.7)
    const cap=value.maxTokens||responseCap(scope)
    info.replaceChildren(el('strong',(connectionFor(scope)?.name||value.connectionId||'기본 연결')+' · '+(value.model||'연결 설정 사용')),
      el('small',global?'모임 기본 · 최대 '+cap+' 토큰 · 온도 '+temperature+' / 시트 반영 · 최대 '+(value.maxTokens||responseCap('reflect'))+' 토큰 · 온도 '+(value.temperature??0.3):
        '적용 예정 · 최대 '+cap+' 토큰 · 온도 '+temperature))
    for(const [key,small] of summaries){
      const r=resolved(key)
      small.textContent=(connectionFor(key)?.name||r.connectionId||'기본 연결')+' · '+(r.model||'자동')
    }
  }
  refresh()
  return overview
}

export function generationNotice(c,type,data,note,body,cancel,{el,button}){
  const previous=c.rooms?.[data.room]?.messages?.at(-1)
  const speaker=type==='regenerate'?previous?.role:data.speaker
  const name=speaker==='gm'?c.gm.name:speaker==='friend'?c.player?.name:'AI 도우미'
  const label={talk:name+' · 답장 작성 중',regenerate:name+' · 새 답장 작성 중',reflect:'시트와 캠페인 변경안 정리 중',
    gmPrep:c.gm.name+' · 비공개 원고 준비 중',playGm:c.gm.name+' · 진행 중',playFriend:c.player?.name+' · 차례',recap:c.gm.name+' · 회고 정리 중',review:c.gm.name+' · 시트 검수 중',friend:c.player?.name+' · PC 작성 중'}[type]
  const box=el('div',null,'tt-progress'),details=el('div'),stage=el('small')
  details.append(el('strong',label),stage)
  box.append(el('span',null,'tt-spin'),details)
  const stop=button(box,'중단',()=>{stop.disabled=true;stop.textContent='중단 요청 중';cancel()})
  note.replaceChildren(box)
  const feed=body.querySelector('.tt-feed')
  if(feed&&speaker){
    if(type==='talk'){
      const line=el('div',null,'tt-message tt-mine tt-temp')
      line.append(el('small',c.me.name),el('p',data.text))
      feed.append(line)
    }
    const pending=el('div',null,'tt-pending tt-temp')
    pending.append(el('span',null,'tt-spin'),el('span',label))
    feed.append(pending)
    feed.scrollTop=feed.scrollHeight
  }
  const start=Date.now()
  let status='요청 준비 중'
  const tick=()=>{stage.textContent=status+' · '+Math.floor((Date.now()-start)/1000)+'초'}
  const timer=setInterval(tick,1000)
  tick()
  return {
    progress(p){
      status={prepare:'연결과 지침 확인 중',generate:p.attempt===2?'형식 오류 · 자동 재요청 2/2':'모델 응답 대기 중 · 1/2',
        check:'응답 형식 확인 중',save:'결과 저장 중'}[p.stage]||'처리 중'
      if(p.model)status+=' · '+p.model
      if(p.stage==='save')stop.disabled=true
      tick()
    },
    clear(){
      clearInterval(timer)
      for(const n of body.querySelectorAll('.tt-temp'))n.remove()
    }
  }
}
