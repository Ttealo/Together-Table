const css=`
.tt-table{font:14px/1.55 system-ui,sans-serif;color:#f1efe7;background:#172822;padding:16px;border-radius:14px;overflow-wrap:anywhere;min-height:320px}
.tt-table *{box-sizing:border-box}
.tt-table header,.tt-table nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:8px 0}
.tt-table header{justify-content:space-between;letter-spacing:.1em;color:#efce8e}
.tt-table h2{font-size:21px;letter-spacing:-.03em;color:#fff9e9;margin:12px 0 2px}
.tt-table h3{font-size:16px;color:#f4ce89;margin:0 0 8px}
.tt-table p{white-space:pre-wrap;margin:5px 0 10px}
.tt-table section{padding:14px;margin-top:12px;border:1px solid #41574e;border-radius:12px;background:#21372e}
.tt-table small,.tt-table label{display:block;font-size:12px;color:#bcd0c6}
.tt-table label{margin:10px 0 6px}
.tt-table :is(input,select,textarea){display:block;font:inherit;font-size:14px;color:#fff;width:100%;background:#13231e;border:1px solid #50685c;padding:8px;border-radius:7px;margin:4px 0}
.tt-table textarea{resize:vertical;min-height:74px}
.tt-table button{font:inherit;font-weight:600;font-size:13px;padding:8px 10px;color:#e2ebe5;background:#314b40;border:1px solid #526e61;border-radius:8px;margin:4px 3px 4px 0;cursor:pointer}
.tt-table button:hover{border-color:#f6ce83}
.tt-table button.on{background:#efd096;color:#203228;border-color:#efd096}
.tt-table .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.tt-table [role=status]{white-space:pre-wrap;color:#ffdaa8;position:sticky;top:0;background:#172822;z-index:1}
.tt-table details{margin:10px 0}
.tt-table summary{cursor:pointer;color:#e9cd97}
.tt-table [disabled]{opacity:.55}
`
const labels={name:'PC 이름',job:'직업',intro:'공개 소개',motive:'동기',relation:'관계',secret:'GM에게만 전할 비밀',observe:'관찰',talk:'교섭',act:'행동'}
const el=(tag,text,cls)=>{
  const n=document.createElement(tag)
  if(text!=null)n.textContent=text
  if(cls)n.className=cls
  return n
}
export function setup(ctx){
  const tab=ctx.ui.registerDrawerTab({id:'together-table',title:'투게더 테이블',shortName:'TRPG',headerTitle:'투게더 테이블',description:'TRPG 모임과 시트',keywords:['TRPG','시트','테이블'],iconSvg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2 22 8v9l-10 5-10-5V8zM2 8l10 5 10-5M12 13v9M12 2v5"/></svg>'})
  const root=el('div',null,'tt-table'),note=el('div'),body=el('div')
  note.setAttribute('role','status')
  root.append(note,body)
  const unstyle=ctx.dom?.addStyle?.(css)
  if(!unstyle)root.append(el('style',css))
  tab.root.append(root)
  let chat='',list=[],cards=[],active='',page='홈',waiting='',timer
  const drafts=new Map()
  const current=()=>ctx.getActiveChat?.()?.chatId||''
  const key=()=>chat+'|'+active
  function send(type,data={}){
    if(waiting)return
    if(current()!==chat)return refresh()
    if(!chat){note.textContent='먼저 본편 채팅을 열어 주세요.';return}
    const c=list.find(x=>x.id===active)
    waiting='tt-'+Date.now()+'-'+Math.random().toString(36).slice(2)
    note.textContent=type==='review'||type==='friend'?'AI가 작성 중이에요…':'처리 중…'
    body.inert=true
    timer=setTimeout(()=>{waiting='';body.inert=false;note.textContent='응답이 늦어요. 다시 불러와 결과를 확인해 주세요.'},120000)
    ctx.sendToBackend({requestId:waiting,type,chatId:chat,id:active,rev:c?.rev,...data})
  }
  function refresh(){
    clearTimeout(timer)
    waiting=''
    chat=current();list=[];cards=[];active='';page='홈';body.inert=false
    render();send('open')
  }
  const off=ctx.onBackendMessage(msg=>{
    if(!waiting||msg.requestId!==waiting)return
    const req=waiting
    clearTimeout(timer);waiting='';body.inert=false
    if(current()!==chat)return refresh()
    if(!msg.ok){note.textContent=msg.error;return}
    note.textContent=''
    list=msg.list
    if(msg.cards)cards=msg.cards
    if(list.some(c=>c.id===req))active=req
    const c=list.find(x=>x.id===active)
    if(c&&JSON.stringify(c.draft)===JSON.stringify(drafts.get(key())?.values))drafts.delete(key())
    render()
  })
  function button(parent,title,click,on=false){
    const n=el('button',title,on?'on':'')
    n.type='button';n.onclick=click;parent.append(n)
  }
  function field(parent,title,value='',options=null,long=false){
    const label=el('label',title)
    const input=el(options?'select':long?'textarea':'input')
    if(options)for(const [id,name] of options){
      const opt=el('option',name);opt.value=id;input.append(opt)
    }
    input.value=value
    label.append(input);parent.append(label)
    return input
  }
  function panel(title){
    const s=el('section');s.append(el('h3',title));body.append(s);return s
  }
  function showSheet(parent,s){
    for(const [k,v] of Object.entries(s))if(v)parent.append(el('small',labels[k]),el('p',v))
  }
  function render(){
    body.replaceChildren()
    const header=el('header')
    header.append(el('strong','◇ TOGETHER TABLE'))
    button(header,'새로고침',refresh)
    body.append(header)
    const c=list.find(x=>x.id===active)
    if(!c){
      body.append(el('h2','내 모임'),el('small','현재 채팅에 연결된 캠페인'))
      for(const x of list){
        const item=panel(x.title)
        item.append(el('p','GM '+x.gm.name+' · '+x.status))
        button(item,'이어가기',()=>{active=x.id;page='홈';render()},true)
      }
      const s=panel('새 모임')
      const title=field(s,'모임 이름'),rules=field(s,'장르와 제작 조건','',null,true)
      title.maxLength=80;rules.maxLength=2000
      const gm=field(s,'진행자 GM',cards[0]?.[0]||'',cards)
      const friend=field(s,'같이 할 친구','',[['','나와 GM만'],...cards])
      button(s,'모임 열기',()=>send('create',{title:title.value,rules:rules.value,gm:gm.value,player:friend.value}),true)
      return
    }
    button(body,'← 내 모임',()=>{active='';render()})
    body.append(el('h2',c.title),el('small','GM '+c.gm.name+'  /  '+[c.me.name,c.player?.name].filter(Boolean).join(' · ')))
    const nav=el('nav')
    for(const name of ['홈','내 시트','검수',...(c.player?['친구 PC']:[]),'추억']){
      button(nav,name,()=>{page=name;render()},page===name)
    }
    body.append(nav)
    if(page==='홈'){
      const s=panel('준비 현황')
      s.append(el('p',c.rules||'자유 설정'),el('p',c.me.name+' · '+(c.draft.name||'PC 미정')+' / '+c.status))
      if(c.player)s.append(el('p',c.player.name+' · '+(c.friend?.name||'PC 미정')))
      if(c.approved&&c.status!=='승인'){
        const d=el('details');d.append(el('summary','현재 적용 중인 승인판'));showSheet(d,c.approved);s.append(d)
      }
      button(s,['제출','보완 요청'].includes(c.status)?'검수 확인':'내 시트 열기',()=>{page=['제출','보완 요청'].includes(c.status)?'검수':'내 시트';render()},true)
      const m=panel('다음 약속')
      const next=field(m,'이야기 속 날짜와 시간',c.next)
      next.maxLength=120
      button(m,'약속 저장',()=>send('plan',{next:next.value}),true)
      if(c.next){
        m.append(el('p','확정된 약속 · '+c.next))
        button(m,'모였어요',()=>send('held'))
        button(m,'이번 회차 취소',()=>send('cancel'))
      }
      const b=panel('본편에서 기억하기')
      const mode=field(b,'같은 채팅의 참가자와 공유',c.mode,[['off','끄기'],['line','한 줄'],['detail','관련 요약']])
      mode.onchange=()=>send('mode',{mode:mode.value})
      b.append(el('small','관련 요약은 GM 단독 채팅에 최근 검수 대화도 전달해요.'))
    }
    if(page==='내 시트'){
      const s=panel('시트 v'+c.version+' · '+c.status)
      const draft=drafts.get(key())
      if(draft&&draft.rev!==c.rev)s.append(el('p','저장본이 바뀌었어요. 아래는 보관된 내 편집본입니다. 저장 전에 비교해 주세요.'))
      if(draft){
        const d=el('details');d.append(el('summary','현재 저장본 보기'));showSheet(d,c.draft);s.append(d)
        button(s,'저장본으로 되돌리기',()=>{drafts.delete(key());render()})
      }
      const source=draft?.values||c.draft
      const choices=list.filter(x=>x.approved&&x.id!==c.id)
      if(choices.length){
        const copy=field(s,'다른 모임의 승인 시트 복사','',[['','선택하세요'],...choices.map(x=>[x.id,x.title+' · '+x.approved.name])])
        copy.onchange=()=>{
          const x=choices.find(v=>v.id===copy.value)
          if(x){drafts.set(key(),{rev:c.rev,values:{...x.approved,secret:''}});render()}
        }
      }
      const inputs={},stats=el('div',null,'stats'),total=el('small')
      const read=()=>Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value.trim()]))
      const count=()=>{total.textContent='각 1~5 · 합계 '+['observe','talk','act'].reduce((n,k)=>n+Number(inputs[k].value),0)+' / 9'}
      for(const [k,name] of Object.entries(labels)){
        const stat=['observe','talk','act'].includes(k)
        const n=field(stat?stats:s,name,source[k],stat?['','1','2','3','4','5'].map(v=>[v,v||'–']):null,['intro','secret'].includes(k))
        n.maxLength=600
        n.oninput=()=>{drafts.set(key(),{rev:c.rev,values:read()});count()}
        inputs[k]=n
      }
      s.append(stats,total);count()
      button(s,'초안 저장',()=>send('save',{sheet:read()}))
      button(s,'제출하기',()=>send('submit',{sheet:read()}),true)
      if(['제출','보완 요청'].includes(c.status))button(s,'검수로 이동',()=>{page='검수';render()})
      for(const h of [...c.history].reverse()){
        const d=el('details');d.append(el('summary','v'+h.version+' · '+h.status));showSheet(d,h.sheet);s.append(d)
      }
    }
    if(page==='검수'){
      const s=panel(c.gm.name+'와의 검수 · '+c.status)
      for(const e of c.log.filter(x=>x.private))s.append(el('p','v'+e.version+'  '+e.text))
      if(c.status==='보완 요청'){
        const reply=field(s,'반론 또는 설명','',null,true)
        reply.maxLength=600
        button(s,'의견 남기기',()=>send('reply',{text:reply.value}))
      }
      if(['제출','보완 요청'].includes(c.status)){
        s.append(el('small','제출판과 비밀을 GM에게 전송합니다. 본편 모델 최대 2회 호출.'))
        button(s,'GM 검수 요청',()=>send('review'),true)
      }
      button(s,'시트 보기',()=>{page='내 시트';render()})
    }
    if(page==='친구 PC'){
      const s=panel(c.player.name+'의 캐릭터')
      if(c.friend){s.append(el('p','“'+c.reason+'”'));showSheet(s,c.friend)}
      else{
        s.append(el('p','제작 조건과 승인된 내 시트의 공개 부분을 참고해요. 본편 모델 최대 2회 호출.'))
        button(s,'친구에게 작성 맡기기',()=>send('friend'),true)
      }
    }
    if(page==='추억'){
      const s=panel('함께 모인 날 '+c.meetings.filter(m=>m.held).length+'회')
      for(const e of [...c.log].reverse())s.append(el('small',new Date(e.at).toLocaleString('ko-KR')+(e.private?' · GM과 나':'')),el('p',e.text))
    }
  }
  const switchOff=ctx.events.on('CHAT_SWITCHED',refresh)
  refresh()
  return ()=>{clearTimeout(timer);off?.();switchOff?.();unstyle?.();tab.destroy?.()}
}
