import {ruleBooks,sheetForms,houseOptions} from './packs.js'
import {buildSheet,sheetKit} from './rules.js'
import {startEditor} from './start-ui.js'

export const playbookCss=`
.tt-table .tt-playbook{min-width:0;color:inherit}
.tt-table .tt-playbook h4{font-size:15px;letter-spacing:.02em;color:#efce8e;display:flex;align-items:center;gap:10px;margin:20px 0 8px}
.tt-table .tt-playbook h4::after{content:"";flex:1;height:1px;background:#4a675a}
.tt-table .tt-playbook :is(.tt-fields,.stats) label{min-width:0}
.tt-table .tt-playbook .stats{gap:6px;margin:8px 0}
.tt-table .tt-playbook .stats label{margin:0;border:1px solid #416353;border-radius:9px;padding:7px 8px 4px;background:#183128}
.tt-table .tt-playbook .stats select{padding:6px;font-weight:600}
.tt-table .tt-playbook .stats label:has([aria-invalid=true]){border-color:#f8b789}
.tt-table .tt-playbook .tt-mod{font-size:14px}
.tt-table .tt-playbook .tt-results>div{min-width:0;border-top:2px solid #bf9a61}
.tt-table .tt-playbook .tt-results strong{display:block;line-height:1.4;font:600 21px/1.45 system-ui}
.tt-table .tt-playbook .tt-choice{display:block;font-size:14px;color:#f8ecd5;font-weight:600;margin:3px 0 5px}
.tt-table .tt-playbook .tt-job-info{border-left:2px solid #cba870;padding:6px 10px;margin:0 0 6px;background:#193028}
.tt-table .tt-playbook .tt-job-info strong{font-size:14px;color:#ffe2a9}
.tt-table .tt-playbook textarea{min-height:68px}
.tt-table .tt-playbook textarea[data-sheet=relation]{min-height:90px}
.tt-table .tt-playbook .tt-job-info .tt-warning{margin-top:4px}
`

export function buildPicker(parent,{el,field},current){
  const rule=field(parent,'사용할 룰',current?.rule.id||ruleBooks[0].id,ruleBooks.map(r=>[r.id,r.name]))
  rule.dataset.rule='book'
  const area=el('div')
  parent.append(area)
  let form,checks
  const selected=()=>({ruleId:rule.value,formId:form.value,changes:checks.filter(n=>n.checked).map(n=>n.value)})
  function show(){
    area.replaceChildren()
    const book=ruleBooks.find(b=>b.id===rule.value)
    area.append(el('small',book.description))
    const available=sheetForms.filter(f=>f.family===book.family)
    const preferred=available.find(f=>f.id===current?.form.id)||available.find(f=>f.id==='dw.playbook@2')||available[0]
    form=field(area,'시트 양식',preferred.id,available.map(f=>[f.id,f.name]))
    form.dataset.rule='form'
    const options=houseOptions.filter(o=>o.base===rule.value)
    if(options.length)area.append(el('small','이 모임에만 적용할 변형 · 선택'))
    const summary=el('small',null,'tt-rule-summary')
    function refresh(){
      const {ruleId,formId,changes}=selected()
      const kit=sheetKit(buildSheet(ruleId,formId,changes))
      const guide=kit.start?'\n룰북을 보며 시작 액션과 장비, 주문까지 고르고 GM 검수를 받아요.':
        kit.form.jobPrompts?'\n직업에 맞는 세 가지 질문에 직접 답하고 세부 선택은 GM과 확인해요.':''
      summary.textContent=kit.summary+guide+(current?'':'\n모임을 열면 이 조합이 저장돼요.')
    }
    checks=options.map(o=>{
      const row=el('label',null,'tt-check'),box=el('input')
      box.type='checkbox';box.value=o.id;box.onchange=refresh
      box.checked=!!current?.patches.some(item=>item.id===o.id)
      row.append(box,el('span',o.label));area.append(row)
      return box
    })
    area.append(summary)
    form.onchange=refresh
    refresh()
  }
  rule.onchange=show
  show()
  return selected
}

export function sheetValues(parent,kit,s,{el}){
  const prompts=kit.form.jobPrompts?.[s.job]
  for(const f of kit.fields){
    if(!s[f.key])continue
    const mod=kit.scores.keys.includes(f.key)?kit.modifier(s[f.key]):undefined
    const label=prompts?.[f.key]||f.label
    parent.append(el('small',label),el('p',s[f.key]+(mod==null?'':' ('+signed(mod)+')')))
  }
  for(const stat of kit.derived(s))parent.append(el('small',stat.label),el('p',stat.value+' · '+stat.formula))
  if(kit.start)for(const [key,value] of kit.start.lines(s,true))parent.append(el('small',key),el('p',value))
}

const signed=n=>(n>0?'+':'')+n
export function sheetEditor(s,kit,source,other,changed,ui){
  const {el,field}=ui
  const {rule,fields,values,scores}=kit
  const {choices}=rule
  const inputs={},mods={},selected={}
  const prompts=kit.form.jobPrompts,questions=new Map()
  let jobName,jobWarning,previousJob=source.job
  let picks=source.picks||{},drawStart,startNode
  if(prompts||kit.start){
    s=elInside(s,'tt-playbook')
    s.append(el('small','1레벨 · 별표가 있는 칸과 여섯 능력치를 채워 주세요. 비밀은 GM 전용 칸에만 적으세요.'))
  }
  function elInside(parent,cls){
    const node=el('div',null,cls)
    parent.append(node)
    return node
  }
  const read=()=>{
    const sheet=Object.fromEntries(fields.map(({key})=>[key,inputs[key].value.trim()]))
    if(kit.start&&Object.keys(picks).length)sheet.picks=picks
    return sheet
  }
  const section=()=>{const grid=el('div',null,'tt-fields');s.append(grid);return grid}
  const info=el('small'),progress=el('small'),results=el('div',null,'tt-results')
  let grid=section(),inStats=false,hint
  function populate(n,key,sheet){
    const options=values(key,sheet),v=sheet[key]||''
    n.replaceChildren()
    const add=(value,label)=>{const opt=el('option',label);opt.value=value;n.append(opt)}
    add('',options.length?'–':'먼저 '+kit.labels[choices.key]+' 선택')
    if(v&&!options.includes(v))add(v,v+' · 다시 선택')
    for(const value of options)add(value,value)
    n.value=v
    selected[key]=v
  }
  for(const f of fields){
    const {key,label,group,long}=f
    const stat=scores.keys.includes(key)
    if(group||inStats!==stat){
      if(group)s.append(el('h4',group))
      if(prompts&&f.jobPrompt){
        const details=elInside(s,'tt-job-info')
        jobName=el('strong')
        jobWarning=el('small',null,'tt-warning')
        details.append(jobName,el('small','직업별 선택·주문·장비는 서술 메모예요. 개수와 세부 조건은 GM과 확인하세요.'),jobWarning)
      }
      if(stat){
        s.append(progress)
        grid=el('div',null,'stats')
        s.append(grid,results)
        if(kit.start)startNode=elInside(s,'tt-start')
      }else grid=section()
    }
    inStats=stat
    const options=values(key,source)
    const n=field(grid,label+(rule.required.includes(key)?' *':''),source[key],options?[]:null,long)
    n.dataset.sheet=key
    if(options)populate(n,key,source)
    else n.maxLength=600
    if(long)n.parentElement.className='tt-long'
    if(f.usesHint)hint=n
    if(f.placeholder)n.placeholder=f.placeholder
    if(f.jobPrompt){
      const question=el('span',null,'tt-choice')
      n.before(question)
      questions.set(key,question)
    }
    if(stat&&scores.modifiers){
      mods[key]=el('b',null,'tt-mod')
      n.before(mods[key])
    }
    inputs[key]=n
    n.oninput=()=>{
      if(options&&kit.start&&n.value===selected[key])return
      if(options)selected[key]=n.value
      const jobChanged=key===choices?.key&&inputs[key].value!==previousJob
      if(key===choices?.key)for(const child of choices.depends){
        const now=read()
        if(kit.start&&!values(child,now).includes(now[child]))now[child]=''
        populate(inputs[child],child,now)
      }
      if(kit.start&&[choices.key,...choices.depends,'str'].includes(key)){
        const before=picks
        picks=jobChanged?{}:kit.start.prune(read())
        previousJob=inputs[choices.key].value
        const cleared=Object.keys(before).some(k=>before[k].length!==(picks[k]?.length||0))
        drawStart(read(),cleared?'이전 직업이나 종족에만 해당하는 선택을 비웠어요. 새 선택을 확인해 주세요.':'')
      }
      const current=read()
      changed(current)
      update(current)
    }
    if(options)n.onchange=n.oninput
  }
  function update(sheet){
    if(hint)hint.placeholder=kit.row(sheet)?.hint||'먼저 '+kit.labels[choices.key]+'을 선택해 주세요.'
    if(prompts){
      const job=kit.row(sheet)?.job
      jobName.textContent=job?job+' · 시작 선택':'먼저 직업을 골라 주세요.'
      for(const [key,question] of questions)question.textContent=prompts[job]?.[key]||''
      if(previousJob!==sheet.job){
        jobWarning.textContent=[...questions.keys(),'gear'].some(k=>sheet[k])
          ?'이전 메모를 유지했어요. 새 직업에 맞는지 확인한 후 AI에 보내세요.':''
        previousJob=sheet.job
      }
    }
    if(prompts||kit.start){
      for(const key of scores.keys){
        const duplicate=sheet[key]&&scores.keys.some(k=>k!==key&&sheet[k]===sheet[key])
        inputs[key].setAttribute('aria-invalid',String(!!duplicate))
      }
    }
    for(const [key,slot] of Object.entries(mods)){
      const mod=kit.modifier(sheet[key])
      slot.textContent=mod==null?'':signed(mod)
    }
    progress.textContent=scores.progress(sheet)
    results.replaceChildren()
    for(const stat of kit.derived(sheet)){
      const box=el('div')
      box.append(el('small',stat.label),el('strong',stat.value),el('small',stat.formula))
      results.append(box)
    }
    const issue=kit.issue(sheet,[other])
    info.textContent=issue||(prompts?'필수 항목과 수치 확인 완료 · 서술 내용은 GM 검수 대상이에요.':'제출 조건을 충족했어요.')
    info.className=issue?'tt-warning':'tt-success'
  }
  s.append(info)
  if(kit.start){
    drawStart=startEditor(startNode,kit,read,next=>{
      picks=next
      const current=read()
      changed(current)
      update(current)
    },ui)
    drawStart(source)
  }
  update(source)
  return read
}
