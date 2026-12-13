const css=`
.tt-table{font:15px/1.55 system-ui,sans-serif;color:#f1efe7;background:#12251f;padding:16px;border-radius:14px;overflow-wrap:anywhere;min-height:320px;color-scheme:dark;cursor:default;user-select:text}
.tt-table *{box-sizing:border-box}
.tt-table header,.tt-table nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:8px 0}
.tt-table header{justify-content:space-between;letter-spacing:.1em;color:#efce8e}
.tt-table h2{font-size:21px;letter-spacing:-.03em;color:#fff9e9;margin:12px 0 2px}
.tt-table h3{font-size:16px;color:#f4ce89;margin:0 0 8px}
.tt-table p{white-space:pre-wrap;margin:5px 0 10px}
.tt-table section{padding:14px;margin-top:12px;border:1px solid #41574e;border-radius:12px;background:#21372e}
.tt-table small,.tt-table label{display:block;font-size:13px;color:#bcd0c6}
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
.tt-table .tt-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px}
.tt-table .tt-long{grid-column:1/-1}
.tt-table :is(button,input,textarea,select):focus-visible{outline:2px solid #efce8e;outline-offset:2px}
.tt-table .tt-entry{font-size:14px;line-height:1.7;background:#172e26;border-left:2px solid #c5a670;padding:12px 14px;margin:8px 0 14px;border-radius:0 8px 8px 0}
.tt-table .tt-columns>div{min-width:0}
.tt-table .tt-check{display:flex;align-items:flex-start;gap:9px;padding:8px;background:#142d24;border-radius:7px;margin:5px 0}
.tt-table .tt-check input[type=checkbox]{width:16px;height:16px;flex-shrink:0;margin:2px 0;accent-color:#efd096}
.tt-table button:disabled{cursor:default;opacity:.45}
.tt-table .tt-success{color:#b1e9c4}
.tt-table .tt-proposal{border-left:3px solid #efce8e;padding-left:14px;margin:15px 0}
.tt-table .tt-proposal p{white-space:pre-wrap}
.tt-table .tt-locks{display:flex;gap:6px;flex-wrap:wrap}
.tt-table .tt-locks button{font-size:12px}
.tt-table .tt-guide small{margin-bottom:7px}
.tt-table.tt-window{container-type:inline-size;display:flex;flex-direction:column;width:100%;height:100%;min-height:0;overflow:hidden;box-sizing:border-box;padding:0;border:1px solid #63766a;box-shadow:0 24px 85px #0009,0 5px 20px #0006;background:radial-gradient(ellipse at 80% 0%,#234438,transparent 68%),#11231d}
.tt-table.tt-full{border-radius:0;border:0;box-shadow:none}
.tt-window .tt-toolbar{flex:none;display:flex;align-items:center;gap:6px;background:#0e1e19;padding:7px 16px;border-bottom:1px solid #385447;touch-action:none;user-select:none;cursor:grab}
.tt-full .tt-toolbar{cursor:default}
.tt-toolbar strong{font-size:13px;color:#ecd09c;letter-spacing:.13em;margin-right:auto}
.tt-toolbar button{margin:0;padding:6px 10px;border-color:transparent;background:transparent}
.tt-toolbar button:hover{background:#294239}
.tt-window [role=status]:not(:empty){padding:8px 20px;max-height:25%;overflow:auto}
.tt-window .tt-body{display:flex;flex-direction:column;min-height:0;flex:1;overflow:auto;overscroll-behavior:contain;padding:16px 24px 22px}
.tt-window .tt-intro{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.tt-window .tt-intro h2{margin:0;font-size:24px}
.tt-window .tt-intro nav{margin:0 0 0 auto}
.tt-window .tt-columns{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(320px,1fr);gap:18px;min-height:0;flex:1}
.tt-window .tt-columns>div{overflow:auto;overscroll-behavior:contain;padding:0 4px 12px;scrollbar-color:#547261 transparent}
.tt-window section{padding:20px 22px;background:#20392fee;border-color:#3c594e;margin:0 0 14px}
.tt-window h3{font-size:17px;letter-spacing:-.02em;padding-bottom:10px;border-bottom:1px solid #405c50}
.tt-window :is(input,select,textarea){font-size:15px;padding:10px;min-width:0}
.tt-window textarea{min-height:88px}
.tt-window button{font-size:14px}
.tt-window .tt-actions{padding:10px 0 0;border-top:1px solid #405c50;margin-top:12px}
.tt-window .tt-welcome{background:linear-gradient(130deg,#2e5143,#193328);min-height:180px;display:flex;flex-direction:column;justify-content:center}
.tt-window .tt-welcome h3{font-size:23px;border:0;padding:0}
.tt-window .tt-review{max-height:38vh;overflow:auto;scrollbar-color:#547261 transparent}
.tt-table.tt-window{container-type:size}
@container (min-width:821px) and (max-height:810px){
  .tt-window .tt-body{padding:10px 18px}
  .tt-window .tt-intro{margin-bottom:9px}
  .tt-window .tt-intro h2{font-size:20px}
  .tt-window section{padding:14px 18px;margin-bottom:10px}
  .tt-window h3{padding-bottom:6px;margin-bottom:6px}
  .tt-window label{margin:5px 0}
  .tt-window :is(input,select,textarea){padding:7px;margin:3px 0}
  .tt-window textarea{min-height:64px}
  .tt-window .tt-actions{padding-top:6px;margin-top:8px}
}
@container (max-width:820px){
  .tt-window .tt-body{display:block;padding:12px}
  .tt-window .tt-columns{display:flex;flex-direction:column;gap:0}
  .tt-window .tt-columns>div{overflow:visible;padding:0}
  .tt-window .tt-intro{gap:6px}
  .tt-window .tt-intro nav{width:100%;gap:2px}
  .tt-window section{padding:14px}
  .tt-window .tt-toolbar{padding:6px 9px;gap:2px}
  .tt-window .tt-toolbar strong{font-size:11px;letter-spacing:.05em}
  .tt-window button{padding:8px;font-size:13px}
  .tt-window .tt-intro h2{font-size:19px}
  .tt-window :is(input,select,textarea){font-size:16px}
  .tt-window .tt-review{max-height:none}
  .tt-window .tt-welcome{min-height:0}
}
@container (max-width:480px){
  .tt-window .tt-fields{grid-template-columns:minmax(0,1fr)}
  .tt-window .tt-toolbar strong{font-size:0}
  .tt-window .tt-toolbar strong:before{content:'◇ TRPG';font-size:13px}
}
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
  const root=el('div',null,'tt-table'),note=el('div'),body=el('div',null,'tt-body')
  note.setAttribute('role','status')
  root.append(note,body)
  const unstyle=ctx.dom?.addStyle?.(css)
  if(!unstyle)root.append(el('style',css))
  const win=document.defaultView
  const viewport=()=>{
    const scale=Number.parseFloat(win.getComputedStyle(document.documentElement).getPropertyValue('--lumiverse-ui-scale'))||1
    const w=Math.floor(win.innerWidth/scale),h=Math.floor(win.innerHeight/scale)
    return {w,h,width:Math.min(1440,Math.max(1,w-64)),height:Math.min(940,Math.max(1,h-56))}
  }
  let widget,action,offAction,maximize,returnFocus
  function syncSize(){
    const full=!!widget.isFullscreen?.()
    root.classList.toggle('tt-full',full)
    if(maximize)maximize.textContent=full?'창 모드':'전체 화면'
  }
  function toggleFull(){
    widget.setFullscreen(!widget.isFullscreen())
    if(!widget.isFullscreen()){
      const {width,height}=viewport()
      widget.setSize?.(width,height)
    }
    syncSize()
  }
  function resize(){
    const {w,h,width,height}=viewport()
    if(w<760||h<480){
      if(widget.setFullscreen&&!widget.isFullscreen?.())widget.setFullscreen(true)
    }
    if(!widget.isFullscreen?.())widget.setSize?.(width,height)
    syncSize()
  }
  function openWindow(){
    if(!widget.isVisible())returnFocus=document.activeElement
    if(chat!==current())refresh()
    widget.setVisible(true)
    syncSize()
  }
  function closeWindow(){
    widget.setVisible(false)
    returnFocus?.focus?.({preventScroll:true})
  }
  function escape(e){
    if(e.key==='Escape'&&!e.isComposing&&!e.defaultPrevented&&widget.isVisible()){
      if(e.target?.matches?.('select'))return
      if(e.target?.matches?.('input,textarea,select,[contenteditable=true]')&&!root.contains(e.target))return
      e.preventDefault()
      closeWindow()
    }
  }
  if(ctx.ui.createFloatWidget){
    const {w,h,width,height}=viewport()
    try{
      widget=ctx.ui.createFloatWidget({width,height,initialPosition:{x:Math.round((w-width)/2),y:Math.round((h-height)/2)},
        snapToEdge:false,chromeless:true,touchScrollMode:'native',tooltip:'투게더 테이블'})
      widget.setVisible(false)
    }catch{widget?.destroy?.();widget=null}
  }
  if(widget){
    widget.root.style.width='100%'
    widget.root.style.height='100%'
    root.classList.add('tt-window')
    root.setAttribute('role','dialog')
    root.setAttribute('aria-label','투게더 테이블')
    const bar=el('div',null,'tt-toolbar')
    bar.append(el('strong','◇ TOGETHER TABLE'))
    button(bar,'새로고침',()=>{if(!waiting)refresh()})
    if(widget.setFullscreen&&widget.isFullscreen){
      maximize=button(bar,'전체 화면',toggleFull)
      bar.ondblclick=e=>{if(!e.target.closest('button'))toggleFull()}
    }
    button(bar,'닫기',closeWindow)
    root.prepend(bar)
    widget.root.append(root)
    root.addEventListener('pointerdown',e=>{
      if(!bar.contains(e.target)||e.target.closest('button'))e.stopPropagation()
    })
    const launcher=el('div',null,'tt-table')
    launcher.append(el('h3','투게더 테이블'),el('p','큰 창에서 모임을 준비하고 시트를 작성하세요.'))
    button(launcher,'테이블 열기',openWindow,true)
    launcher.append(el('small','제목 표시줄을 끌어 이동하고, 두 번 누르면 전체 화면으로 전환해요.'))
    tab.root.append(launcher)
    action=ctx.ui.registerInputBarAction?.({id:'together-table',label:'투게더 테이블',iconSvg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 2 22 8v9l-10 5-10-5V8zM2 8l10 5 10-5M12 13v9M12 2v5"/></svg>'})
    offAction=action?.onClick(()=>widget.isVisible()?closeWindow():openWindow())
    document.addEventListener('keydown',escape)
    win.addEventListener('resize',resize)
    resize()
  }else tab.root.append(root)
  let chat='',list=[],cards=[],active='',page='홈',waiting='',timer,pending=''
  const drafts=new Map()
  const editing=new Map(),writing=new Map()
  const current=()=>ctx.getActiveChat?.()?.chatId||''
  const key=()=>chat+'|'+active
  function send(type,data={}){
    if(waiting)return
    if(current()!==chat)return refresh()
    if(!chat){note.textContent='먼저 본편 채팅을 열어 주세요.';return}
    const c=list.find(x=>x.id===active)
    waiting='tt-'+Date.now()+'-'+Math.random().toString(36).slice(2)
    pending=type
    note.textContent=['review','friend','suggest'].includes(type)?'AI가 작성 중이에요…':'처리 중…'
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
    if(pending==='presetList'||pending==='presetBlocks'){
      const form=editing.get(key())
      if(!form)return
      if(pending==='presetList')form.presets=msg.presets
      else{
        form.blocks=msg.blocks
        form.presetId=msg.id
        const saved=list.find(x=>x.id===active)?.preset
        form.checked=new Set(saved?.id===msg.id?saved.blocks.map(x=>x.id):[])
        form.selection=undefined
      }
      render()
      return
    }
    const previous=list.find(x=>x.id===active)
    list=msg.list
    if(msg.cards)cards=msg.cards
    if(list.some(c=>c.id===req))active=req
    const c=list.find(x=>x.id===active)
    if(pending==='settings')editing.delete(key())
    if(pending==='accept')writing.delete(key())
    const draft=drafts.get(key())
    if(c&&draft){
      if(pending==='accept'||JSON.stringify(c.draft)===JSON.stringify(draft.values))drafts.delete(key())
      else if(previous?.rev===draft.rev && JSON.stringify(c.draft)===JSON.stringify(previous.draft))draft.rev=c.rev
    }
    render()
    if(pending==='settings')note.textContent='이 판에 지침을 저장했어요.'
    if(pending==='accept')note.textContent='제안을 채택해 초안을 저장했어요.'
    if(['suggest','locks','discard'].includes(pending)){
      const target=body.querySelector('.tt-cowrite')
      if(target)target.scrollIntoView?.({block:'nearest'})
    }
  })
  function button(parent,title,click,on=false){
    const n=el('button',title,on?'on':'')
    n.type='button';n.onclick=click;parent.append(n)
    return n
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
  function showSheet(parent,s){
    for(const [k,v] of Object.entries(s))if(v)parent.append(el('small',labels[k]),el('p',v))
  }
  function guidePage(c,panel,side){
    const id=key()
    if(!editing.has(id))editing.set(id,{baseSettings:c.settingsVersion||0,guides:{...c.guides}})
    const form=editing.get(id)
    const s=panel('이 판의 생성 지침')
    s.classList.add('tt-guide')
    s.append(el('small','공통 지침과 선택한 프리셋은 이 모임의 모든 생성에 적용돼요. 누구에게나 보여도 되는 내용만 적으세요.'))
    const options=[
      ['common','공통 · 항상 지킬 설정','예) 인물의 선택에는 그 사람만의 사소한 버릇을 하나 담아 줘.'],
      ['assist','AI 도우미 · 내 시트','역할극 없이 제안문과 근거를 적어요.'],
      ['partner','친구 · 내 시트 도와주기','친구의 취향과 거리감이 드러나는 한마디를 덧붙여요.'],
      ['friend','친구 · 자기 PC 만들기','자기 취향으로 PC를 구성하고 선택 이유를 말해요.'],
      ['review','GM · 검수와 재검수','제작 조건과 이전 설명을 대조하고 판단 근거를 남겨요.']
    ]
    for(const [k,title,hint] of options){
      const n=field(s,title,form.guides[k]||'',null,true)
      n.maxLength=k==='common'?4000:2000
      n.placeholder=hint
      n.oninput=()=>{form.guides[k]=n.value}
    }
    const b=panel('본편 프리셋 가져오기',side)
    const saved=c.preset
    b.append(el('small','이 판에 저장된 블록'),el('p',saved?saved.name+' · '+saved.blocks.map(x=>x.name).join(', '):'없음'))
    b.append(el('small','한 프리셋에서 선택한 글만 복사해요. 원본 변경은 다시 가져와야 반영돼요. 목록에는 이름과 글자 수만 표시해요.'))
    button(b,'프리셋 목록 불러오기',()=>send('presetList'))
    if(form.presets){
      if(!form.presets.length)b.append(el('p','사용할 프리셋이 없어요.'))
      else{
        const choice=field(b,'프리셋 선택',form.presetId||saved?.id||form.presets[0].id,form.presets.map(x=>[x.id,x.name]))
        if(!choice.value)choice.selectedIndex=0
        choice.onchange=()=>{form.blocks=null;form.selection=undefined;form.presetId=choice.value;render()}
        button(b,'블록 목록 보기',()=>send('presetBlocks',{presetId:choice.value}))
      }
    }
    const selected=el('small')
    function summary(){
      const ids=form.selection?.blockIds
      const chosen=form.blocks?.filter(b=>ids?.includes(b.id))||[]
      selected.textContent=ids===undefined?'기존 블록 유지':ids.length?
        '저장 시 '+chosen.length+'개 블록으로 교체 · '+chosen.reduce((a,x)=>a+x.size,0)+'자':'저장 시 이 판에서 프리셋 해제'
    }
    if(form.blocks){
      const choices=el('div')
      const update=()=>{
        form.selection={presetId:form.presetId,blockIds:form.blocks.filter(x=>form.checked.has(x.id)).map(x=>x.id)}
        summary()
      }
      b.append(el('small','마커·봉인 블록 제외. 선택한 문장은 원래의 발동 조건 없이 항상 들어가요.'))
      for(const block of form.blocks){
        const label=el('label',null,'tt-check'),box=el('input')
        box.type='checkbox';box.checked=form.checked.has(block.id)
        box.onchange=()=>{if(box.checked)form.checked.add(block.id);else form.checked.delete(block.id);update()}
        label.append(box,el('span',block.name+' · '+block.size+'자'+(block.enabled?'':' · 원본 꺼짐')))
        choices.append(label)
      }
      b.append(choices)
      if(!form.blocks.length)b.append(el('p','가져올 수 있는 글 블록이 없어요.'))
      else button(b,'체크한 블록으로 다시 가져오기',update)
    }
    if(saved)button(b,'프리셋 해제 예약',()=>{form.selection={blockIds:[]};form.blocks=null;render()})
    const save=panel('적용 범위 · 이 모임',side)
    summary()
    save.append(selected,el('small','저장하면 이후 요청부터 사용해요. 이전 지침으로 받은 미채택 제안은 다시 요청해야 해요.'))
    if(form.baseSettings!==(c.settingsVersion||0)){
      save.append(el('p','다른 창에서 지침이 바뀌었어요. 필요한 입력을 복사한 뒤 편집 취소로 최신 설정을 확인하세요.'))
    }else button(save,'지침 저장',()=>send('settings',{baseSettings:form.baseSettings,guides:form.guides,selection:form.selection}),true)
    button(save,'편집 취소',()=>{editing.delete(id);render()})
  }
  function cowrite(c,panel,side,read){
    const id=key(),fields=['intro','motive','relation'],locks=c.locks||[]
    if(!writing.has(id))writing.set(id,{field:c.suggestion?.field||fields[0],mode:c.suggestion?.mode||'assist',instruction:''})
    const form=writing.get(id)
    const s=panel('한 칸 같이 쓰기',side)
    s.classList.add('tt-cowrite')
    const pick=c.suggestion
    if(pick){
      const diff=el('div',null,'tt-proposal')
      diff.append(el('strong',pick.author+' · '+labels[pick.field]))
      if(pick.comment)diff.append(el('p','“'+pick.comment+'”','tt-entry'))
      diff.append(el('small','요청 당시'),el('p',pick.base[pick.field]||'빈칸'),
        el('small','제안'),el('p',pick.value),el('small','이렇게 쓴 이유'),el('p',pick.reason))
      if(pick.outdated)diff.append(el('small','기준이 바뀌었어요. 새로 제안받아 주세요.'))
      else if(locks.includes(pick.field))diff.append(el('small','고정한 칸이에요.'))
      else button(diff,'채택하고 초안 저장',()=>send('accept',{sheet:read()}),true)
      button(diff,'제안 버리기',()=>send('discard'))
      s.append(diff)
    }
    s.append(el('small','AI가 바꾸지 못하게 고정할 칸을 누르세요. 직접 수정은 가능해요.'))
    const group=el('div',null,'tt-locks')
    for(const k of fields){
      const fixed=locks.includes(k)
      const btn=button(group,(fixed?'🔒 ':'')+labels[k],()=>send('locks',{locks:fixed?locks.filter(x=>x!==k):[...locks,k]}),fixed)
      btn.setAttribute('aria-pressed',String(fixed))
    }
    s.append(group)
    const target=field(s,'제안받을 칸',form.field,fields.map(k=>[k,labels[k]+(locks.includes(k)?' · 고정':'')]))
    const author=field(s,'작성자',form.mode,[['assist','AI 도우미 · 글과 근거만'],...(c.player?[['partner',c.player.name+'에게 부탁 · 친구의 한마디']]:[])])
    author.onchange=()=>{form.mode=author.value}
    const ask=field(s,'이번 부탁 (선택)',form.instruction,null,true)
    ask.maxLength=1000
    ask.placeholder='예) 누구를 기다리는지는 비워 두고 노래와 연결해 줘.'
    ask.oninput=()=>{form.instruction=ask.value}
    s.append(el('small','비밀 칸을 제외한 현재 시트와 부탁을 보내요. 기본 연결 최대 2회 호출. 채택하면 현재 입력한 다른 칸도 초안에 저장돼요.'))
    const submit=button(s,pick?'새 제안으로 교체':'제안 받기',()=>{
      const {secret,...sheet}=read()
      send('suggest',{field:target.value,mode:author.value,instruction:ask.value,sheet})
    },true)
    target.onchange=()=>{form.field=target.value;submit.disabled=locks.includes(target.value)}
    target.onchange()
  }
  function render(){
    body.replaceChildren()
    if(!widget){
      const header=el('header')
      header.append(el('strong','◇ TOGETHER TABLE'))
      button(header,'새로고침',refresh)
      body.append(header)
    }
    const intro=el('div',null,'tt-intro'),cols=el('div',null,'tt-columns')
    const main=el('div'),side=el('div')
    cols.append(main,side)
    body.append(intro,cols)
    const panel=(title,parent=main)=>{
      const s=el('section');s.append(el('h3',title));parent.append(s);return s
    }
    body.scrollTop=0
    const c=list.find(x=>x.id===active)
    if(!c){
      intro.append(el('h2','내 모임'),el('small','현재 채팅에 연결된 캠페인 · '+list.length+'개'))
      if(!list.length){
        const welcome=panel('첫 모임을 열어 보세요')
        welcome.classList.add('tt-welcome')
        welcome.append(el('p','진행을 맡을 GM과 함께할 친구를 고르세요.\n모임을 열면 내 시트를 쓰고 친구가 만든 PC도 살펴볼 수 있어요.'))
      }
      for(const x of list){
        const item=panel(x.title)
        if(x.rules)item.append(el('p',x.rules.slice(0,160)+(x.rules.length>160?'…':'')))
        item.append(el('p','GM '+x.gm.name+' · '+x.status))
        if(x.next)item.append(el('small','다음 약속 · '+x.next))
        button(item,'이어가기',()=>{active=x.id;page='홈';render()},true)
      }
      const s=panel('새 모임',side)
      const title=field(s,'모임 이름'),rules=field(s,'장르와 제작 조건','',null,true)
      title.maxLength=80;rules.maxLength=2000
      const gm=field(s,'진행자 GM',cards[0]?.[0]||'',cards)
      const friend=field(s,'같이 할 친구','',[['','나와 GM만'],...cards])
      button(s,'모임 열기',()=>send('create',{title:title.value,rules:rules.value,gm:gm.value,player:friend.value}),true)
      return
    }
    button(intro,'← 내 모임',()=>{active='';render()})
    const heading=el('div')
    heading.append(el('h2',c.title),el('small','GM '+c.gm.name+'  /  '+[c.me.name,c.player?.name].filter(Boolean).join(' · ')))
    intro.append(heading)
    const nav=el('nav')
    for(const name of ['홈','내 시트','검수',...(c.player?['친구 PC']:[]),'추억','지침']){
      button(nav,name,()=>{page=name;render()},page===name)
    }
    intro.append(nav)
    if(page==='지침')guidePage(c,panel,side)
    if(page==='홈'){
      const s=panel('준비 현황')
      s.append(el('p',c.rules||'자유 설정'),el('p',c.me.name+' · '+(c.draft.name||'PC 미정')+' / '+c.status))
      if(c.player)s.append(el('p',c.player.name+' · '+(c.friend?.name||'PC 미정')))
      if(c.approved&&c.status!=='승인'){
        const d=el('details');d.append(el('summary','현재 적용 중인 승인판'));showSheet(d,c.approved);s.append(d)
      }
      button(s,['제출','보완 요청'].includes(c.status)?'검수 확인':'내 시트 열기',()=>{page=['제출','보완 요청'].includes(c.status)?'검수':'내 시트';render()},true)
      if(c.player)button(s,'친구 PC 보기',()=>{page='친구 PC';render()})
      const recent=panel('최근 기록')
      for(const e of c.log.slice(-3).reverse())recent.append(el('p',e.text,'tt-entry'))
      const m=panel('다음 약속',side)
      const next=field(m,'이야기 속 날짜와 시간',c.next)
      next.maxLength=120
      button(m,'약속 저장',()=>send('plan',{next:next.value}),true)
      if(c.next){
        m.append(el('p','확정된 약속 · '+c.next))
        button(m,'모였어요',()=>send('held'))
        button(m,'이번 회차 취소',()=>send('cancel'))
      }
      const b=panel('본편에서 기억하기',side)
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
      const inputs={},stats=el('div',null,'stats'),total=el('small'),grid=el('div',null,'tt-fields')
      s.append(grid)
      const read=()=>Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value.trim()]))
      const count=()=>{total.textContent='각 1~5 · 합계 '+['observe','talk','act'].reduce((n,k)=>n+Number(inputs[k].value),0)+' / 9'}
      for(const [k,name] of Object.entries(labels)){
        const stat=['observe','talk','act'].includes(k)
        const long=['intro','secret'].includes(k)
        const n=field(stat?stats:grid,name,source[k],stat?['','1','2','3','4','5'].map(v=>[v,v||'–']):null,long)
        if(long)n.parentElement.className='tt-long'
        n.maxLength=600
        n.oninput=()=>{drafts.set(key(),{rev:c.rev,values:read()});count()}
        inputs[k]=n
      }
      s.append(stats,total);count()
      const actions=el('div',null,'tt-actions');s.append(actions)
      button(actions,'초안 저장',()=>send('save',{sheet:read()}))
      button(actions,'제출하기',()=>send('submit',{sheet:read()}),true)
      if(['제출','보완 요청'].includes(c.status))button(actions,'검수로 이동',()=>{page='검수';render()})
      for(const h of [...c.history].reverse()){
        const d=el('details');d.append(el('summary','v'+h.version+' · '+h.status));showSheet(d,h.sheet);s.append(d)
      }
      cowrite(c,panel,side,read)
      const guide=panel('제작 조건',side)
      guide.append(el('p',c.rules||'자유 설정'),el('small','이름, 직업, 공개 소개는 필수예요. 관찰·교섭·행동에 총 9점을 배분하세요.'))
    }
    if(page==='검수'||page==='내 시트'){
      const s=panel(c.gm.name+'와의 검수 · '+c.status,page==='검수'?main:side)
      const thread=el('div',null,'tt-review')
      const records=c.log.filter(x=>x.private)
      if(!records.length)thread.append(el('p','시트를 제출하면 GM에게 검수를 요청할 수 있어요.'))
      for(const e of records.reverse())thread.append(el('p','v'+e.version+'  '+e.text,'tt-entry'))
      s.append(thread)
      if(c.status==='보완 요청'){
        const reply=field(s,'반론 또는 설명','',null,true)
        reply.maxLength=600
        button(s,'의견 남기기',()=>send('reply',{text:reply.value}))
      }
      if(['제출','보완 요청'].includes(c.status)){
        s.append(el('small','저장된 제출판과 비밀을 GM에게 전송합니다. 기본 연결 최대 2회 호출.'))
        button(s,'GM 검수 요청',()=>send('review'),true)
      }
      if(page==='검수'){
        button(s,'시트 보기',()=>{page='내 시트';render()})
        const saved=panel('저장된 시트 v'+c.version,side)
        if(c.draft.name)showSheet(saved,c.draft)
        else saved.append(el('p','아직 이름을 정하지 않았어요.'))
      }
    }
    if(page==='친구 PC'){
      const s=panel(c.player.name+'의 캐릭터')
      const mine=panel('나의 공개 시트',side)
      if(c.approved){
        const {secret,...shared}=c.approved
        showSheet(mine,shared)
      }else mine.append(el('p','아직 승인된 시트가 없어요.'))
      if(c.friend){s.append(el('p','“'+c.reason+'”'));showSheet(s,c.friend)}
      else{
        s.append(el('p','제작 조건과 승인된 내 시트의 공개 부분을 참고해요. 기본 연결 최대 2회 호출.'))
        button(s,'친구에게 작성 맡기기',()=>send('friend'),true)
      }
    }
    if(page==='추억'){
      const s=panel('함께 모인 날 '+c.meetings.filter(m=>m.held).length+'회')
      for(const e of [...c.log].reverse())s.append(el('small',new Date(e.at).toLocaleString('ko-KR')+(e.private?' · GM과 나':e.kind==='contribution'?' · 시트 작성':'')),el('p',e.text,'tt-entry'))
      const history=panel('모임 일정',side)
      history.append(el('p',c.next?'다음 약속 · '+c.next:'다음 약속이 없어요.'))
      for(const m of [...c.meetings].reverse())history.append(el('p',m.when+(m.held?' · 참석':' · 취소'),'tt-entry'))
    }
  }
  const switchOff=ctx.events.on('CHAT_SWITCHED',refresh)
  refresh()
  return ()=>{
    clearTimeout(timer)
    document.removeEventListener('keydown',escape)
    win.removeEventListener('resize',resize)
    offAction?.();action?.destroy?.();widget?.destroy?.()
    off?.();switchOff?.();unstyle?.();tab.destroy?.()
  }
}
