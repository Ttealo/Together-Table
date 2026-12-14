import {itemLine} from './starting.js'
import {pickCount} from './choices.js'
import {dwMoves} from './dw-moves.js'
import {dwGear} from './dw-gear.js'
import {dwSpells,spellState} from './dw-spells.js'

export const ruleGuideCss=`
.tt-table .tt-book{--ink:#f5dfb6;--rule:#486458;--paper:#192f27;line-height:1.65;word-break:keep-all;overflow-wrap:anywhere}
.tt-table .tt-book h3{color:var(--ink);border-bottom:1px solid var(--rule);font:700 20px/1.5 "Batang",serif;letter-spacing:.01em;padding-bottom:9px}
.tt-table .tt-book .tt-book-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(122px,100%),1fr));gap:4px 12px}
.tt-book-fields label{min-width:0}
.tt-table .tt-book nav{border-block:1px solid var(--rule);gap:4px;margin:13px 0;padding:7px 0}
.tt-table .tt-book nav button{margin:0;border-color:transparent;background:transparent;padding:6px 9px}
.tt-table .tt-book nav button.on{background:#ebd2a0;color:#203328}
.tt-table .tt-book nav button:hover{border-color:var(--ink)}
.tt-table .tt-book h4{display:flex;align-items:center;gap:12px;font:700 18px/1.65 "Batang",serif;color:var(--ink);margin:18px 0 8px}
.tt-book h4::after{content:"";height:1px;flex:1;background:var(--rule)}
.tt-table .tt-book .tt-leaf{border-left:2px solid #c5a670;padding:12px 16px;background:var(--paper);border-radius:0 9px 9px 0;margin:14px 0}
.tt-table .tt-book .tt-leaf p{margin:3px 0 0}
.tt-table .tt-book .tt-book-entry{padding:10px 0;border-top:1px solid #3d564a}
.tt-table .tt-book .tt-book-entry:first-child{border:0}
.tt-table .tt-book .tt-book-entry b{display:block;color:#f9eace}
.tt-table .tt-book .tt-book-entry p{font-size:14px;color:#d3e4da;margin:2px 0 0;white-space:pre-line}
.tt-table .tt-book details{margin:0;padding:10px 0;border-top:1px solid #3d564a}
.tt-table .tt-book details>div{margin:7px 0 0;padding:6px 14px;background:var(--paper);border-radius:8px}
.tt-table .tt-book details small{margin-top:6px}
.tt-table .tt-book .tt-flag{font-size:12px;letter-spacing:.1em;color:#edc985}
.tt-table .tt-book a{display:inline-block;margin:7px 12px 0 0;color:#f5d9a7;text-decoration:underline;text-underline-offset:.25em}
.tt-table .tt-book [aria-live]{font-size:13px;color:#c9dfd0}
.tt-table .tt-book .tt-book-hit{display:block;text-align:left;width:100%;padding:10px 12px}
.tt-table .tt-book .tt-book-hit small{font-weight:400}
`

// Keep the book independent from the editable draft. The same entries
// provide the chapter list and the search index for all eight classes.
export function ruleGuide(kit,source,panel,side,{el,button,field},goBack,{query='',back='내 시트로 돌아가기'}={}){
  const data=kit.start?.data||{moves:dwMoves,gear:dwGear,spells:dwSpells}
  const rows=kit.rule.choices.rows
  const first=rows.find(row=>row.job===source?.job)||rows[0]
  const book=panel('던전월드  ·  처음 만드는 모험가')
  const profile=panel('직업 미리보기',side)
  const rules=panel('우리 모임의 기준',side)
  const credits=panel('더 읽어 보기',side)
  for(const box of [book,profile,rules,credits])box.classList.add('tt-book')
  const fields=el('div',null,'tt-book-fields')
  const options=values=>values.map(v=>[v,v])
  const job=field(fields,'살펴볼 직업',first.job,options(rows.map(row=>row.job)))
  const race=field(fields,'종족',first.race.includes(source?.race)?source.race:first.race[0],options(first.race))
  const search=field(fields,'책 전체에서 찾기')
  search.type='search'
  search.placeholder='예) 하중, 결연, 주문서'
  book.append(fields,el('small','이곳에서 직업과 종족을 바꿔 봐도 내 시트는 그대로예요.'))
  const chapters=['첫걸음','능력과 판정','직업과 액션','주문','장비']
  const nav=el('nav'),page=el('div',null,'tt-book-page'),profileBody=el('div')
  nav.setAttribute('aria-label','던전월드 안내 목차')
  book.append(nav,page)
  profile.append(profileBody)
  button(profile,back,goBack,true)
  rules.append(el('strong',kit.form.name),el('p',kit.summary))
  if(!kit.start)rules.append(el('small','이 양식에서는 직업 자료를 참고해 직접 메모하고 GM과 확인해 주세요.'))
  credits.append(el('small',kit.rule.credit),el('small','1레벨 캐릭터를 만드는 데 필요한 부분을 간추리고 예시를 덧붙였어요.'))
  const base='https://sites.google.com/view/dwtemporary/'
  for(const [label,url] of [['한국어 공개판',base],['캐릭터 만들기',base+'캐릭터-만들기'],
    ['직업별 원문',base+'직업'],['CC BY 3.0','https://creativecommons.org/licenses/by/3.0/deed.ko']]){
    const link=el('a',label)
    link.href=url;link.target='_blank';link.rel='noopener noreferrer'
    credits.append(link)
  }
  let chapter=0
  const tabs=chapters.map((title,i)=>button(nav,title,()=>open(i)))
  const entry=(name,detail)=>({name,detail})
  const section=(name,hint,items=[])=>({name,hint,items})
  function group(g,groups){
    const parent=groups.find(other=>other.key===g.when?.key)
    const choice=parent?.options?.find(o=>o.id===g.when.id)
    const count=g.text?(g.min?'직접 작성':'선택 메모'):g.countBy?'앞선 선택에 따라 개수 결정':
      pickCount(g)+' 선택'
    const terms=[choice?parent.label+'에서 '+choice.label+' 선택 시':'',g.excludeKey?'처음 고른 것과 다른 항목을 골라요.':'',g.hint].filter(Boolean)
    return section(g.label+' · '+count,terms.join(' / '),(g.options||[]).map(o=>{
      const label=o.level==null?o.label:o.label+' · '+o.level+'레벨'
      return entry(label,[o.detail,...(o.items||[]).map(itemLine)].filter(Boolean).join('\n'))
    }))
  }
  const firstSteps=[
    section('01　어떤 장면이 끌리나요?','여러분이 연기할 모험가를 PC, 세상을 묘사하고 질문을 건네는 진행자를 GM이라고 해요. 이 정도 한마디로 시작해 볼까요?\n“사라진 뱃사공을 찾으러 왔어요. 그런데 마을 사람들이 제 얼굴을 알아보네요.”'),
    section('02　한 사람을 그려 보세요','이야기에서 하고 싶은 일을 먼저 정해 보세요. 직업과 종족을 고른 뒤 동료가 처음 알아볼 외모나 말버릇을 적으면 첫인상이 생겨요.'),
    section('03　자주 쓸 능력을 골라요','여섯 수치를 한 번씩 나눠 주세요. 자주 해 보고 싶은 액션에서 어떤 수정치를 쓰는지 살펴보면 배치하기 쉬워요.'),
    section('04　모험에 챙겨 갈 것','시작 액션에서 필요한 선택을 하고, 주문을 쓰는 직업이라면 준비할 목록을 정하세요. 마지막으로 장비 묶음을 고르고 하중을 확인해요.'),
    section('05　동료에게 한 가지 물어보세요','“우리가 막배를 놓쳤던 그날을 인연으로 써도 될까?”처럼 상대가 답할 여지를 주세요. 같은 상대와 맺은 인연은 내 시트에서 그 사람을 언급한 인연의 수로 세요.'),
    section('06　준비방에서 초안을 다듬어요','대화 반영을 눌러 마음에 드는 칸만 고르세요. 직접 수정한 뒤 제출하면 GM이 검수해요. GM에게만 알릴 이야기는 비밀 칸에 적으세요.')
  ]
  // First-time words: when it comes up, what to decide now, one scene.
  const word=(name,when,decide,scene)=>entry(name,'언제 · '+when+'\n지금 정할 것 · '+decide+'\n예 · '+scene)
  const words=section('처음 보는 낱말','모르는 말이 나오면 여기서 먼저 찾아보세요. 언제 쓰는지, 지금 무엇을 정하면 되는지, 한 장면의 예 순서예요.',[
    word('액션','이야기 속 행동이 규칙에 적힌 조건과 맞을 때 그 규칙을 따라요.','따로 없어요. 시작 액션은 직업이 정해 줘요.',
      '“문틈으로 안쪽을 살펴볼게요.”라고 말하면 상황 파악 액션이 발동해 주사위를 굴려요.'),
    word('수정치','판정할 때 2d6에 더하는 값이에요. 능력 수치에서 나와요.','여섯 수치를 어디에 둘지 정해요. 자주 할 행동의 능력에 높은 수치를 두세요.',
      '민첩성 16이면 수정치 +2예요. 활을 쏠 때 주사위 합에 2를 더해요.'),
    word('하중','짐을 얼마나 무리 없이 들 수 있는지 볼 때 써요.','장비 묶음을 고르면 짐 무게가 자동으로 계산돼요.',
      '하중 9인데 짐이 10이 되면 무엇을 동료에게 맡길지 GM과 상의해요.'),
    word('장갑','공격을 맞아 피해를 받을 때 그만큼 줄여요.','보호구를 골라요. 갑옷 중 가장 높은 값에 방패 같은 추가 장갑을 더해요.',
      '장갑 1인 상태로 피해 4를 받으면 3만 받아요.'),
    word('주문서와 준비','마법사가 주문을 쓰기 전, 쉬면서 오늘 쓸 주문을 정할 때예요.','주문서에 1레벨 주문 세 개를 적고 그중 한두 개를 준비해요.',
      '“주문서는 배운 주문을 모아 둔 책이에요. 오늘 배에 오르기 전에 쓸 주문을 한두 가지 골라 볼까요?”'),
    word('예비','몇몇 액션이 성공했을 때 점수로 받아 두었다가 나중에 1점씩 써요.','따로 없어요. 받은 점수는 플레이 중에 기록해요.',
      '덫 전문가로 10+가 나오면 예비 3점. 복도를 지나며 “여기 덫이 있나요?”처럼 한 번에 하나씩 물어요.'),
    word('결연한 땅','드루이드가 어떤 동물로 변신할 수 있는지 정할 때예요.','땅 하나와 몸에 남는 증표를 정해요.',
      '악취 나는 늪과 결연했다면 늪거북이 되어 물속 길을 먼저 살펴볼 수 있어요.'),
    word('인연','동료와 어떤 사이인지 이야기할 때, 회차가 끝나 관계를 돌아볼 때예요.','인연 칸에 한 줄에 하나씩 적고, 상대에게 그렇게 써도 되는지 물어보세요.',
      '“아침은 내게서 중요한 비밀을 감추고 있다.” 다음 회차에 그 비밀을 캐묻는 장면이 생겨요.'),
    word('가치관','내 인물이 믿는 것을 행동으로 보여 줄 때예요. 회차가 끝날 때 그렇게 행동했다면 경험치를 받아요.',
      '직업마다 정해진 가치관 중 하나를 고르고, 그걸 드러낼 행동을 적어요.','중립 마법사가 유적 문양의 뜻을 밝혀내면 가치관대로 행동한 거예요.')
  ])
  const basics=[
    section('능력치와 수정치','체력 13은 최대 HP에 13을 더해요. +체 판정에는 그 수치에 대응하는 수정치 +1만 더해요.',
      kit.rule.scores.distribution.map(n=>entry(n+'점', '수정치 '+(kit.modifier(n)>0?'+':'')+kit.modifier(n)))),
    section('어떤 때에 주사위를 굴리나요?','먼저 무엇을 어떻게 하는지 이야기해요. 특정 행동에 따라 적용하는 규칙을 액션이라고 해요. 보통 판정은 2d6, 즉 6면체 주사위 두 개의 합에 해당 수정치를 더해요.',
      [entry('10 이상','해당 액션의 10+ 결과를 확인하세요.'),
       entry('7~9','해내더라도 대가나 선택이 따를 수 있어요. 액션별 안내를 읽어 보세요.'),
       entry('6 이하','경험치 1점을 얻고, 어떤 일이 벌어지는지 GM의 이야기를 들어요.')]),
    section('예시 · 흔들리는 나무다리','“미끄러운 발판에서 균형을 잡으며 건너요.” GM과 민첩성으로 위험 돌파를 하기로 했어요. 주사위가 3과 4, 수정치가 +1이면 합계 8이에요. GM은 “지금 건너면 떨어뜨린 가방을 두고 가야 해. 어떻게 할래?”라고 물을 수 있어요.'),
    section('장갑과 하중','장갑은 피해를 줄이는 값이고, 하중은 무리 없이 들 수 있는 무게예요. 하중에는 근력 수정치를 더해요. 직업 미리보기에서 실제 숫자로 확인해 보세요.')
  ]
  function content(index,row,ancestry){
    if(index===0)return [...firstSteps,words]
    if(index===1)return basics
    if(index===2){
      const m=data.moves[row.job]
      return [
        section('종족 특전 · '+ancestry,m.races[ancestry]),
        section('시작 액션','이 직업이 처음부터 할 수 있는 일들이에요.',m.moves.map(o=>entry(o.name,o.detail))),
        ...m.groups.filter(g=>!g.when?.race||g.when.race===ancestry).map(g=>group(g,m.groups)),
        section('가치관','어떤 행동으로 내 신념을 보여 줄지 생각해 보세요.',Object.entries(m.alignments).map(([n,d])=>entry(n,d)))
      ]
    }
    if(index===3){
      const spells=data.spells[row.job]
      if(!spells)return []
      const state=spellState(spells,{race:ancestry})
      const book=state.groups.find(g=>g.key==='spellBook')
      return [section('자동 준비 · 0레벨','준비 레벨 합계를 계산할 때 세지 않아요.',
        state.automatic.map(o=>entry(o.label,o.detail))),
        ...state.groups.map(g=>group(g,state.groups)),
        ...(book?[section('주문서와 준비 주문의 차이','주문서에 배운 주문 중에서 오늘 쓸 것을 고르세요. 예를 들어 1레벨 주문 세 가지를 적어 두었다면 그중 두 가지까지 준비할 수 있어요.')]:[])]
    }
    const equipment=data.gear[row.job]
    return [
      section('기본 지급',equipment.items.length?'선택 없이 받는 물품이에요.':'이 직업은 아래 묶음에서 시작 물품을 고르면 돼요.',
        equipment.items.map(o=>entry(o.name,itemLine(o).slice(o.name.length+3)))),
      ...equipment.groups.map(g=>group(g,equipment.groups)),
      section('무게와 장갑 계산','한 행의 무게는 묶음 전체 기준이에요. 횟수나 수량을 다시 곱하지 마세요. 장갑 수치 중 가장 높은 값에 추가 장갑을 더해요.')
    ]
  }
  // Deduplicate entries shared across races but keep race-specific options.
  let index
  const normalize=s=>s.toLowerCase().replace(/\s+/g,'')
  function buildIndex(){
    const entries=[]
    const collect=(i,row,ancestry,part,pos)=>{
      const body=[part.name,part.hint,...part.items.flatMap(o=>[o.name,o.detail])].filter(Boolean).join(' ')
      entries.push({i,row,ancestry,part,pos,body,query:normalize([chapters[i],row?.job,body].join(' '))})
    }
    for(const i of [0,1])content(i).forEach((part,pos)=>collect(i,null,null,part,pos))
    for(const row of rows){
      for(const i of [2,3,4]){
        const seen=new Set()
        for(const ancestry of row.race)content(i,row,ancestry).forEach((part,pos)=>{
          const key=JSON.stringify(part)
          if(!seen.has(key))collect(i,row,ancestry,part,pos)
          seen.add(key)
        })
      }
    }
    return entries
  }
  function pickJob(row,ancestry){
    job.value=row.job
    race.replaceChildren()
    for(const r of row.race){
      const opt=el('option',r)
      opt.value=r
      race.append(opt)
    }
    race.value=row.race.includes(ancestry)?ancestry:row.race[0]
  }
  function open(i,hit){
    chapter=i
    search.value=''
    if(hit?.row)pickJob(hit.row,hit.ancestry)
    draw(hit?.pos)
  }
  function renderIndex(query){
    index??=buildIndex()
    const hits=index.filter(x=>x.query.includes(query))
    const count=el('div',hits.length?'찾은 항목 '+hits.length+'개 · 제목을 누르면 해당 쪽을 펼쳐요.':'일치하는 항목이 없어요. 직업 이름이나 더 짧은 말로 찾아보세요.')
    count.setAttribute('aria-live','polite')
    page.append(count)
    button(page,'검색 지우기',()=>open(chapter))
    for(const hit of hits){
      const b=button(page,hit.part.name,()=>open(hit.i,hit))
      b.classList.add('tt-book-hit')
      const match=hit.part.items.find(item=>normalize([item.name,item.detail].join(' ')).includes(query))
      b.append(el('small',[hit.row?.job,chapters[hit.i],match?.name].filter(Boolean).join(' · ')))
    }
  }
  function preview(row){
    const m=data.moves[row.job]
    const str=kit.values('str').includes(source?.str)?source.str:'13'
    const con=kit.values('con').includes(source?.con)&&source.con!==str?source.con:(str==='12'?'13':'12')
    profileBody.replaceChildren(el('small',race.value,'tt-flag'),el('h4',row.job),el('p',m.guide))
    const sample=el('div',null,'tt-leaf')
    sample.append(el('small','계산 예시 · 근력 '+str+' / 체력 '+con+(kit.changes.length?' · 모임 변형 포함':'')))
    for(const stat of kit.derived({job:row.job,race:race.value,str,con}).slice(0,3)){
      const line=el('p')
      line.append(el('strong',stat.label+' '+stat.value),el('small',stat.formula))
      sample.append(line)
    }
    profileBody.append(el('b',race.value+' 특전'),el('p',m.races[race.value]),sample)
  }
  function draw(focus){
    const row=rows.find(r=>r.job===job.value)
    const query=normalize(search.value)
    preview(row)
    page.replaceChildren()
    tabs.forEach((tab,i)=>{
      const active=!query&&i===chapter
      tab.classList.toggle('on',active)
      tab.setAttribute('aria-pressed',String(active))
    })
    if(query)return renderIndex(query)
    const label=chapter>1?row.job+' · '+race.value:'1레벨 입문'
    page.append(el('small','0'+(chapter+1)+'　/　'+label,'tt-flag'),el('h4',chapters[chapter]))
    const parts=content(chapter,row,race.value)
    if(!parts.length){
      page.append(el('p','이 직업은 1레벨에 준비 주문 목록을 작성하지 않아요. 아래 직업을 골라 주문과 특전을 구경해 보세요.'))
      for(const caster of Object.keys(data.spells)){
        button(page,caster+' 주문',()=>open(3,{row:rows.find(r=>r.job===caster),ancestry:race.value}))
      }
    }
    parts.forEach(({name,hint,items},i)=>{
      const block=el(items.length?'details':'div',null,items.length?'':'tt-leaf')
      block.append(el(items.length?'summary':'strong',name))
      if(hint)block.append(el(items.length?'small':'p',hint))
      if(items.length){
        const inner=el('div')
        for(const o of items){
          const line=el('div',null,'tt-book-entry')
          line.append(el('b',o.name))
          if(o.detail)line.append(el('p',o.detail))
          inner.append(line)
        }
        block.append(inner)
        block.open=focus===i||(focus===undefined&&i===parts.findIndex(part=>part.items.length))
      }
      page.append(block)
      if(i===focus){
        block.tabIndex=-1
        block.focus({preventScroll:true})
        block.scrollIntoView?.({block:'nearest'})
      }
    })
    if(chapter+1<chapters.length)button(page,'다음 쪽 · '+chapters[chapter+1]+' →',()=>{
      open(chapter+1)
      nav.scrollIntoView?.({block:'nearest'})
    })
    else button(page,back,goBack,true)
  }
  job.onchange=()=>{
    pickJob(rows.find(r=>r.job===job.value),race.value)
    open(chapter<2?2:chapter)
  }
  race.onchange=()=>open(chapter<2?2:chapter)
  search.oninput=()=>draw()
  search.value=query
  draw()
}
