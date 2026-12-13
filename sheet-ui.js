import {ruleBooks,sheetForms,houseOptions} from './packs.js'
import {buildSheet,sheetKit} from './rules.js'

export function buildPicker(parent,{el,field}){
  const rule=field(parent,'사용할 룰',ruleBooks[0].id,ruleBooks.map(r=>[r.id,r.name]))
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
    form=field(area,'시트 양식',available[0].id,available.map(f=>[f.id,f.name]))
    form.dataset.rule='form'
    const options=houseOptions.filter(o=>o.base===rule.value)
    if(options.length)area.append(el('small','이 모임에만 적용할 변형 · 선택'))
    const summary=el('small',null,'tt-rule-summary')
    function refresh(){
      const {ruleId,formId,changes}=selected()
      const kit=sheetKit(buildSheet(ruleId,formId,changes))
      summary.textContent=kit.summary+'\n모임을 열면 이 조합이 저장돼요.'
    }
    checks=options.map(o=>{
      const row=el('label',null,'tt-check'),box=el('input')
      box.type='checkbox';box.value=o.id;box.onchange=refresh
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
  for(const f of kit.fields){
    if(!s[f.key])continue
    const mod=kit.scores.keys.includes(f.key)?kit.modifier(s[f.key]):undefined
    parent.append(el('small',f.label),el('p',s[f.key]+(mod==null?'':' ('+signed(mod)+')')))
  }
  for(const stat of kit.derived(s))parent.append(el('small',stat.label),el('p',stat.value+' · '+stat.formula))
}

const signed=n=>(n>0?'+':'')+n
export function sheetEditor(s,kit,source,other,changed,{el,field}){
  const {rule,fields,values,scores}=kit
  const {choices}=rule
  const inputs={},mods={}
  const read=()=>Object.fromEntries(fields.map(({key})=>[key,inputs[key].value.trim()]))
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
  }
  for(const f of fields){
    const {key,label,group,long}=f
    const stat=scores.keys.includes(key)
    if(group||inStats!==stat){
      if(group)s.append(el('h4',group))
      if(stat){
        s.append(progress)
        grid=el('div',null,'stats')
        s.append(grid,results)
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
    if(stat&&scores.modifiers){
      mods[key]=el('b',null,'tt-mod')
      n.before(mods[key])
    }
    inputs[key]=n
    n.oninput=()=>{
      if(key===choices?.key)for(const child of choices.depends)populate(inputs[child],child,read())
      const current=read()
      changed(current)
      update(current)
    }
    if(options)n.onchange=n.oninput
  }
  function update(sheet){
    if(hint)hint.placeholder=kit.row(sheet)?.hint||'먼저 '+kit.labels[choices.key]+'을 선택해 주세요.'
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
    info.textContent=issue||'제출 조건을 충족했어요.'
    info.className=issue?'tt-warning':'tt-success'
  }
  s.append(info)
  update(source)
  return read
}
