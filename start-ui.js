import {pickCount} from './choices.js'
import {itemLine} from './starting.js'

export const startCss=`
.tt-table .tt-start{container-type:inline-size}
.tt-table .tt-start .tt-lead{background:#162e26;border-radius:10px;padding:14px;margin:10px 0}
.tt-table .tt-start .tt-lead strong{color:#f7dda6;font-size:16px}
.tt-table .tt-start p{line-height:1.65;font-size:14px}
.tt-table .tt-start .tt-lead small{margin:5px 0}
.tt-table .tt-start .tt-chapter{border:1px solid #50695d;border-radius:10px;background:#1a3028;overflow:hidden}
.tt-table .tt-start .tt-chapter>summary{background:#2a4539;color:#ffe2a9;padding:10px 12px;font-size:14px;font-weight:650}
.tt-table .tt-start .tt-chapter>summary span{float:right;font-weight:400;color:#c6ddcf;font-size:13px}
.tt-table .tt-start .tt-chapter>summary span.tt-warning{color:#ffe2a9}
.tt-table .tt-start .tt-inner{padding:0 13px 10px}
.tt-table .tt-start .tt-inner>small{margin:7px 0}
.tt-table .tt-start .tt-pick{min-width:0;border:0;padding:10px 0 5px;margin:0}
.tt-table .tt-start .tt-pick+.tt-pick{border-top:1px solid #375245;margin-top:6px}
.tt-table .tt-start .tt-pick legend{padding:9px 0 0;color:#fff6e5;font-size:14px;font-weight:600}
.tt-table .tt-start .tt-pick legend small{display:inline;margin-left:8px;font-weight:400}
.tt-table .tt-start .tt-pick select{white-space:normal;height:auto}
.tt-table .tt-start .tt-pick :is(select,input){margin:6px 0}
.tt-table .tt-start .tt-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,218px),1fr));gap:7px;margin:9px 0 3px}
.tt-table .tt-start .tt-options label{display:flex;align-items:baseline;padding:9px;gap:7px;background:#213b31;border-radius:7px;margin:0;border:1px solid transparent;color:#fff4df}
.tt-table .tt-start .tt-options label:has(:checked){border-color:#d6b57d;background:#35483a}
.tt-table .tt-start .tt-options label:has(:enabled){cursor:pointer}
.tt-table .tt-start .tt-options input{width:15px;height:15px;flex:none;accent-color:#efcc8a;margin:0;align-self:start}
.tt-table .tt-start .tt-options small{display:block;margin-top:3px;font-size:12px}
.tt-table .tt-start .tt-gloss{margin:8px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:7px}
.tt-table .tt-start .tt-gloss>div{padding:9px;background:#132821;border-radius:7px}
.tt-table .tt-start .tt-gloss strong{font-size:13px;color:#f3d39b}
.tt-table .tt-start .tt-bag{border-left:2px solid #77a690;padding:5px 10px;margin-top:8px;font-size:13px;line-height:1.75}
.tt-table .tt-start .tt-bag small{margin-top:4px}
`

function optionDetail(o){
  return [o.detail,...(o.items||[]).map(itemLine)].filter(Boolean).join(' / ')
}
function pickField(parent,g,choose,el){
  const box=el('fieldset',null,'tt-pick'),legend=el('legend',g.label+(g.min?' *':' · 선택'))
  const count=el('small',g.text?'':g.values.length+' / '+pickCount(g),g.issue?'tt-warning':'tt-success')
  legend.append(count);box.append(legend);parent.append(box)
  if(g.hint)box.append(el('small',g.hint))
  if(g.text||g.max===1){
    const input=el(g.text?'input':'select')
    input.setAttribute('aria-label',g.label)
    input.dataset.pick=g.key
    if(g.text){
      input.maxLength=600
      input.oninput=()=>{
        const value=input.value.trim()
        count.textContent=value?'작성 완료':g.min?'입력해 주세요':''
        count.className=value?'tt-success':'tt-warning'
        choose(g,value?[value]:[],input)
      }
    }else{
      const empty=el('option',g.min?'선택해 주세요':'지금은 비워 둘게요')
      empty.value='';input.append(empty)
      for(const o of g.options){
        const opt=el('option',o.label+(o.level==null?'':' · '+o.level+'레벨'))
        opt.value=o.id;input.append(opt)
      }
      input.onchange=()=>choose(g,input.value?[input.value]:[],input)
    }
    input.value=g.values[0]||''
    box.append(input)
    const selected=g.options.find(o=>o.id===input.value)
    if(selected&&optionDetail(selected))box.append(el('small',optionDetail(selected)))
    return
  }
  const options=el('div',null,'tt-options')
  if(!g.options.length)box.append(el('small','위에서 먼저 주문서에 적을 주문을 골라 주세요.','tt-warning'))
  if(g.values.length===g.max)box.append(el('small','다른 걸 고르고 싶다면 체크한 항목을 먼저 풀어 주세요.'))
  for(const o of g.options){
    const label=el('label'),input=el('input'),caption=el('span',o.label)
    input.type='checkbox';input.dataset.pick=g.key;input.value=o.id
    input.checked=g.values.includes(o.id)
    input.disabled=!input.checked&&g.values.length>=g.max
    if(optionDetail(o))caption.append(el('small',optionDetail(o)))
    input.onchange=()=>choose(g,input.checked?[...g.values,o.id]:g.values.filter(id=>id!==o.id),input)
    label.append(input,caption);options.append(label)
  }
  box.append(options)
}

export function startEditor(host,kit,read,commit,{el,button,openGuide,opened=new Map()}){
  const {start}=kit
  let previous,notice=''
  function choose(g,values,input){
    const s=read(),picks={...s.picks}
    if(values.length)picks[g.key]=values
    else delete picks[g.key]
    if(g.text){
      commit(picks)
      updateCounts(start.view(read()))
      return
    }
    const next=start.prune({...s,picks})
    const removed=Object.keys(picks).filter(k=>next[k]?.length!==picks[k].length)
    // Name what was cleared, e.g. a prepared spell that left the spellbook.
    const before=[...start.view(s).groups,...start.view({...s,picks}).groups]
    const dropped=removed.map(k=>{
      const old=before.find(x=>x.key===k),gone=picks[k].filter(v=>!next[k]?.includes(v))
      const label=v=>before.filter(x=>x.key===k).flatMap(x=>x.options).find(o=>o.id===v)?.label||v
      const names=gone.map(v=>old?.text?v:label(v))
      return (old?.label||k)+' · '+names.join(', ')
    })
    notice=removed.length?'앞의 선택이 바뀌어 더는 맞지 않는 항목을 비웠어요. '+dropped.join(' / '):''
    const y=input.getBoundingClientRect().top
    commit(next)
    draw(read())
    const focus=[...host.querySelectorAll('[data-pick]')].find(n=>n.dataset.pick===g.key&&n.value===input.value)
    if(focus){
      focus.focus({preventScroll:true})
      const column=host.closest('.tt-columns>div')
      if(column)column.scrollTop+=focus.getBoundingClientRect().top-y
    }
  }
  function updateCounts(v){
    for(const badge of host.querySelectorAll('[data-chapter]')){
      const groups=v.groups.filter(g=>g.section===badge.dataset.chapter&&g.min)
      const count=groups.filter(g=>!g.issue).length
      badge.textContent=groups.length?'필수 '+count+' / '+groups.length:'자동'
      badge.className=count===groups.length?'tt-success':'tt-warning'
    }
  }
  function draw(s){
    if(previous!==undefined&&previous!==s.job)opened.clear()
    previous=s.job
    host.replaceChildren()
    const v=start.view(s),lead=el('div',null,'tt-lead')
    host.append(lead)
    lead.append(el('strong',v.guide?s.job+'의 첫 모험':'어떤 인물로 시작할까요?'),
      el('p',v.guide||'위에서 직업을 고르면 시작 액션과 장비가 여기에 나타나요. 룰북에서 여덟 직업의 이야기를 먼저 살펴봐도 좋아요.'))
    if(v.race)lead.append(el('small',s.race+' 특전 · '+v.race))
    if(v.alignment)lead.append(el('small',s.alignment+' · '+v.alignment))
    if(openGuide)button(lead,'룰북 펼치기',openGuide)
    if(!v.guide)return
    button(lead,'빈 선택 채우기',()=>{
      commit(start.recommend(read()))
      notice='빈 필수 선택지에 첫 번째 가능한 예시를 넣었어요. 이름처럼 직접 적는 칸과 GM의 맹세는 본인이 채워 주세요.'
      draw(read())
    })
    if(notice)lead.append(el('small',notice,'tt-warning'))
    function glossary(node,list){
      const entries=el('div',null,'tt-gloss')
      for(const m of list){
        const row=el('div')
        row.append(el('strong',m.name||m.label),el('small',m.detail))
        entries.append(row)
      }
      node.append(entries)
    }
    for(const [section,title] of [['직업','시작 액션과 선택'],['주문','주문 준비'],['장비','시작 장비']]){
      const groups=v.groups.filter(g=>g.section===section)
      if(!groups.length&&section==='주문')continue
      const chapter=el('details',null,'tt-chapter'),head=el('summary',title),badge=el('span')
      badge.dataset.chapter=section
      head.prepend(badge)
      const inner=el('div',null,'tt-inner')
      chapter.open=opened.get(section)??true
      chapter.ontoggle=()=>{if(host.contains(chapter))opened.set(section,chapter.open)}
      chapter.append(head,inner);host.append(chapter)
      if(section==='직업'){
        const list=el('details')
        list.open=opened.get('moves')??false
        list.ontoggle=()=>{if(host.contains(list))opened.set('moves',list.open)}
        list.append(el('summary','자동으로 얻는 액션 '+v.moves.length+'개'))
        glossary(list,v.moves)
        inner.append(el('small',v.moves.map(m=>m.name).join(' · ')),list)
      }
      if(section==='주문'){
        inner.append(el('small',v.spellSummary),el('small','아래 주문은 자동으로 준비돼요. 준비 한도에 들어가지 않아요.'))
        glossary(inner,v.automatic)
      }
      for(const g of groups){
        pickField(inner,g,choose,el)
        // A blocked choice links to the rulebook entry with the same name.
        if(g.issue&&openGuide&&!g.text)button(inner.lastChild,'룰북에서 '+g.label+' 찾기',()=>openGuide(g.label)).classList.add('tt-link')
      }
      if(section==='장비'){
        const bag=el('div',null,'tt-bag')
        const load=kit.derived(s).find(x=>x.label==='하중')?.value
        bag.append(el('b','현재 짐 '+v.weight+' / '+load+' · 장갑 '+v.armor+' · '+v.coins+'닢'))
        if(v.weight>load)bag.append(el('small','짐이 하중을 넘어요. 무엇을 나눠 들지 GM과 상의해 보세요.','tt-warning'))
        for(const item of v.items)bag.append(el('small',itemLine(item)))
        inner.append(bag)
      }
    }
    updateCounts(v)
  }
  return (s,message='')=>{notice=message;draw(s)}
}
