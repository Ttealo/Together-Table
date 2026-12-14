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
// Each rule has exactly one sheet form. Stored tables keep only the ids.
const textField=(key,label,options={})=>({key,label,...options})
const identity=[textField('name','PC 이름'),textField('job','직업')]
const secretField=textField('secret','GM에게만 전할 비밀',{long:true,audience:'gm'})
const abilityFields=entries=>Object.entries(entries).map(([key,label],index)=>textField(key,label,index?{}:{group:'능력치'}))

export const sheetForms=[
  {id:'dw.playbook@2',family:'dw',name:'던전월드 · 1레벨 캐릭터',startId:'dw.start@1',fields:[
    ...identity,textField('race','종족'),textField('alignment','공개할 가치관'),
    textField('look','외모',{long:true,placeholder:'눈빛과 머리, 옷차림, 체격 등 첫인상'}),
    ...abilityFields({str:'근력',dex:'민첩성',con:'체력',int:'지능',wis:'지혜',cha:'매력'}),
    textField('focus','시작 액션과 장비 메모',{group:'모험 준비',long:true,
      placeholder:'어떻게 힘을 얻었나요? 물건에 얽힌 사연이나 GM과 상의할 점을 적어도 좋아요.'}),
    textField('intro','공개 소개',{long:true,group:'소개와 인연'}),
    textField('motive','동기',{long:true}),
    textField('alignmentNote','가치관을 드러낼 행동',{long:true,placeholder:'동료에게 공개할 행동만 적어 주세요.'}),
    textField('relation','인연',{long:true,placeholder:'상대 PC와 의논한 관계를 한 줄에 하나씩 적어 주세요.'}),
    {...secretField,group:'GM 전용'}
  ]},
  {id:'simple.pc@1',family:'simple',name:'간편 시트',fields:[
    ...identity,textField('intro','공개 소개',{long:true}),textField('motive','동기'),textField('relation','관계'),
    secretField,...abilityFields({observe:'관찰',talk:'교섭',act:'행동'})
  ]}
]

// Only these authored variants are selectable. The client passes ids;
// each variant edits a private copy of its rule with local code.
export const houseOptions=[
  {id:'dw.shared-job@1',base:'dw.kr@1',label:'같은 직업 허용',apply:rule=>{rule.unique=[]}},
  {id:'dw.extra-hp@1',base:'dw.kr@1',label:'최대 HP에 2 추가',apply:rule=>{rule.derived[0].bonus+=2}}
]

// Dungeon World forms retired in 0.7.0. Tables that used them open with the
// current form; fields only those forms had are kept as read-only notes.
export const retiredForms={'dw.pc@1':'기본 시트','dw.story@1':'이야기 시트','dw.playbook@1':'직업 시트'}
export const retiredFields={gear:'장비 메모',hometown:'고향',habit:'말버릇',specialization:'세부 선택',starting:'시작 준비'}
