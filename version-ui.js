import {versionKinds,versionDiff,versionFits,ruleName} from './versions.js'

// A folded list of kept versions. The one in use is marked; any other can be
// compared with it and chosen. Choosing replaces what the AI reads.
export function versionPanel(parent,c,kind,kit,{el,button,confirm,send},{warning='',blocked=''}={}){
  const v=c.versions?.[kind]
  const box=el('details',null,'tt-versions')
  const label=versionKinds[kind].label
  box.append(el('summary',label+' 판 기록 · '+(v?.list.length||0)+'개'+(v?.active?' · '+v.active+'번 사용 중':'')))
  parent.append(box)
  if(!v?.list.length){
    box.append(el('small','저장하면 판이 하나씩 쌓여요. 고른 판 하나만 AI에게 전해요.'))
    return box
  }
  box.append(el('small','기본은 최신 판이에요. 다른 판을 고르면 그 판이 지금 내용이 되고, 그 판만 AI에게 전해요. 고른 판에서 고치면 새 판이 생겨요. 최근 '+
    versionKinds[kind].limit+'개까지 남아요.'))
  if(blocked)box.append(el('small',blocked,'tt-warning'))
  const now=v.list.find(x=>x.id===v.active)?.value
  for(const item of [...v.list].reverse()){
    const row=el('div',null,'tt-version'+(item.id===v.active?' on':''))
    const head=el('div',null,'tt-row')
    head.append(el('strong',item.id+'번'),el('small',new Date(item.at).toLocaleString('ko-KR')+' · '+item.source))
    row.append(head)
    if(item.id===v.active)head.append(el('span','사용 중','tt-badge'))
    else if(!versionFits(c,kind,item)){
      // Written under another rule: kept as is, never applied to this form.
      const rule=ruleName(item)
      row.append(el('p',(rule?rule+' 룰로 쓴 판이에요.':'어느 룰로 썼는지 기록이 없는 판이에요.')+' 지금 룰에서는 고를 수 없고 원본만 보관해요.','tt-version-diff'))
    }else{
      const diff=versionDiff(kind,kit,now,item.value)
      row.append(el('p',diff.length?diff.slice(0,8).join('\n')+(diff.length>8?'\n외 '+(diff.length-8)+'개':''):
        (now?'지금과 같은 내용이에요.':'지금은 비어 있어요.'),'tt-version-diff'))
      const use=()=>send('useVersion',{kind,versionId:item.id})
      const choose=confirm(head,'이 판 사용',warning||'지금 '+label+' 대신 이 판을 써요.',use)
      choose.disabled=!!blocked
    }
    box.append(row)
  }
  return box
}
