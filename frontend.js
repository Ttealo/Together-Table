import {responsePanel,generationNotice,responseCss} from './response-ui.js'
import {sheetKit} from './rules.js'
import {buildPicker,sheetEditor,sheetValues,playbookCss} from './sheet-ui.js'
import {versionPanel} from './version-ui.js'
import {scenarioCss} from './scenario-ui.js'
import {playDesk,growthPanel,playCss} from './play-ui.js'
import {roomDesk} from './room-ui.js'
import {planLabels} from './rooms.js'
import {startCss} from './start-ui.js'
import {ruleGuide,ruleGuideCss} from './guide-ui.js'
const css=playCss+scenarioCss+responseCss+playbookCss+startCss+ruleGuideCss+`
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
.tt-table .tt-proposal mark{background:#efce8e26;color:inherit;border-bottom:2px solid #efce8e;padding:0 2px}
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
.tt-table h4{margin:14px 0 3px;color:#f2d79c;font-size:14px}
.tt-table .tt-rule-summary{white-space:pre-line;padding:8px 0}
.tt-table .tt-mod{float:right;color:#efd096}
.tt-table .tt-warning{color:#ffd7a1}
.tt-table .tt-results:not(:empty){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:8px 0}
.tt-results>div{padding:8px;border-radius:7px;background:#162c24}
.tt-results strong{font-size:19px;color:#ffdc99}
.tt-results small:last-child{font-size:11px}
.tt-table .tt-desk{grid-template-columns:minmax(150px,.39fr) minmax(0,1.14fr) minmax(326px,1fr);gap:10px}
.tt-table .tt-desk>div{padding-bottom:0}
.tt-rail>strong{display:block;padding:12px 7px;color:#ecd09c;font-size:14px}
.tt-table .tt-rooms{display:flex;flex-direction:column}
.tt-rooms button{text-align:left;max-width:100%;overflow-wrap:anywhere}
.tt-rooms button[data-hint]::after{content:attr(data-hint);float:right;border-radius:5px;padding:1px 5px;background:#0b21162b;font-size:12px}
.tt-table .tt-meta{border-top:1px solid #385447;padding:16px 7px 0;margin-top:18px;font-size:14px}
.tt-meta p{font-size:13px;color:#d2e2d8}
.tt-window .tt-mobile-tabs{display:none}
.tt-table .tt-chat{padding:0;overflow:hidden;margin:0;display:flex;flex-direction:column;min-height:0;height:100%;background:#162e26}
.tt-table .tt-room-head,.tt-table .tt-reflect,.tt-table .tt-recipient{display:flex;justify-content:space-between;gap:6px;align-items:center;flex-wrap:wrap}
.tt-table .tt-room-head{padding:13px 17px;border-bottom:1px solid #385447;background:#20392f}
.tt-table .tt-room-head h3{margin:0;padding:0;border:0}
.tt-table .tt-feed{padding:12px 17px;overflow:auto;overscroll-behavior:contain;flex:1;min-height:78px;scrollbar-color:#547261 transparent}
.tt-table .tt-memory{padding:6px 10px;border-radius:8px;background:#0e211a;font-size:13px;margin:0 0 10px}
.tt-table .tt-memory p{margin-top:9px}
.tt-table .tt-message{display:flex;flex-direction:column;align-items:flex-start;margin-bottom:9px}
.tt-table .tt-message p{max-width:90%;background:#2c493e;padding:9px 13px;border-radius:2px 14px 14px;margin:3px 0;line-height:1.6}
.tt-table .tt-mine{align-items:flex-end}
.tt-table .tt-mine p{background:#d8eacd;color:#14271e;border-radius:14px 2px 14px 14px}
.tt-table .tt-divider{text-align:center;color:#d9bd84;margin:14px 0}
.tt-table .tt-empty{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;min-height:100%;padding:12px 6px}
.tt-table .tt-empty strong{font-size:18px;color:#ffdf9c}
.tt-table .tt-compose{background:#20392f;padding:9px 15px 12px;border-top:1px solid #3c594e}
.tt-table .tt-compose small{font-size:12px}
.tt-table .tt-recipient label{display:flex;align-items:center;gap:8px;margin:0}
.tt-table .tt-recipient select{width:auto;max-width:160px;font-size:13px;margin:0;padding:5px 8px}
.tt-table .tt-chat-actions{display:flex;gap:8px;padding:5px 0}
.tt-table .tt-chat-actions textarea{margin:0;min-height:60px;max-height:20vh}
.tt-table .tt-chat-actions button{margin:0;white-space:nowrap;padding:8px 14px}
.tt-table .tt-reflect button{margin:3px 0;font-size:13px;padding:6px 9px;color:#ffdda0}
.tt-table .tt-reflection{border-color:#c9a565}
.tt-table .tt-desk>div:not(:has(.tt-reflection)) .tt-actions{position:sticky;bottom:0;background:#20392f;padding:8px 0}
.tt-table .tt-desk label{min-width:0}
.tt-table .tt-desk .tt-locks{gap:1px}
.tt-table .tt-desk .tt-fields{gap:0 10px}
@container (max-width:1000px) and (min-width:821px){
  .tt-window .tt-desk{grid-template-columns:135px minmax(0,1fr) minmax(305px,1fr);gap:5px}
  .tt-window .tt-desk section:not(.tt-chat){padding:12px}
  .tt-window .tt-compose{padding:8px}
  .tt-window .tt-recipient{gap:3px}
}
.tt-table:not(.tt-window) .tt-rooms{flex-direction:row;flex-wrap:wrap}
.tt-table:not(.tt-window) .tt-chat{max-height:85vh}
.tt-table:not(.tt-window) .tt-meta,.tt-table:not(.tt-window) .tt-rail>strong{display:none}
.tt-table:not(.tt-window) .tt-desk:not(.tt-document)>div:last-child,.tt-table:not(.tt-window) .tt-document>div:nth-child(2){display:none}
@container (max-width:820px){
  .tt-window .tt-desk{display:block}
  .tt-window .tt-rooms,.tt-window .tt-mobile-tabs{display:flex;flex-direction:row;flex-wrap:wrap}
  .tt-window .tt-mobile-tabs button{flex:1;margin-bottom:8px}
  .tt-window .tt-desk:not(.tt-document)>div:last-child,.tt-window .tt-document>div:nth-child(2),.tt-window .tt-meta,.tt-window .tt-rail>strong{display:none}
  .tt-window .tt-body:has(.tt-desk:not(.tt-document)){display:flex}
  .tt-window .tt-desk:not(.tt-document){display:flex;flex:1 0 405px}
  .tt-window .tt-desk:not(.tt-document)>div:nth-child(2){min-height:0;flex:1}
  .tt-window .tt-intro nav{gap:1px}
  .tt-window .tt-intro nav button{font-size:12px;padding:7px 5px;margin:2px 1px 2px 0}
  .tt-window .tt-desk .tt-chat{height:100%}
  .tt-window .tt-desk .tt-fields{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tt-window .tt-room-head{padding:10px}
  .tt-window .tt-feed{padding:10px}
  .tt-window .tt-compose{padding:8px 10px}
  .tt-window .tt-desk .tt-rooms button{font-size:12px;padding:7px;margin:2px 3px 2px 0}
}
`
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
  let chat='',list=[],cards=[],active='',page='준비방',waiting='',timer,pending=''
  const drafts=new Map()
  const editing=new Map(),desks=new Map()
  // Per table: which sheet chapters are open and where the page was, kept
  // while the rulebook is open so coming back lands in the same place.
  const sheetViews=new Map()
  const sheetView=k=>{if(!sheetViews.has(k))sheetViews.set(k,{opened:new Map(),scroll:[]});return sheetViews.get(k)}
  let guideQuery=''
  // Where a rulebook link was pressed: that page and its scroll positions.
  let guideFrom=null
  // The scrolling box differs by host: the floating window scrolls .tt-body,
  // a drawer or page scrolls an ancestor.
  function scroller(){
    for(let n=body;n;n=n.parentElement){
      const y=win.getComputedStyle(n).overflowY
      if(n.scrollHeight>n.clientHeight&&(y==='auto'||y==='scroll'))return n
    }
    return document.scrollingElement||document.documentElement
  }
  // A wide window scrolls each column on its own, a narrow one the outer box.
  // Keep both so the sheet returns where it was at any width.
  const scrollBoxes=()=>[scroller(),...body.querySelectorAll('.tt-columns>div')]
  const saveScroll=()=>scrollBoxes().map(n=>n.scrollTop)
  const restoreScroll=list=>scrollBoxes().forEach((n,i)=>{n.scrollTop=list[i]||0})
  // Destructive actions take two presses: the first arms the button and
  // explains what will be lost, the second sends.
  function confirm(parent,title,warning,action){
    const n=button(parent,title,()=>{
      if(n.dataset.armed){action();return}
      n.dataset.armed='1';n.textContent='한 번 더 눌러 '+title;n.classList.add('tt-danger')
      const hint=el('small',warning,'tt-warning');n.after(hint)
      setTimeout(()=>{if(n.isConnected){delete n.dataset.armed;n.textContent=title;n.classList.remove('tt-danger');hint.remove()}},6000)
    })
    return n
  }
  const ui={el,button,field,send,render,confirm,openPage:next=>{page=next;render()},busy:()=>!!waiting,hasLocalSheet:()=>Object.values(drafts.get(key())?.values||{}).some(Boolean)}
  const current=()=>ctx.getActiveChat?.()?.chatId||''
  const key=()=>chat+'|'+active
  const aiRequests=new Set(['talk','regenerate','reflect','review','friend','gmPrep','playGm','playFriend','recap'])
  let notice
  const requestKey=()=>'tt-'+Date.now()+'-'+Math.random().toString(36).slice(2)
  function clearRequest(){
    clearTimeout(timer)
    notice?.clear()
    notice=null
    waiting=''
    body.inert=false
    body.removeAttribute('aria-busy')
  }
  function displayFailure(message,packet){
    // The play table was drawn as 'GM at work'; redraw it with its retry.
    if(['playGm','playFriend'].includes(packet?.type))render()
    const box=el('div',null,'tt-failure'),info=el('div')
    info.append(el('strong',message))
    box.append(info)
    if(packet&&aiRequests.has(packet.type)){
      info.append(el('small','이전 답변과 편집 내용은 유지돼요. 다시 요청하면 추가 비용이 들 수 있어요.'))
      const retry=button(box,'다시 시도',()=>{
        if(packet.id===active&&packet.chatId===chat&&!waiting)send(packet.type,{},packet)
      },true)
      const changed=()=>{
        retry.disabled=true
        retry.textContent='수정한 내용으로 다시 요청하세요'
      }
      body.addEventListener('input',changed,{once:true})
      button(box,'응답 설정 열기',()=>{page='응답 설정';render()})
    }
    button(box,'확인',()=>note.replaceChildren())
    note.replaceChildren(box)
  }
  let currentPacket
  function send(type,data={},retry){
    if(waiting)return
    if(current()!==chat)return refresh()
    if(!chat){note.textContent='먼저 본편 채팅을 열어 주세요.';return}
    const c=list.find(x=>x.id===active)
    const isAI=aiRequests.has(type)
    const packet=retry||{requestId:requestKey(),type,chatId:chat,id:active,rev:c?.rev,...data,progress:isAI}
    waiting=packet.requestId
    currentPacket=packet
    pending=type
    body.inert=true
    body.setAttribute('aria-busy','true')
    const cancel=()=>ctx.sendToBackend({requestId:requestKey(),type:'stopGeneration',chatId:chat,id:active,target:packet.requestId})
    if(isAI)notice=generationNotice(c,type,packet,note,body,cancel,ui)
    else note.textContent=type==='modelList'?'모델 목록을 불러오는 중…':'처리 중…'
    const fail=message=>{
      if(!waiting||waiting!==packet.requestId)return
      clearRequest()
      displayFailure(message,packet)
    }
    timer=setTimeout(()=>{
      if(isAI)cancel()
      fail('처리 결과를 확인하지 못했어요. 새로고침으로 저장 상태를 확인할 수 있어요.')
    },isAI?165000:120000)
    try{ctx.sendToBackend(packet)}catch{fail('확장에 요청을 전달하지 못했어요.')}
  }
  function refresh(){
    clearRequest()
    chat=current();list=[];cards=[];active='';page='준비방'
    render();send('open')
  }
  const off=ctx.onBackendMessage(msg=>{
    if(!waiting||msg.requestId!==waiting)return
    if(current()!==chat)return refresh()
    if(msg.progress){notice?.progress(msg.progress);return}
    const req=waiting
    clearRequest()
    if(!msg.ok){
      displayFailure(msg.error||'처리에 실패했어요.',currentPacket)
      if(pending==='talk')body.querySelector('.tt-text')?.focus({preventScroll:true})
      return
    }
    note.textContent=''
    if(pending==='connectionList'||pending==='modelList'){
      const form=editing.get(key())
      if(!form)return
      if(pending==='connectionList')form.connections=msg.connections
      else (form.models??=new Map()).set(msg.connectionId,msg.models)
      render()
      return
    }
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
    if(pending==='readGmNote'){
      const desk=desks.get(key())
      if(desk&&desk.focus===msg.note?.focus){
        desk.notes.set(desk.focus,msg.note)
        render()
      }
      return
    }
    const previous=list.find(x=>x.id===active)
    const sheetScroll=body.querySelector('.tt-desk>div:last-child')?.scrollTop
    list=msg.list
    if(msg.cards)cards=msg.cards
    if(list.some(c=>c.id===req)){active=req;page='준비방'}
    const c=list.find(x=>x.id===active)
    if(pending==='chooseBuild')drafts.delete(key())
    if(pending==='useVersion'){
      if(currentPacket.kind==='sheet')drafts.delete(key())
      if(currentPacket.kind==='guides')editing.delete(key())
    }
    if(pending==='settings'&&c){
      const last=editing.get(key())
      editing.set(key(),{guides:{...c.guides},scope:last?.scope,connections:last?.connections,models:last?.models})
    }
    const desk=desks.get(key())
    if(desk){
      if(pending==='talk'){desk.forms[desk.room].text='';delete desk.forms[desk.room].editing}
      if(pending==='useVersion'&&currentPacket.kind==='plan')delete desk.planDraft
      if(['reflect','applyReflection'].includes(pending))desk.document=true
      if(pending==='editPlan')delete desk.planDraft
      if(pending==='editStory')delete desk.storyDraft
      if(pending==='addSession')desk.focus=c.sessions.at(-1).id
      if(pending==='saveGmNote')desk.notes.delete(currentPacket.focus)
      if(pending==='deleteSession')desk.notes?.delete(currentPacket.focus)
      if(pending==='chooseBuild')desk.doc='sheet'
      if(pending==='playSay')delete desk.playText
      if(pending==='startSession')delete desk.prep
      if(pending==='playCorrect'){delete desk.fixWhy;delete desk.fixing}
    }
    // Only a chosen sheet or pick change saves the sheet; then the local
    // edits went with it. Otherwise unsaved sheet edits stay on screen.
    const applied=pending==='applyReflection'&&currentPacket.fields.some(t=>/^(sheet|pick)\./.test(t))
    const draft=drafts.get(key())
    if(c&&draft){
      if(applied||JSON.stringify(c.draft)===JSON.stringify(draft.values))drafts.delete(key())
      else if(previous?.rev===draft.rev && JSON.stringify(c.draft)===JSON.stringify(previous.draft))draft.rev=c.rev
    }
    render()
    if(pending==='talk'||pending==='regenerate'){
      const input=body.querySelector('.tt-text')
      const column=body.querySelector('.tt-desk>div:last-child')
      if(column)column.scrollTop=sheetScroll||0
      input?.focus({preventScroll:true})
    }
    if(pending==='applyReflection')note.textContent=applied?'선택한 내용을 반영해 시트를 저장했어요.':
      currentPacket.fields.some(t=>/^(scenario|session)\./.test(t))?'선택한 공개 원고를 반영했어요. 내 시트는 그대로예요.':
      currentPacket.fields.length?'캠페인·룰에 반영했어요. 내 시트는 그대로예요.':'이 방의 기억만 갱신했어요.'
    if(pending==='settings')note.textContent='이 모임의 연결·모델과 지침을 저장했어요.'
    if(pending==='editStory')note.textContent='공개 원고를 저장했어요.'
    if(pending==='deleteSession')note.textContent='회차 초안을 지웠어요.'
    if(pending==='deletePart')note.textContent='공개 재료를 지웠어요.'
    if(pending==='saveGmNote'||pending==='gmPrep')note.textContent='비공개 GM 원고를 저장했어요.'
    if(pending==='editPlan')note.textContent='캠페인을 저장했어요.'
    if(pending==='chooseBuild')note.textContent='기준 룰을 바꿨어요.'
    if(pending==='deleteMessage')note.textContent='메시지를 지웠어요.'
    if(pending==='removeFriend')note.textContent='친구 PC를 지웠어요.'
    if(pending==='deleteTable')note.textContent='모임을 삭제했어요.'
    if(pending==='useVersion')note.textContent=currentPacket.versionId+'번 판을 지금 내용으로 바꿨어요. 이 판만 AI에게 전해요.'
    if(pending==='submit')note.textContent=c?.status==='제출'?'v'+c.version+' 제출판을 저장했어요. GM 검수를 요청할 수 있어요.':'바뀐 내용이 없어 v'+c?.version+' '+c?.status+' 그대로예요.'
    if(pending==='save')note.textContent=c?.status==='작성 중'?'초안을 저장했어요.':'바뀐 내용이 없어 v'+c?.version+' '+c?.status+' 그대로예요.'
    if(pending==='playCorrect')note.textContent='정정을 기록했어요. 주사위는 그대로예요.'
    if(pending==='pauseSession')note.textContent='잠시 중단했어요. 언제든 이어서 할 수 있어요.'
    if(pending==='levelUp')note.textContent='레벨을 올렸어요. 다음 회차부터 반영돼요.'
    if(pending==='closeSession')note.textContent='회차를 마쳤어요. 확정한 사실과 경험치를 남겼어요.'
    if(pending==='recap')note.textContent='회고를 정리했어요. 다시 확인할 원고는 시나리오에 표시돼요.'
    // Saved steps that hand the turn to the GM ask for the GM's reply next;
    // a closed session asks for its recap. A failure leaves a retry button.
    const played=c?.sessions?.find(s=>s.id===currentPacket.session||s.id===currentPacket.focus)
    // After harm the GM is asked again to tell what the engine rolled.
    if(['startSession','playSay','playRoll','playPick','playChoose','playDeal','playFriend','playGm'].includes(pending)&&played?.status==='live'&&played.play.wait==='gm'){
      send('playGm',{session:played.id})
      // Redraw once so the table shows the GM at work, not a retry button.
      if(waiting)render()
    }
    if(pending==='closeSession'&&played?.status==='closed')send('recap',{session:played.id})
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

  function guidePage(c,panel,side){
    const id=key()
    if(!editing.has(id))editing.set(id,{guides:{...c.guides}})
    const form=editing.get(id)
    const overview=responsePanel(c,form,panel,side,ui)
    versionPanel(panel('응답 지침 판 기록',side),c,'guides',null,ui,{warning:'저장하지 않은 지침 편집은 사라져요.'})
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
    const save=panel('이 모임에 적용',side)
    overview.before(save)
    summary()
    save.append(selected,el('small','연결·모델·지침과 프리셋 선택을 함께 저장해요. 검토 중인 반영 제안은 그대로 유지돼요.'))
    button(save,'응답 설정 저장',()=>send('settings',{guides:form.guides,selection:form.selection,responses:form.responses}),true)
    button(save,'편집 취소',()=>{editing.delete(id);render()})
  }
  function lockButtons(parent,c,kit){
    const group=el('div',null,'tt-locks')
    const locks=c.locks||[]
    for(const [k,label] of Object.entries(kit.editable)){
      const fixed=locks.includes(k)
      const btn=button(group,(fixed?'🔒 ':'')+label,()=>send('locks',{locks:fixed?locks.filter(x=>x!==k):[...locks,k]}),fixed)
      btn.setAttribute('aria-pressed',String(fixed))
    }
    parent.append(group)
  }
  function render(){
    // A request in flight keeps its progress notice (the roll show
    // re-renders while the GM is still answering).
    if(!waiting)note.replaceChildren()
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
    if(!c||c.unavailable){
      intro.append(el('h2','내 모임'),el('small','현재 채팅에 연결된 캠페인 · '+list.length+'개'))
      if(!list.length){
        const welcome=panel('첫 모임을 열어 보세요')
        welcome.classList.add('tt-welcome')
        welcome.append(el('p','진행을 맡을 GM과 함께할 친구를 고르세요.\n모임을 열면 내 시트를 쓰고 친구가 만든 PC도 살펴볼 수 있어요.'))
      }
      for(const x of list){
        const item=panel(x.title)
        if(x.unavailable){
          item.append(el('small','이 판의 룰이나 양식을 열 수 없어요. 저장 자료는 그대로 보존했어요.'))
          continue
        }
        item.append(el('small',sheetKit(x.build).rule.name))
        if(x.rules)item.append(el('p',x.rules.slice(0,160)+(x.rules.length>160?'…':'')))
        item.append(el('p','GM '+x.gm.name+' · '+x.status))
        if(x.next)item.append(el('small','다음 약속 · '+x.next))
        const actions=el('div',null,'tt-row')
        item.append(actions)
        button(actions,'이어가기',()=>{active=x.id;page='준비방';render()},true)
        confirm(actions,'모임 삭제','대화·시트·기록이 모두 사라지고 되돌릴 수 없어요.',
          ()=>send('deleteTable',{id:x.id,rev:x.rev,title:x.title}))
      }
      const s=panel('새 모임',side)
      const title=field(s,'모임 이름'),rules=field(s,'장르와 제작 조건','',null,true)
      title.maxLength=80;rules.maxLength=2000
      const gm=field(s,'진행자 GM',cards[0]?.[0]||'',cards)
      const friend=field(s,'같이 할 친구','',[['','나와 GM만'],...cards])
      const selected=buildPicker(s,ui)
      button(s,'모임 열기',()=>send('create',{...selected(),title:title.value,rules:rules.value,gm:gm.value,player:friend.value}),true)
      return
    }
    const kit=sheetKit(c.build)
    const showSheet=(node,sheet)=>sheetValues(node,kit,sheet,ui)
    button(intro,'← 내 모임',()=>{active='';render()})
    const heading=el('div')
    heading.append(el('h2',c.title),el('small','GM '+c.gm.name+'  /  '+[c.me.name,c.player?.name].filter(Boolean).join(' · ')))
    intro.append(heading)
    const nav=el('nav')
    const hasGuide=!!kit.start
    const openGuide=(query='')=>{
      if(page==='내 시트')sheetView(key()).scroll=saveScroll()
      guideFrom={page,scroll:saveScroll()}
      guideQuery=typeof query==='string'?query:'';page='룰북';render()
    }
    const pages=['준비방','내 시트',...(hasGuide?['룰북']:[]),...(c.player?['친구 PC']:[]),'모임 기록','응답 설정']
    if(!pages.includes(page))page='준비방'
    for(const name of pages){
      button(nav,name,()=>{page=name;guideFrom=null;render()},page===name)
    }
    intro.append(nav)
    if(page==='룰북'){
      const query=guideQuery
      guideQuery=''
      const from=guideFrom?.page==='준비방'?guideFrom:{page:'내 시트',scroll:sheetView(key()).scroll}
      ruleGuide(kit,drafts.get(key())?.values||c.draft,panel,side,ui,()=>{
        guideFrom=null
        page=from.page;render()
        restoreScroll(from.scroll)
      },{query,back:from.page==='준비방'?'준비방으로 돌아가기':'내 시트로 돌아가기'})
    }
    if(page==='응답 설정')guidePage(c,panel,side)
    const deskState=desks.get(key())
    const localSheet=()=>drafts.get(key())?.values||c.draft
    const live=c.sessions?.find(s=>s.status==='live')
    if(page==='준비방'&&live&&!deskState?.prep){
      if(!desks.has(key()))desks.set(key(),{forms:{}})
      playDesk(c,kit,live,desks.get(key()),cols,main,side,ui)
    }else if(page==='준비방'&&['plan','story'].includes(deskState?.doc)){
      roomDesk(c,kit,deskState,cols,main,side,localSheet,ui)
    }else if(page==='내 시트'||page==='준비방'){
      const desk=page==='준비방'
      const draft=drafts.get(key())
      const source=draft?.values||c.draft
      const s=panel(desk?'내 시트 · '+(source.name||'PC 미정')+' / '+c.status:'시트 v'+c.version+' · '+c.status,desk?side:main)
      s.append(el('small',kit.rule.name+' · '+kit.form.name+'  /  * 필수'))
      if(draft&&draft.rev!==c.rev)s.append(el('p','저장본이 바뀌었어요. 아래는 보관된 내 편집본입니다. 저장 전에 비교해 주세요.'))
      if(draft){
        const d=el('details');d.append(el('summary','저장 전 편집 중 · 저장본 보기'));showSheet(d,c.draft);s.append(d)
        button(d,'저장본으로 되돌리기',()=>{drafts.delete(key());render()})
      }
      if(desk){
        if(!desks.has(key()))desks.set(key(),{forms:{}})
        const state=desks.get(key())
        const locks=el('details')
        locks.append(el('summary','AI 편집 잠금 · '+(c.locks?.length||0)+'칸'))
        locks.open=!!state.locks
        locks.ontoggle=()=>{state.locks=locks.open}
        lockButtons(locks,c,kit)
        s.append(locks)
      }
      const choices=list.filter(x=>x.approved&&x.id!==c.id&&x.build.formId===kit.form.id&&x.build.ruleId===kit.rule.id)
      if(choices.length){
        const copy=field(s,'다른 모임의 승인 시트 복사','',[['','선택하세요'],...choices.map(x=>[x.id,x.title+' · '+x.approved.name])])
        copy.onchange=()=>{
          const x=choices.find(v=>v.id===copy.value)
          if(x){drafts.set(key(),{rev:c.rev,values:kit.read(kit.visible(x.approved))});render()}
        }
      }
      if(c.legacy){
        const old=el('details',null,'tt-legacy')
        old.append(el('summary','이전 양식 메모 · '+c.legacy.form))
        old.append(el('small','0.7.0에서 양식을 하나로 합치며 새 양식에 없는 칸을 여기에 보존했어요. 필요한 내용은 위 칸으로 옮겨 적거나 대화 반영으로 옮기세요. 승인판과 이력은 그대로예요.'))
        for(const [label,notes] of [['초안',c.legacy.draft],['승인판',c.legacy.approved]])if(notes){
          old.append(el('h4',label))
          for(const [k,v] of notes)old.append(el('small',k),el('p',v))
        }
        s.append(old)
      }
      versionPanel(s,c,'sheet',kit,ui,{warning:['저장하지 않은 시트 편집은 사라져요.',
        c.status!=='작성 중'&&'제출·승인판은 이력에 남고 고른 판이 새 초안이 돼요. 다시 제출해 검수받아야 해요.'].filter(Boolean).join(' ')})
      // The room's proposal preview listens to edits made beside it.
      let onSheet=null
      const read=sheetEditor(s,kit,source,c.friend,values=>{drafts.set(key(),{rev:c.rev,values});onSheet?.()},{...ui,openGuide,opened:sheetView(key()).opened})
      const actions=el('div',null,'tt-actions');s.append(actions)
      button(actions,'초안 저장',()=>send('save',{sheet:read()}))
      button(actions,'제출하기',()=>send('submit',{sheet:read()}),true)
      // The review request sits beside the submit button in 준비방 too.
      if(desk&&['제출','보완 요청'].includes(c.status)){
        const ask=el('div',null,'tt-review-ask')
        ask.append(el('small','v'+c.version+' · '+c.status+' · 저장된 제출판과 비밀을 GM에게 보내요.'))
        button(ask,'GM 검수 요청',()=>send('review'),true)
        s.append(ask)
      }
      for(const h of [...c.history].reverse()){
        const d=el('details');d.append(el('summary','v'+h.version+' · '+h.status));showSheet(d,h.sheet);s.append(d)
      }
      if(desk){
        roomDesk(c,kit,desks.get(key()),cols,main,side,read,{...ui,watchSheet:f=>{onSheet=f}})
      }else{
        const guide=panel('제작 조건',side)
        guide.append(el('p',c.rules||'자유 설정'),el('small',kit.summary))
        button(guide,'준비방에서 의논하기',()=>{page='준비방';if(deskState)deskState.doc='sheet';render()},true)
      }
    }
    if(page==='내 시트'){
      growthPanel(c,kit,side,ui)
      const s=panel(c.gm.name+'와의 검수 · '+c.status,side)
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
        s.append(el('small','저장된 제출판과 비밀을 GM에게 전송합니다. 응답 설정에 따라 최대 2회 호출.'))
        button(s,'GM 검수 요청',()=>send('review'),true)
      }
    }
    if(page==='친구 PC'){
      const s=panel(c.player.name+'의 캐릭터')
      const mine=panel('나의 공개 시트',side)
      if(c.approved){
        const shared=kit.visible(c.approved)
        showSheet(mine,shared)
      }else mine.append(el('p','아직 승인된 시트가 없어요.'))
      if(c.friend){
        s.append(el('p','“'+c.reason+'”'));showSheet(s,c.friend)
        const actions=el('div',null,'tt-row')
        s.append(actions)
        button(actions,'친구 PC 다시 받기',()=>send('friend',{again:true}))
        confirm(actions,'친구 PC 지우기','지우면 친구가 처음부터 다시 만들어요.',()=>send('removeFriend'))
        s.append(el('small','다시 받기는 새 PC가 검사를 통과한 뒤에만 바꿔요. 최대 2회 호출.'))
      }
      else{
        s.append(el('p','제작 조건과 승인된 내 시트의 공개 부분을 참고해요. 응답 설정에 따라 최대 2회 호출.'))
        button(s,'친구에게 작성 맡기기',()=>send('friend'),true)
      }
      // Kept friend PCs can be brought back without a new AI request,
      // also after the current one was removed.
      if(c.versions?.friend?.list.length)versionPanel(s,c,'friend',kit,ui)
    }
    if(page==='모임 기록'){
      const s=panel('준비 현황')
      s.append(el('h4',kit.rule.name+(kit.changes.length?' · '+kit.changes.join(' / '):'')),el('small',kit.summary))
      for(const [k,label] of Object.entries(planLabels))if(c.plan?.[k])s.append(el('small',label),el('p',c.plan[k]))
      button(s,'GM과 캠페인 의논하기',()=>{
        if(!desks.has(key()))desks.set(key(),{forms:{}})
        Object.assign(desks.get(key()),{room:'gm',doc:'plan',document:false})
        page='준비방';render()
      })
      if(kit.rule.credit)s.append(el('small',kit.rule.credit))
      s.append(el('p',c.rules||'자유 설정'),el('p',c.me.name+' · '+(c.draft.name||'PC 미정')+' / '+c.status))
      if(c.player)s.append(el('p',c.player.name+' · '+(c.friend?.name||'PC 미정')))
      if(c.approved&&c.status!=='승인'){
        const d=el('details');d.append(el('summary','현재 적용 중인 승인판'));showSheet(d,c.approved);s.append(d)
      }
      button(s,'내 시트 열기',()=>{page='내 시트';render()},true)
      const all=panel('함께 모인 날 '+c.meetings.filter(m=>m.held).length+'회 · 기록')
      for(const e of [...c.log].reverse())all.append(el('small',new Date(e.at).toLocaleString('ko-KR')+(e.private?' · GM과 나':e.kind==='contribution'?' · 대화 반영':'')),el('p',e.text,'tt-entry'))
      const m=panel('다음 약속',side)
      const next=field(m,'이야기 속 날짜와 시간',c.next)
      next.maxLength=120
      button(m,'약속 저장',()=>send('plan',{next:next.value}),true)
      if(c.next){
        m.append(el('p','확정된 약속 · '+c.next))
        button(m,'모였어요',()=>send('held'))
        button(m,'이번 회차 취소',()=>send('cancel'))
      }
      for(const x of [...c.meetings].reverse())m.append(el('p',x.when+(x.held?' · 참석':' · 취소'),'tt-entry'))
      if(c.preparation){
        const prep=c.preparation
        const memory=panel(prep.session+'회차 준비 기억',side)
        memory.append(el('small','제출한 시트 v'+prep.version+' · '+prep.status),el('p',prep.summary))
        if(prep.version!==c.version)memory.append(el('small','지금 쓰는 초안은 제출한 뒤에 반영돼요.'))
      }
      const b=panel('본편에서 기억하기',side)
      const mode=field(b,'같은 채팅의 참가자와 공유',c.mode,[['off','끄기'],['line','한 줄'],['detail','관련 요약']])
      mode.onchange=()=>send('mode',{mode:mode.value})
      b.append(el('small','관련 요약은 GM 단독 채팅에 최근 검수 대화도 전달해요.'))
    }
  }
  const switchOff=ctx.events.on('CHAT_SWITCHED',refresh)
  refresh()
  return ()=>{
    clearRequest()
    document.removeEventListener('keydown',escape)
    win.removeEventListener('resize',resize)
    offAction?.();action?.destroy?.();widget?.destroy?.()
    off?.();switchOff?.();unstyle?.();tab.destroy?.()
  }
}
