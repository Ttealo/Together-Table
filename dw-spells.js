// Dungeon World by Sage LaTorra and Adam Koebel. 한국어 공개판 김성일 번역,
// 도서출판 초여명, CC BY 3.0. 직업 및 주문 표의 1레벨 제작 정보를 요약했다.
// https://sites.google.com/view/dwtemporary/직업/마법사/마법사-주문
// https://sites.google.com/view/dwtemporary/직업/사제/사제-주문
const dwSpell=(id,label,detail,level=1)=>({id,label,detail,level})
const dwLight=dwSpell('light','빛','곁에 둔 물체를 원하는 색으로 밝힌다.',0)
const dwCantrips=[
  dwLight,
  dwSpell('servant','보이지 않는 하인','하중 3까지 짐을 맡긴다. 피해를 입거나 멀어지면 짐을 떨어뜨린다.',0),
  dwSpell('trick','소마법','작은 물리적 변화를 주거나 눈속임용 환상을 보여 준다.',0)
]
const dwRotes=[
  dwLight,
  dwSpell('sanctify','축성','손에 든 물이나 음식의 부패를 씻어 내고 성스럽게 만든다.',0),
  dwSpell('guide','인도','신의 짧은 몸짓이나 표지로 다음 행동의 힌트를 받는다.',0)
]
const dwDetect=dwSpell('detect','마법 탐지','한 가지 감각으로 주변 마법의 존재를 알아챈다.')
const dwArcane=[
  dwSpell('spirit','혼령 소환','이름을 부른 혼령에게 질문 하나의 답을 받는다.'),
  dwDetect,
  dwSpell('mind','마음의 대화','유지형. 접촉한 한 명과 생각을 주고받는다. 연결은 하나만 유지한다.'),
  dwSpell('charm','매혹','유지형. 접촉한 사람이 나를 친구로 여긴다. 괴물·짐승에는 쓸 수 없고, 배신하거나 그 사람이 다치면 풀린다.'),
  dwSpell('invisible','투명화','유지형. 대상이 공격하기 전까지 모습을 감춘다. 유지 중에는 다른 주문을 쓸 수 없다.'),
  dwSpell('missile','마탄','한 대상에게 마법으로 2d4 피해를 준다.'),
  dwSpell('alarm','경보','다음 주문 준비 전까지 정한 경계를 누가 넘으면 자다가도 알아챈다.')
]
const dwDivine=[
  dwSpell('bless','축복','전투에 임하는 한 명의 판정에 +1. 유지 중 시전 판정에 -1.'),
  dwSpell('heal','소치유','손이 닿은 한 명의 HP를 1d8 회복시킨다.'),
  dwSpell('alignment','가치관 탐지','선·악·질서·혼돈 중 하나를 정해 그 가치관을 지닌 존재를 감지한다.'),
  dwSpell('fear','공포 유발','상대가 근처 사물을 무서워하게 한다. 유지 중 시전 판정에 -1.'),
  dwSpell('magic','무기 축성','신성한 힘으로 피해에 1d4를 더한다. 유지 중 시전 판정에 -1.'),
  dwSpell('haven','안식처','경계 안의 악의를 감지하고 그 안에서 치유할 때 1d4 HP를 더한다.'),
  dwSpell('dead','망자와의 대화','죽은 이에게 아는 내용을 세 가지까지 묻는다.')
]

// 인간의 특전은 주문 선택지를 넓힌다. 1레벨 주문의 준비 한도와 주문서 칸 수는 그대로다.
// 같은 이름의 빛은 두 직업 모두 자동으로 얻으므로 차용 후보에서 생략한다.
function dwBorrowed(job,automatic,levelOne,hint){
  return {key:'spellBorrowed',label:'인간 특전 · '+job+' 주문',min:1,max:1,when:{race:'인간'},
    options:[...automatic.filter(s=>s.id!==dwLight.id),...levelOne],
    hint:'0레벨은 자동으로 준비해요. '+hint}
}
function dwPrepared(options,hint){
  return {key:'spellPrepared',label:'준비한 주문',min:1,max:2,options,hint}
}

// 원본 목록에는 모든 잠재 후보를 보존한다. 저장된 모임의 선택과 표시는 그 모임의 사본에서 계산한다.
export const dwSpells={
  마법사:{
    automatic:dwCantrips,
    racial:{엘프:{...dwDetect,level:0}},
    groups:[
      dwBorrowed('사제',dwRotes,dwDivine,'1레벨은 주문서 세 칸 중 하나에 적어야 준비할 수 있어요.'),
      {key:'spellBook',label:'주문서 · 1레벨',min:3,max:3,options:[...dwArcane,...dwDivine],
        hint:'간편주문을 빼고 세 가지를 적어요. 이 중에서 사용할 주문을 준비하세요.'},
      dwPrepared([...dwArcane,...dwDivine],'주문서에서 한 가지 이상 고르세요. 준비 레벨 합계는 2까지예요.')
    ]
  },
  사제:{
    automatic:dwRotes,
    racial:{드워프:dwSpell('stone','목석의 말','돌에만 쓸 수 있다. 돌에 깃든 영에게 세 가지까지 묻는다.',0)},
    groups:[
      dwBorrowed('마법사',dwCantrips,dwArcane,'1레벨은 예배로 받을 수 있는 주문에 추가돼요.'),
      dwPrepared([...dwDivine,...dwArcane],'예배로 받을 주문을 한 가지 이상 고르세요. 준비 레벨 합계는 2까지예요.')
    ]
  }
}

export function spellState(data,s){
  if(!data)return {automatic:[],groups:[],summary:'',issue:''}
  const picks=key=>Array.isArray(s.picks?.[key])?s.picks[key]:[]
  const borrowed=data.groups.find(g=>g.key==='spellBorrowed')
  const bonus=Object.hasOwn(data.racial,s.race)?data.racial[s.race]:null
  const chosen=bonus?null:borrowed.options.find(o=>s.race===borrowed.when.race&&o.id===picks(borrowed.key)[0])
  const automatic=[...data.automatic]
  if(bonus)automatic.push(bonus)
  if(chosen?.level===0)automatic.push(chosen)
  const borrowedIds=new Set(borrowed.options.map(o=>o.id))
  const available=o=>o.id!==bonus?.id&&(!borrowedIds.has(o.id)||o.id===chosen?.id)
  const book=data.groups.find(g=>g.key==='spellBook')
  const learned=book?.options.filter(o=>available(o)&&picks(book.key).includes(o.id))
  const groups=data.groups.filter(g=>!g.when||s.race===g.when.race).map(g=>{
    if(g===borrowed)return g
    const options=g.options.filter(o=>available(o)&&
      (g.key!=='spellPrepared'||!learned||learned.some(x=>x.id===o.id)))
    return {...g,options}
  })
  const prepared=groups.find(g=>g.key==='spellPrepared')
  const selected=picks(prepared.key)
  const total=prepared.options.reduce((sum,o)=>sum+(selected.includes(o.id)?o.level:0),0)
  const summary=(book?'주문서 '+learned.length+'/'+book.max+'개 · ':'')+
    '준비 레벨 합계 '+total+'/2 · 자동 준비 '+automatic.length+'개'
  const issue=total>2?'준비한 주문의 레벨 합계가 2를 넘어요.':
    selected.some(id=>!prepared.options.some(o=>o.id===id))?
      (book?'준비할 주문이 현재 주문서에 있는지 확인해 주세요.':'현재 종족과 특전으로 준비할 수 있는 주문을 골라 주세요.'):''
  return {automatic,groups,summary,issue}
}
