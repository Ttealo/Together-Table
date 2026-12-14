// A new edition gets a new id. Tables keep a detached copy of the selected
// rules, form and local changes, including the calculation method version.
// Dungeon World, Sage LaTorra & Adam Koebel. Korean edition translated by
// 김성일 (도서출판 초여명), CC BY 3.0. See README for sources and adaptations.
const classes = [
  // 직업, 기본 HP, 기본 하중, 기본 피해, 종족, 가치관, 제작 중 확인할 항목
  ['도적',6,9,'d8','하플링 인간','혼돈 중립 악','주로 쓰는 수법과 준비물'],
  ['드루이드',6,6,'d6','엘프 인간 하플링','혼돈 선 중립','결연한 땅과 그곳의 동물'],
  ['마법사',4,7,'d4','엘프 인간','선 중립 악','주문서와 준비한 주문을 구분해 기록'],
  ['사냥꾼',8,11,'d8','엘프 인간','혼돈 선 중립','동물 친구와 훈련, 약점'],
  ['사제',8,10,'d6','드워프 인간','선 질서 악','섬기는 신, 교리와 준비한 주문'],
  ['성기사',10,12,'d10','인간','질서 선','사명과 맹세'],
  ['음유시인',6,9,'d6','엘프 인간','선 중립 혼돈','악기와 전문 분야'],
  ['전사',10,12,'d10','드워프 엘프 하플링 인간','선 중립 악','자신을 상징하는 장비의 특징']
].map(([job,hp,load,damage,race,alignment,hint])=>({job,hp,load,damage,race:race.split(' '),alignment:alignment.split(' '),hint}))

export const ruleBooks=[
  {
    id:'dw.kr@1',name:'던전월드',family:'dw',method:'scores@1',
    description:'1레벨 인물 제작 · 직업 8종과 여섯 능력치',
    credit:'Dungeon World · Sage LaTorra, Adam Koebel / 한국어 공개판 번역 김성일(도서출판 초여명) · CC BY 3.0 · 제작 규칙 일부 재구성',
    required:['name','job','intro','race'],unique:['job'],
    choices:{key:'job',rows:classes,depends:['race','alignment']},
    scores:{keys:['str','dex','con','int','wis','cha'],distribution:[16,15,13,12,9,8],
      modifiers:[[3,-3],[5,-2],[8,-1],[12,0],[15,1],[17,2],[18,3]]},
    derived:[
      {label:'최대 HP',base:'hp',add:'con',bonus:0},
      {label:'하중',base:'load',add:'str',modifier:true},
      {label:'기본 피해',base:'damage'}
    ]
  },
  {
    id:'simple@1',name:'간편 룰',family:'simple',method:'scores@1',
    description:'관찰·교섭·행동에 점수를 나누는 자유 설정',
    required:['name','job','intro'],unique:[],
    scores:{keys:['observe','talk','act'],pool:[1,2,3,4,5],total:9}
  }
]

// Form fields describe presentation, privacy and editing capabilities.
// Requirement/validation, choices and derived values belong to the rules.
const textField=(key,label,options={})=>({key,label,...options})
const identity=[textField('name','PC 이름'),textField('job','직업')]
const background=[
  textField('intro','공개 소개',{long:true,assist:true}),
  textField('motive','동기',{assist:true}),
  textField('relation','관계',{assist:true})
]
const secretField=textField('secret','GM에게만 전할 비밀',{long:true,audience:'gm'})
const abilityFields=entries=>Object.entries(entries).map(([key,label],index)=>textField(key,label,index?{}:{group:'능력치'}))
const dwFields=[
  ...identity,textField('race','종족'),textField('alignment','공개할 가치관'),
  ...abilityFields({str:'근력',dex:'민첩성',con:'체력',int:'지능',wis:'지혜',cha:'매력'}),
  {...background[0],group:'인물과 인연'},background[1],{...background[2],label:'인연'},
  textField('focus','직업별 선택과 시작 액션',{long:true,assist:true,usesHint:true}),
  textField('gear','장비 메모',{long:true}),secretField
]

// These are writing prompts for one form, not additional mandatory rules.
// All jobs use the same three visible fields. No hidden per-job draft is sent.
const jobPrompts={
  도적:{
    focus:'덫 전문가로서 주로 살피는 단서',
    specialization:'선택한 독 한 종류와 시작 보유량',
    starting:'일행과 상의할 첫 임무와 시도할 수법'
  },
  드루이드:{
    focus:'신령과 결연한 지형 한 곳',
    specialization:'변신해도 남는 신체의 증표',
    starting:'그 땅에 사는 동물과 첫 변신 후보'
  },
  마법사:{
    focus:'주문서에 배운 1레벨 주문 세 가지',
    specialization:'종족 특전과 간편주문',
    starting:'준비한 주문 목록 · 1레벨 시작 시 간편주문 외 레벨 합계 2 이하'
  },
  사냥꾼:{
    focus:'동물 친구의 이름과 종류',
    specialization:'동물의 사나움·교활함·장갑·본능',
    starting:'동물의 특성, 추가 훈련과 약점'
  },
  사제:{
    focus:'섬기는 신의 이름과 관장 영역',
    specialization:'핵심 교리 한 가지와 탄원의 조건',
    starting:'예배로 받은 준비 주문과 암송주문을 나눠 기록'
  },
  성기사:{
    focus:'신성한 임무를 맡는다면 그 목적과 대상',
    specialization:'임무에 필요한 축복 후보 두 가지까지',
    starting:'GM이 정할 맹세와 아직 논의 중인 조건'
  },
  음유시인:{
    focus:'시인의 학식으로 고른 전문 분야 한 가지',
    specialization:'악기와 즐겨 연주하는 곡',
    starting:'마법의 곡조로 누구에게 어떤 도움을 줄지'
  },
  전사:{
    focus:'인물의 상징인 고유병기의 이름과 외형',
    specialization:'시트에 적을 특징과 태그',
    starting:'종족 특전과 동료에게 알려 줄 내 역할'
  }
}

const jobMemo=(key,label)=>textField(key,label,{long:true,assist:true,jobPrompt:true})
const dwPlaybook={
  id:'dw.playbook@1',family:'dw',name:'던전월드 직업 시트',jobPrompts,
  fields:[
    ...identity,textField('race','종족'),textField('alignment','공개할 가치관'),
    textField('look','외모',{long:true,assist:true,placeholder:'눈빛과 머리, 옷차림, 체격 등 첫인상'}),
    ...abilityFields({str:'근력',dex:'민첩성',con:'체력',int:'지능',wis:'지혜',cha:'매력'}),
    {...jobMemo('focus','직업 핵심 선택'),group:'직업과 시작 액션'},
    jobMemo('specialization','세부 선택'),jobMemo('starting','시작 준비'),
    textField('gear','시작 장비와 소지품',{long:true,placeholder:'고른 장비, 무게와 수량을 적어 두세요.'}),
    {...background[0],group:'소개와 인연'},
    {...background[1],long:true},
    textField('alignmentNote','가치관을 드러낼 행동',{long:true,assist:true,placeholder:'동료에게 공개할 행동만 적어 주세요.'}),
    {...background[2],long:true,label:'인연',placeholder:'상대 PC와 의논한 관계를 한 줄에 하나씩 적어 주세요.'},
    {...secretField,group:'GM 전용'}
  ]
}
const dwCreation={
  id:'dw.playbook@2',family:'dw',name:'던전월드 · 1레벨 캐릭터',startId:'dw.start@1',
  fields:[
    ...dwPlaybook.fields.filter(f=>!f.jobPrompt&&f.key!=='gear').flatMap(f=>f.key==='intro'?[
      textField('focus','시작 액션과 장비 메모',{group:'모험 준비',long:true,assist:true,
        placeholder:'어떻게 힘을 얻었나요? 물건에 얽힌 사연이나 GM과 상의할 점을 적어도 좋아요.'}),f
    ]:[f])
  ]
}
export const sheetForms=[
  {id:'dw.pc@1',family:'dw',name:'기본 시트',fields:dwFields},
  {id:'dw.story@1',family:'dw',name:'이야기 시트 · 고향과 말버릇 추가',
    fields:[...dwFields.slice(0,-1),textField('hometown','고향',{assist:true}),textField('habit','말버릇',{assist:true}),secretField]},
  dwPlaybook,dwCreation,
  {id:'simple.pc@1',family:'simple',name:'간편 시트',fields:[
    ...identity,...background,secretField,...abilityFields({observe:'관찰',talk:'교섭',act:'행동'})
  ]}
]

// Only these authored patches are selectable. The client passes ids,
// never arbitrary paths, scripts, formulas or entire rule definitions.
export const houseOptions=[
  {id:'dw.shared-job@1',base:'dw.kr@1',label:'같은 직업 허용',path:['unique'],expect:['job'],value:[]},
  {id:'dw.extra-hp@1',base:'dw.kr@1',label:'최대 HP에 2 추가',path:['derived',0,'bonus'],expect:0,value:2}
]
