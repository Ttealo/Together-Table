// packs.js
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

// dw-moves.js
// Dungeon World (Sage LaTorra, Adam Koebel), 한국어 공개판 김성일 번역,
// 도서출판 초여명, CC BY 3.0. https://sites.google.com/view/dwtemporary/직업
// 1레벨 핵심 액션과 제작 선택을 요약하고 연기 도움말을 덧붙였다.
// 플레이 중 판정으로 고르는 결과는 시트 제출 요건에 넣지 않는다.
const dwMove=(name,detail)=>({name,detail})
const dwMoveGroup=(key,label,entries,extra={})=>({
  key,label,min:1,max:1,options:entries.map(([id,label,detail])=>({id,label,detail})),...extra
})
const dwMoveText=(key,label,hint,when)=>({
  key,label,min:1,max:1,text:true,hint,...(when?{when}:{})
})

// 동물 친구의 사나움, 교활함, 장갑, 본능. 표시와 선택 수는 같은 표를 쓴다.
const dwCompanions=[
  ['sturdy',2,1,1,1],['clever',2,2,0,1],['steady',1,2,1,1],['fierce',3,1,1,2]
]
const dwCompanionCount=index=>({
  key:'companionStats',counts:Object.fromEntries(dwCompanions.map(row=>[row[0],row[index]]))
})
const dwReachOptions=[
  ['hand','반걸음','바로 맞닿은 장면에 어울리는 거리 태그예요.'],
  ['close','한걸음','한 걸음 사이를 두는 장면에 어울려요.'],
  ['reach','몇걸음','여러 걸음 떨어진 장면을 나타내요.']
]

export const dwMoves={
  도적:{
    guide:'남들이 지나친 이상한 낌새를 알아채고 일행에게 귀띔하는 재미가 있어요. 몰래 지나가고 싶다면 타기트 기름을, 잠시 아는 척을 하고 싶다면 황금근을 눈여겨보세요.',
    races:{
      하플링:'원거리 공격의 피해에 2를 더해요.',
      인간:'범죄에 관한 지식 더듬기와 상황 파악 판정에 +1을 받아요.'
    },
    moves:[
      dwMove('덫 전문가','위험한 곳을 살필 때 +민. 10+면 예비 3점, 7~9면 1점을 얻고 1점마다 덫이나 숨은 것에 관해 한 가지 물어요.'),
      dwMove('프로의 솜씨','잠금이나 덫을 풀 때 +민. 10+면 깔끔하게 성공하고 7~9면 성공하되 GM이 의심·위험·대가 중 둘을 제시해요.'),
      dwMove('암습','빈틈을 보인 상대와 근접했을 때 일반 피해 대신 +민을 굴릴 수 있어요. 10+면 효과 둘, 7~9면 하나를 골라요.'),
      dwMove('희박한 도덕관념','누가 내 가치관을 탐지하면 실제와 다른 가치관을 보여 줄 수 있어요.'),
      dwMove('독의 기술','고른 독은 위험 없이 다뤄요. 재료와 시간, 안전한 공간이 갖춰지면 비용 없이 3회분을 보충할 수 있어요.')
    ],
    alignments:{
      혼돈:'계획도 없이 위험에 뛰어들어요.',
      중립:'들키지 않고 이동하거나 잠입해요.',
      악:'내 잘못이나 내 몫의 위험을 남에게 떠넘겨요.'
    },
    groups:[
      dwMoveGroup('poison','독의 기술',[
        ['tagit','타기트 기름','투여 · 음식에 타거나 조심스럽게 발라요. 대상이 얕은 잠에 들어요.'],
        ['blood','박혈초','접촉 · 날붙이에 발라 쓸 수 있어요. 효과가 끝날 때까지 대상이 주는 피해가 1d4 줄어요.'],
        ['gold','황금근','투여 · 음식에 타거나 조심스럽게 발라요. 처음 본 존재를 친구로 믿어요. 친구답지 않게 행동하면 풀려요.'],
        ['tears','뱀눈물','접촉 · 날붙이에 발라 쓸 수 있어요. 대상이 받는 피해를 두 번 굴려 더 큰 값을 써요.']
      ],{hint:'여기서 고른 종류가 시작 장비의 독 3회분이에요.'})
    ]
  },
  드루이드:{
    guide:'동물의 눈으로 일행이 놓친 길을 발견하고 신령의 목소리를 들을 수 있어요. 가장 먼저 변신하고 싶은 동물을 떠올린 뒤 그 동물이 사는 땅을 고르세요.',
    races:{
      엘프:'결연한 땅에 거대한 숲이 항상 포함돼요.',
      인간:'결연한 땅과 상관없이 가축으로도 변신할 수 있어요.',
      하플링:'야영할 때 나와 일행 모두 HP를 1d6씩 더 회복해요.'
    },
    moves:[
      dwMove('대지의 아들/딸','결연한 땅에 사는 짐승이라면 어떤 모습이든 취할 수 있어요. 모습을 바꿔도 증표가 남아요.'),
      dwMove('자연의 보살핌','먹고 마시지 않아도 살 수 있어요. 식량을 소비할 때 내 몫을 빼요.'),
      dwMove('신령어','결연한 땅의 동물이나 본질을 연구한 동물이 내는 소리를 말처럼 알아들어요.'),
      dwMove('변신','신령에게 변신을 청할 때 +혜. 10+면 예비 3점, 7~9면 2점, 6-면 1점과 GM의 개입이 있어요. 1점으로 새 모습의 액션을 쓰고 소진하면 돌아와요.'),
      dwMove('본질의 연구','한 동물의 신령에 대해 시간을 들여 명상하면 그 종류로도 변신할 수 있어요.')
    ],
    alignments:{
      혼돈:'문명을 상징하는 것을 무너뜨려요.',
      선:'사람이나 다른 존재가 자라도록 도와요.',
      중립:'자연의 질서를 거스르는 위협을 없애요.'
    },
    groups:[
      dwMoveGroup('land','결연한 땅',[
        ['forest','거대한 숲','나무 사이로 날거나 가지를 타고 다니는 동물을 떠올려 보세요.'],
        ['plain','속삭이는 평야','풀숲에 숨거나 탁 트인 들판을 달리는 동물이 어울려요.'],
        ['desert','광활한 사막','낮 더위를 피해 모래 속으로 파고드는 짐승은 어때요?'],
        ['swamp','악취 나는 늪','진흙과 얕은 물을 오가는 동물을 떠올려 보세요.'],
        ['delta','너른 삼각주','강줄기가 갈라지는 모래톱에서 물새가 뭘 봤을까요?'],
        ['depths','땅 속 깊은 곳','빛이 없는 동굴에서도 길을 찾는 동물이 어울려요.'],
        ['isles','초록빛 섬들','섬 사이를 건너다니는 바닷새나 바다짐승을 생각해 보세요.'],
        ['peaks','솟아오른 산맥','가파른 비탈에서도 발을 헛디디지 않는 동물이 어울려요.'],
        ['north','얼어붙은 북방','눈보라 속을 걸어 다니는 짐승은 어떤 모습일까요?'],
        ['wastes','황량한 불모지','바위틈에서 물과 먹이를 찾아내는 동물을 떠올려 보세요.']
      ],{hint:'엘프는 다른 땅을 골라도 거대한 숲과 결연해요. 이곳에 사는 동물은 GM과 함께 상상해 보세요.'}),
      dwMoveText('mark','드루이드의 증표','어느 모습으로 변해도 남는 특징을 적어요. 예를 들어 늪의 물빛이 감도는 눈동자처럼요.'),
      // 원문에 없는 상상용 질문이다. 비워 둬도 제출할 수 있다.
      {...dwMoveText('firstShape','처음 변신해 보고 싶은 모습',
        '결연한 땅에서 처음 빌려 볼 동물은 무엇일까요? 그 몸으로 무엇을 해 보고 싶나요? 떠오르지 않으면 비워 두세요.'),min:0}
    ]
  },
  마법사:{
    guide:'어떤 주문을 챙겼는지에 따라 같은 난관도 다른 방식으로 풀어낼 수 있어요. 주문서에 세 가지를 적은 뒤 첫 장면에서 쓸 한두 가지를 준비해 보세요.',
    races:{
      엘프:'마법 탐지를 간편주문으로 익혀 늘 준비해 둬요.',
      인간:'사제 주문 하나를 골라 마법사 주문으로 쓸 수 있어요.'
    },
    moves:[
      dwMove('주문서','간편주문 전부와 1레벨 주문 세 개를 기록하고 시작해요. 레벨이 오를 때마다 주문 하나를 더 배워요.'),
      dwMove('주문 준비','한 시간 동안 정독해 준비 목록을 바꿔요. 내 레벨 이하 주문을 하나 이상, 레벨 합계는 내 레벨+1까지예요. 간편주문은 전부 따로 준비돼요.'),
      dwMove('주문 시전','준비한 주문을 쓸 때 +지. 10+면 그대로 성공하고 7~9면 성공과 함께 곤경, 시전 -1, 해당 주문 망각 중 하나를 골라요.'),
      dwMove('주문 방어','공격받을 때 유지 중인 주문을 끝내고 그 주문의 레벨만큼 피해를 덜 받아요.'),
      dwMove('마법 의식','힘이 깃든 곳에서 원하는 마법 효과를 이야기하면 GM이 실현 조건을 1~4가지 정해요.')
    ],
    alignments:{
      선:'내 마법으로 다른 사람을 직접 도와요.',
      중립:'마법에 얽힌 수수께끼의 단서를 밝혀내요.',
      악:'마법으로 두려움과 혼란을 퍼뜨려요.'
    },
    groups:[]
  },
  사냥꾼:{
    guide:'동물 친구와 신호를 주고받으며 두 캐릭터의 호흡을 연기해 보세요. 여러 역할을 맡기고 싶다면 교활함이 +2인 조합이 좋아요.',
    races:{
      엘프:'험난한 여정에서 어떤 역할이든 10+ 결과를 얻어요.',
      인간:'던전이나 도시에서 야영하면 내 식량을 쓰지 않아요.'
    },
    moves:[
      dwMove('사냥과 추적','사람이나 짐승의 흔적을 쫓을 때 +혜. 7+면 자취가 크게 바뀐 곳까지 따라가고 10+면 대상의 단서나 자취가 끊긴 이유도 알아요.'),
      dwMove('정조준','무방비 상태이거나 기습당한 상대에게 원거리 특수 효과를 원하면 +민. 7~9면 효과만, 10+면 일반 피해도 적용해요.'),
      dwMove('동물 친구','말은 못 해도 내 뜻을 따르는 동물이 곁에 있어요. 인간형 생물과의 전투는 기본으로 훈련받았어요.'),
      dwMove('명령','훈련을 살리면 협공 피해에 사나움, 추적·상황 파악·협상에 교활함, 내 장갑에 친구의 장갑, 나를 방해하는 PC의 판정에 본능을 더해요.')
    ],
    alignments:{
      혼돈:'몸이나 마음, 사회적 처지를 구속하는 굴레에서 누군가를 풀어 줘요.',
      선:'자연을 거스르는 위협에 맞서 위험을 감수해요.',
      중립:'야생의 영이나 동물을 도와요.'
    },
    groups:[
      dwMoveText('companionName','동물 친구의 이름','위험한 순간에도 단번에 부를 수 있는 이름을 지어 보세요.'),
      dwMoveGroup('companionType','동물 친구의 종류',[
        ['cat','고양이','일행보다 높은 곳에서 내려다보는 친구는 어때요?'],
        ['bear','곰','낯선 이들이 놀랄 만큼 커다란 친구예요.'],
        ['mule','노새','오래 길을 걷다 정든 사이를 그려 보세요.'],
        ['wolf','늑대','일행을 자기 무리로 여기는 늑대는 어때요?'],
        ['eagle','독수리','하늘에서 본 광경을 어떤 몸짓으로 전할까요?'],
        ['hawk','매','머리 위를 맴돌다가 팔에 내려앉는 모습을 떠올려 보세요.'],
        ['pigeon','비둘기','장터나 광장에서도 자연스럽게 어울려요.'],
        ['owl','올빼미','야영지에서 밤을 함께 지새우는 벗이에요.'],
        ['rat','쥐','주머니 속에서 얼굴만 빼꼼 내미는 친구예요.'],
        ['puma','퓨마','바위 위에서 일행을 기다리는 모습을 그려 보세요.']
      ],{hint:'종류와 능력치는 따로 골라요. 장면에서 실제로 할 수 있는 일은 GM과 상의하세요.'}),
      dwMoveGroup('companionStats','동물 친구의 능력치',dwCompanions.map(([id,f,c,a,i])=>[
        id,'사나움 +'+f+' · 교활함 +'+c+' · 장갑 '+a+' · 본능 +'+i,
        '특성 '+f+'개, 추가 훈련 '+c+'개, 약점 '+i+'개를 골라요.'
      ])),
      dwMoveGroup('companionTraits','동물 친구의 특성',[
        ['keen','예리한 감각','남들보다 먼저 알아채는 소리나 냄새가 있어요.'],
        ['strong','건장함','힘쓰는 일을 믿고 맡길 듬직한 친구예요.'],
        ['fast','빠름','일행이 따라잡기 힘들 만큼 재빨라요.'],
        ['camouflage','보호색','어떤 풍경 속에서 눈에 띄지 않을까요?'],
        ['quiet','은밀한 움직임','발소리를 거의 내지 않고 다녀요.'],
        ['imposing','위협적임','가만히 바라보기만 해도 상대가 움찔해요.'],
        ['adaptive','적응력','처음 보는 환경에도 금세 익숙해져요.'],
        ['tireless','지구력','긴 여행 뒤에도 생기가 넘쳐요.'],
        ['calm','침착함','주변이 소란스러워도 차분하게 기다려요.'],
        ['big','큰 몸집','같은 종류 가운데서도 유난히 커요.'],
        ['ferocious','흉포함','화를 내면 일행도 깜짝 놀랄 정도예요.']
      ],{max:3,countBy:dwCompanionCount(1),hint:'사나움 수치만큼 골라요.'}),
      dwMoveGroup('companionTraining','동물 친구의 추가 훈련',[
        ['guard','경비','맡은 곳을 지키고 이상을 알려요.'],
        ['perform','공연','재주를 부려 구경꾼의 눈길을 끌어요.'],
        ['monsters','괴물 전투','낯선 괴물과 맞닥뜨려도 함께 싸워요.'],
        ['labor','노동','짐 나르기 등 일손이 필요한 때 도와요.'],
        ['hunt','사냥','사냥감을 쫓는 일에 익숙해요.'],
        ['search','수색','사라진 물건이나 사람을 찾아요.'],
        ['travel','여행','낯선 길과 오랜 이동에 익숙해요.'],
        ['scout','척후','일행보다 먼저 가서 앞길을 살펴요.']
      ],{max:2,countBy:dwCompanionCount(2),hint:'기본 훈련은 인간형 생물과의 전투예요. 교활함 수치만큼 더 골라요.'}),
      dwMoveGroup('companionWeaknesses','동물 친구의 약점',[
        ['timid','겁이 많음','깜짝 놀라면 어디에 숨을까요?'],
        ['stubborn','고집이 셈','마음먹은 일에서 관심을 돌리기 어려워요.'],
        ['forgetful','나쁜 기억력','익숙한 사람도 가끔 못 알아봐요.'],
        ['wild','난폭함','흥분하면 달래기가 쉽지 않아요.'],
        ['slow','느림','일행이 걸음에 맞춰 기다려 줘야 해요.'],
        ['limp','다리를 절음','울퉁불퉁한 길에서는 특히 보살핌이 필요해요.'],
        ['scary','무서운 외모','반갑게 다가가도 사람들이 겁을 먹어요.'],
        ['worn','피폐함','지쳐 보이는 이 친구에게 무슨 일이 있었나요?']
      ],{max:2,countBy:dwCompanionCount(4),hint:'본능 수치만큼 골라요.'})
    ]
  },
  사제:{
    guide:'내가 믿는 신의 뜻을 동료에게 어떻게 보여 줄지 상상해 보세요. 도움을 청하고 싶은 일을 떠올려 관장 영역을 정한 뒤, 어떤 행동으로 믿음을 보일지 교리를 골라요.',
    races:{
      드워프:'돌과 대화하는 데 한해 목석의 말을 암송주문으로 얻어요.',
      인간:'마법사 주문 하나를 골라 사제 주문으로 쓸 수 있어요.'
    },
    moves:[
      dwMove('신','섬기는 존재의 이름과 그 신이 맡은 영역, 신앙의 핵심 교리를 정해요.'),
      dwMove('탄원','교리에 맞춰 신에게 청하면 GM이 신의 영역에 관련된 정보나 도움을 정해 줘요.'),
      dwMove('언데드 퇴치','성표를 들고 보호를 청할 때 +혜. 7+면 기도 중 접근을 막고 10+면 언데드가 지성에 따라 멍해지거나 달아나요. 공격받으면 풀려요.'),
      dwMove('예배','한 시간 예배로 주문을 새로 받아요. 내 레벨 이하 주문을 하나 이상, 레벨 합계는 내 레벨+1까지예요. 암송주문은 전부 따로 받아요.'),
      dwMove('주문 시전','신이 내린 주문을 쓸 때 +혜. 10+면 그대로 성공하고 7~9면 성공과 함께 곤경, 시전 -1, 해당 주문 박탈 중 하나를 골라요.')
    ],
    alignments:{
      선:'남을 치유하려고 위험을 감수해요.',
      질서:'신의 뜻이나 교리를 지키려다 위험에 처해요.',
      악:'남을 해쳐 내 신이나 교회가 더 뛰어남을 보여 줘요.'
    },
    groups:[
      dwMoveText('deity','섬기는 신의 이름','신이나 그에 버금가는 존재를 부를 이름을 지어요. 다른 인물이 섬기는 신과 같아도 좋아요.'),
      dwMoveGroup('domain','신의 관장 영역',[
        ['healing','치유와 복구','상처 입은 사람이나 무너진 마을을 떠올려 보세요.'],
        ['conquest','무력에 의한 정복','누가 땅을 차지하고 다스릴지에 관심을 가져요.'],
        ['civilization','문명','도시와 법, 사람들이 함께 살아가는 질서를 다뤄요.'],
        ['knowledge','지식과 숨겨진 것들','오래된 비밀과 잊힌 기록을 좇는 이들이 찾는 신이에요.'],
        ['outcasts','무시되고 핍박 받는 자들','세상에서 밀려난 이들의 호소에 귀를 기울여요.'],
        ['underworld','땅 밑의 세계','지하에 사는 이들과 깊은 곳의 사연을 관장해요.']
      ]),
      dwMoveGroup('doctrine','핵심 교리',[
        ['suffering','신성한 고난','몸소 고난을 견뎌 신에게 탄원해요.'],
        ['secrets','비밀을 지키는 교단','새로운 비밀을 얻어 탄원해요.'],
        ['offerings','제물 의식','신이 기뻐할 제물을 바쳐 탄원해요.'],
        ['judgment','전투를 통한 심판','내가 직접 거둔 승리를 바탕으로 탄원해요.']
      ],{hint:'신에게 탄원할 때 무엇을 바치거나 이루어야 할지 결정해요.'})
    ]
  },
  성기사:{
    guide:'어떤 약속이라면 힘을 잃을 위험을 무릅쓰고도 지킬지 생각해 보세요. 모험을 시작하며 맹세할 일이 이미 있다면 신성한 임무를 고르고, 아직 없다면 나중에 정해도 돼요.',
    races:{
      인간:'잠깐이라도 신에게 길을 물으면 주변의 악이 있는지, 무엇인지 GM이 사실대로 알려 줘요.'
    },
    moves:[
      dwMove('안수치료','환자에게 손을 얹고 기도할 때 +매. 7+면 HP 1d8을 회복시키거나 질병 하나를 고쳐요. 7~9면 그 피해나 병을 내가 떠안아요.'),
      dwMove('갑옷을 옷처럼','갑옷을 입어도 불편 태그는 무시해요.'),
      dwMove('내가 법이다','신의 권위로 NPC에게 명령할 때 +매. 7+면 NPC가 복종·도주·공격 중 골라요. 그 상대에 대한 다음 판정은 10+면 +1, 6-면 -1이에요.'),
      dwMove('신성한 임무','몸을 정갈히 하고 기도한 뒤 임무를 맹세하면 축복을 두 가지까지 골라요. GM이 정한 맹세를 지켜야 축복이 이어져요.')
    ],
    alignments:{
      질서:'불신자나 죄인에게 자비를 베풀지 않아요.',
      선:'나보다 약한 이를 지키기 위해 위험을 감수해요.'
    },
    groups:[
      dwMoveGroup('quest','신성한 임무',[
        ['active','임무를 맡고 시작','목적과 축복을 정한 뒤 GM에게 지켜야 할 맹세를 물어보세요.']
      ],{min:0,hint:'모험 도중 임무를 맡을 생각이라면 비워 두세요.'}),
      dwMoveGroup('questPurpose','임무의 목적',[
        ['slay','공동의 적 처단','모두를 위협하는 적을 없애겠다고 약속해요.'],
        ['defend','수호','부당한 공격을 받는 대상을 지켜요.'],
        ['truth','진실 규명','사건이나 존재에 얽힌 진실을 밝혀요.']
      ],{when:{key:'quest',id:'active'}}),
      dwMoveText('questTarget','임무의 대상','누구를 지키거나 물리칠지, 무엇의 진실을 밝힐지 구체적으로 적어요.',{key:'quest',id:'active'}),
      dwMoveGroup('blessings','임무의 축복',[
        ['direction','방향 감지','정한 대상이 어디에 있는지 언제든 방향을 알아요.'],
        ['immunity','피해 면역','정한 한 가지 원인으로 다치지 않아요.'],
        ['authority','신의 증표','신의 권위를 보여 주는 표식이 생겨요.'],
        ['lies','거짓 간파','남이 거짓말하면 바로 알아차려요.'],
        ['voice','언어를 넘는 목소리','서로 말이 달라도 내 말을 전할 수 있어요.'],
        ['sustenance','허기와 피로 극복','배고픔과 갈증, 졸음을 느끼지 않아요.']
      ],{min:0,max:2,when:{key:'quest',id:'active'}}),
      dwMoveText('directionTarget','방향을 감지할 대상','방향을 항상 알고 싶은 대상 하나를 정해요.',{key:'blessings',id:'direction'}),
      dwMoveText('immunityTarget','면역을 얻을 대상','어떤 피해를 피할지 GM과 범위를 정해요. 불이나 주술처럼요.',{key:'blessings',id:'immunity'}),
      dwMoveGroup('vows','GM이 정한 맹세',[
        ['honor','명예','속임수와 비겁한 수단을 쓰지 않아요.'],
        ['temperance','절제','지나친 식탐과 육체의 쾌락을 삼가요.'],
        ['piety','경건','날마다 종교 의식을 치러요.'],
        ['valor','용맹','악한 존재를 살려 두지 않아요.'],
        ['truth','진실','거짓말하지 않아요.'],
        ['kindness','친절','누구든 곤경에 빠졌다면 보살펴요.']
      ],{max:6,manual:true,when:{key:'quest',id:'active'},hint:'GM이 하나 이상 정해요. 준비 대화에서 확인한 맹세만 기록하세요.'})
    ]
  },
  음유시인:{
    guide:'낯선 유적에서 오래된 노래 한 구절을 떠올리며 GM과 과거 이야기를 만들 수 있어요. 어떤 수수께끼를 남보다 먼저 알아보고 싶은지 생각해 학식 분야를 고르세요.',
    races:{
      엘프:'중요하다고 여긴 장소에서 GM에게 그곳의 역사적 사실 하나를 물어볼 수 있어요.',
      인간:'처음 간 마을에서는 악사를 환대하는 주민이 나를 손님으로 초대해요.'
    },
    moves:[
      dwMove('마법의 곡조','음악으로 아군 한 명에게 치유·피해 보너스·정신 마법 해제·협조 강화 중 하나를 줄 때 +매. 7~9면 주의를 끌거나 다른 이도 영향을 받아요.'),
      dwMove('시인의 학식','내 전문 분야에서 중요하다고 여긴 대상을 처음 보면 GM에게 한 가지를 물어요. 어디서 들은 이야기인지 되물을 수도 있어요.'),
      dwMove('진솔한 대화','마음을 터놓을 때 서로의 목적이나 감정 등에 관한 질문을 목록에서 하나씩 고르고 솔직하게 답해요.'),
      dwMove('추억의 거리','전에 들른 마을에 돌아오면 마지막 방문 시기를 말해요. GM이 그사이 달라진 점을 알려 줘요.')
    ],
    alignments:{
      선:'음유시인의 솜씨로 누군가를 도와요.',
      중립:'다툼을 피하거나 팽팽한 분위기를 풀어요.',
      혼돈:'남이 계획에 없던 큰 결정을 그 자리에서 내리도록 부추겨요.'
    },
    groups:[
      dwMoveGroup('lore','시인의 학식',[
        ['magic','마법과 주문','마법이 깃든 물건이나 주문의 내력을 물어보세요.'],
        ['undead','망자와 언데드','떠도는 혼령에게 어떤 사연이 있을까요?'],
        ['history','세계의 역사','폐허가 된 도시의 옛 이름을 아는 건 어떨까요?'],
        ['beasts','특이한 생물들','낯선 생물을 다룬 노래에서 단서를 끌어내요.'],
        ['planes','여러 이계들','다른 세계로 통하는 문 너머가 궁금하다면 좋아요.'],
        ['heroes','옛 영웅들의 전설','동상 속 주인공의 모험을 노래한 적이 있을지도 몰라요.'],
        ['gods','신들과 그 부하들','어느 신을 섬기던 사원인지 물어보세요.']
      ])
    ]
  },
  전사:{
    guide:'고유병기를 누가 물려주었고 왜 소중한지 동료에게 들려주세요. 원하는 장면에 맞는 특징 두 개를 고른 뒤 장비 무게도 함께 확인하세요.',
    races:{
      드워프:'함께 술을 마시는 사람과 협상할 때 매력 대신 체력으로 판정해도 돼요.',
      엘프:'고른 한 종류에 정밀 태그가 있는 것으로 취급해요.',
      하플링:'작은 몸집을 이점으로 살리면 위험 돌파 판정에 +1을 받아요.',
      인간:'전투마다 한 번, 누구의 피해 주사위든 결과를 버리고 다시 굴릴 수 있어요.'
    },
    moves:[
      dwMove('창살을 굽히고 문을 들어올린다','괴력으로 물건을 부술 때 +근. 속도·주변 보호·정숙함·복구 용이성 중 10+면 셋, 7~9면 둘을 골라요.'),
      dwMove('갑옷을 옷처럼','갑옷을 입어도 불편 태그는 무시해요.'),
      dwMove('고유병기','전사를 상징하는 장비 한 점의 형태와 거리, 특징 두 개와 외관을 정해요. 기본 무게는 2예요.')
    ],
    alignments:{
      선:'나보다 약한 이를 지켜요.',
      중립:'강한 상대를 쓰러뜨려요.',
      악:'항복했거나 저항할 수 없는 적의 목숨을 빼앗아요.'
    },
    groups:[
      dwMoveText('elfPrecision','엘프 특전 · 정밀','정밀 태그를 받을 장비 종류 하나를 적어요.',{race:'엘프'}),
      dwMoveGroup('signatureForm','고유병기의 형태',[
        ['sword','도검','가문의 문장이 새겨진 유산은 어때요?'],
        ['axe','도끼','고향 숲의 전설을 품고 있어요.'],
        ['hammer','망치','옛 장인의 표식이 남아 있어요.'],
        ['spear','창','잊힌 왕국의 깃발 색이 남아 있어요.'],
        ['flail','도리깨','누구도 흉내 낼 수 없는 소리로 기억돼요.'],
        ['fist','주먹','전사 본인이 곧 전설인 셈이에요.']
      ],{hint:'형태는 인물을 그려 보는 출발점이에요. 거리와 특징은 아래에서 따로 정해요.'}),
      dwMoveGroup('signatureReach','고유병기의 거리',dwReachOptions),
      dwMoveGroup('signatureTraits','고유병기의 특징',[
        ['heavy','갈퀴와 못','피해 +1, 무게 +1.'],
        ['sharp','예리','관통 +2.'],
        ['balanced','균형 발군','정밀 태그를 얻어요.'],
        ['serrated','톱날','피해 +1.'],
        ['glow','빛남','정한 종류의 생물이나 괴물이 다가오면 빛나요.'],
        ['giant','거대','파괴적·괴력 태그를 얻어요.'],
        ['versatile','다목적','기본 거리 외에 거리 태그를 하나 더 골라요.'],
        ['masterwork','명장의 작품','무게 -1.']
      ],{min:2,max:2}),
      dwMoveText('glowTarget','빛을 내게 하는 존재','어떤 종류의 생물이나 괴물이 가까이 오면 빛나는지 적어요.',{key:'signatureTraits',id:'glow'}),
      dwMoveGroup('extraReach','다목적 · 추가 거리',dwReachOptions,{
        when:{key:'signatureTraits',id:'versatile'},excludeKey:'signatureReach'
      }),
      dwMoveGroup('signatureLook','고유병기의 생김새',[
        ['antique','고풍스러움','어느 시대부터 전해 내려왔을까요?'],
        ['flawless','흠 없음','오래 지나도 처음 모습 그대로예요.'],
        ['ornate','화려함','장식만으로도 사람들이 주인을 알아봐요.'],
        ['bloody','피에 물듦','과거의 사건을 떠올리게 하는 자국이 있어요.'],
        ['sinister','음험함','보는 이가 알 수 없는 불안을 느껴요.']
      ])
    ]
  }
}

// dw-gear.js
// Dungeon World, Sage LaTorra & Adam Koebel. 한국어 공개판 김성일 옮김
// (도서출판 초여명), CC BY 3.0. 직업별 1레벨 시작품과 선택 묶음을 재구성했다.
// https://sites.google.com/view/dwtemporary/직업
// https://sites.google.com/view/dwtemporary/장비
// weight는 한 행 전체의 게임 무게다. quantity와 uses를 다시 곱하지 않는다.
// 발수는 개수나 회분이 아닌 별개의 게임 태그다. 기본 장갑과 추가 장갑도 구분한다.
function makeDwGear(){
  const item=(name,weight,extra={})=>({name,weight,...extra})
  const option=(id,label,...items)=>({id,label,items})
  const group=(key,label,hint,options,count=1)=>({key,label,hint,min:count,max:count,options})
  const ration=()=>item('던전용 식량',1,{uses:5})
  const supplies=()=>item('모험 장비',1,{uses:5})
  const herbs=()=>item('약초와 연고',1,{uses:2})
  const bandage=()=>item('붕대',0,{uses:3})
  const leaf=()=>item('하플링 담뱃잎',0,{uses:6})
  const potion=(quantity=1)=>item('치료약',0,{quantity})
  const antidote=(quantity=1)=>item('해독제',0,{quantity})
  // 시작금은 모두 100닢 미만이다. 추후 돈을 합산할 때 100닢마다 무게 1을 센다.
  const money=coins=>item('소지금',0,{coins})
  const leather=()=>item('가죽 갑옷',1,{armor:1})
  const mail=()=>item('사슬 갑옷',1,{armor:1})
  const scale=()=>item('미늘 갑옷',3,{armor:2})
  const shield=()=>item('방패',2,{bonusArmor:1})
  const symbol=()=>item('성표',0,{detail:'어떤 모습인지 GM과 정해요.'})
  const describeSymbol=()=>({
    key:'gearSymbol',label:'성표의 모습',min:0,max:1,text:true,options:[],
    hint:'섬기는 신을 떠올리게 하는 모양이나 색을 적어 보세요.'
  })
  const arrows=()=>item('화살 다발',1,{detail:'발수 3'})
  // 무기의 거리·특성 태그는 원문 직업표 그대로 detail에 적는다.
  const oldBow=()=>item('낡은 활',2,{detail:'중거리'})
  const huntingBow=()=>item('사냥용 활',1,{detail:'중거리, 장거리'})
  const shortSword=()=>item('소검',1,{detail:'한걸음'})
  const staff=()=>item('지팡이',1,{detail:'한걸음, 양손'})
  const spear=()=>item('창',1,{detail:'몇걸음, 투척, 중거리'})
  const instrument=(id,name,detail)=>({...option(id,name,item(name,0)),detail})

  return {
    도적:{
      items:[ration(),leather(),item('선택한 독',0,{uses:3,choiceKey:'poison',detail:'시작 액션에서 정한 종류'}),money(10)],
      groups:[
        group('gearClose','근거리 장비','두 물품이 든 세트와 가벼운 단품 중에서 골라요.',[
          option('pair','단도와 소검',item('단도',1,{detail:'반걸음'}),shortSword()),
          option('rapier','레이피어',item('레이피어',1,{detail:'한걸음, 정밀'}))
        ]),
        group('gearRange','원거리 장비','한 묶음의 무게를 보고 하중을 확인해요.',[
          option('knives','투척용 단검 세 자루',item('투척용 단검',0,{quantity:3,detail:'투척, 중거리'})),
          option('bow','낡은 활과 화살',oldBow(),arrows())
        ]),
        group('gearExtra','추가 물품','모험에 필요한 소품과 회복 물품 중에서 골라요.',[
          option('supplies','모험 장비',supplies()),option('potion','치료약',potion())
        ])
      ]
    },
    드루이드:{
      items:[],
      groups:[
        group('gearProtection','보호구','하나는 기본 장갑이고 다른 하나는 추가 장갑이에요.',[
          option('hide','생가죽 갑옷',item('생가죽 갑옷',1,{armor:1})),
          option('wood','나무 방패',item('나무 방패',1,{bonusArmor:1}))
        ]),
        group('gearMain','주 장비','결연한 땅과 어울리는 물건을 떠올려 보세요.',[
          option('club','혹몽둥이',item('혹몽둥이',2,{detail:'한걸음'})),
          option('staff','지팡이',staff()),option('spear','창',spear())
        ]),
        group('gearExtra','추가 물품','일행과 나눌 물건이나 여행에 필요한 소품을 골라요.',[
          option('supplies','모험 장비',supplies()),option('herbs','약초와 연고',herbs()),
          option('leaf','하플링 담뱃잎',leaf()),option('antidote','해독제 세 병',antidote(3))
        ])
      ]
    },
    마법사:{
      items:[item('주문서',1),ration()],
      groups:[
        group('gearStudy','방어와 연구','책 자루를 고르면 치료약 세 병도 함께 받아요.',[
          option('leather','가죽 갑옷',leather()),
          option('books','책 자루와 치료약 세 병',item('책 자루',2,{uses:5}),potion(3))
        ]),
        group('gearMain','주 장비','두 선택의 무게가 같아요. 인물의 외모와 어울리는 쪽을 골라요.',[
          option('dagger','단검',item('단검',1,{detail:'반걸음'})),option('staff','지팡이',staff())
        ]),
        group('gearExtra','추가 물품','앞에서 고른 물품과 합쳐서 수량을 확인해요.',[
          option('potion','치료약',potion()),option('antidote','해독제 세 병',antidote(3))
        ])
      ]
    },
    사냥꾼:{
      items:[supplies(),ration(),leather(),arrows()],
      groups:[
        group('gearMain','주 장비 세트','두 세트에 사냥용 활이 공통으로 들어 있어요.',[
          option('sword','사냥용 활과 소검',huntingBow(),shortSword()),
          option('spear','사냥용 활과 창',huntingBow(),spear())
        ]),
        group('gearExtra','추가 물품','기본으로 받은 물건 중 하나를 더 챙겨요.',[
          option('ration','던전용 식량',ration()),option('arrows','화살 다발',arrows())
        ])
      ]
    },
    사제:{
      items:[ration(),symbol()],
      groups:[
        describeSymbol(),
        group('gearProtection','보호구','장갑의 종류와 물품 무게를 비교해 보세요.',[
          option('mail','사슬 갑옷',mail()),option('shield','방패',shield())
        ]),
        group('gearMain','주 장비','지팡이 묶음에는 붕대도 들어 있어요.',[
          option('hammer','전투망치',item('전투망치',1,{detail:'한걸음'})),option('mace','철퇴',item('철퇴',1,{detail:'한걸음'})),
          option('staff','지팡이와 붕대',staff(),bandage())
        ]),
        group('gearExtra','추가 물품','여행 준비물과 회복 물품 중에서 골라요.',[
          option('supplies','모험 장비와 식량',supplies(),ration()),option('potion','치료약',potion())
        ])
      ]
    },
    성기사:{
      items:[ration(),scale(),symbol()],
      groups:[
        describeSymbol(),
        group('gearMain','주 장비','방패가 든 세트는 장갑과 무게가 각각 1만큼 더 커요.',[
          option('halberd','할버드',item('할버드',2,{detail:'몇걸음, +1 피해, 양손'})),
          option('sword','장검과 방패',item('장검',1,{detail:'한걸음, +1 피해 · 시작 무게는 성기사 직업표 기준. 일반 장비표에는 2로 표기돼요.'}),shield())
        ]),
        group('gearExtra','추가 물품','필요한 모험 소품과 소모품 세트 중에서 골라요.',[
          option('supplies','모험 장비',supplies()),option('travel','식량과 치료약',ration(),potion())
        ])
      ]
    },
    음유시인:{
      items:[ration()],
      groups:[
        group('gearInstrument','악기와 사연','음유시인이 고른 악기는 무게가 0이에요. 첫 장면에서 들려줄 사연을 골라 보세요.',[
          instrument('mandolin','만돌린','아버지가 쓰던 것을 다시 손봤어요.'),
          instrument('lute','류트','귀족에게 선물받은 값비싼 악기예요.'),
          instrument('pipes','팬파이프','첫사랑에게 들려준 곡이 있어요.'),
          instrument('horn','나팔','주인 몰래 가져온 물건이에요.'),
          instrument('violin','바이올린','아직 첫 연주를 기다리고 있어요.'),
          instrument('book','노래 책','이제는 잊힌 말로 쓴 노래들이 담겼어요.')
        ]),
        group('gearCostume','복장','관객이 무대에서 볼 첫인상을 떠올려 보세요.',[
          option('leather','가죽 갑옷',leather()),option('outfit','눈에 띄는 옷',item('눈에 띄는 옷',0))
        ]),
        group('gearMain','주 장비','단품과 세 물품이 든 세트의 무게 차이를 확인해요.',[
          option('rapier','결투용 레이피어',item('결투용 레이피어',2,{detail:'한걸음, 정밀'})),
          option('bow','낡은 활, 화살과 소검',oldBow(),arrows(),shortSword())
        ]),
        group('gearExtra','추가 물품','여행에 쓸 소지품이나 여윳돈을 고르세요.',[
          option('supplies','모험 장비',supplies()),option('bandage','붕대',bandage()),
          option('leaf','하플링 담뱃잎',leaf()),option('money','돈 세 닢',money(3))
        ])
      ]
    },
    전사:{
      items:[item('고유병기',2,{signature:true,detail:'시작 액션에서 고른 특징에 따라 무게가 바뀌어요.'}),ration()],
      groups:[
        group('gearProtection','보호구','모험 준비물이 함께 든 묶음과 장갑이 더 높은 복장 중에서 골라요.',[
          option('mail','사슬 갑옷과 모험 장비',mail(),supplies()),
          option('scale','미늘 갑옷',scale())
        ]),
        group('gearExtra','추가 물품','서로 다른 두 묶음을 고르세요. 한 묶음의 물품은 모두 받아요.',[
          option('potions','치료약 두 병',potion(2)),option('shield','방패',shield()),
          option('travel','해독제, 식량, 약초와 연고',antidote(),ration(),herbs()),option('money','돈 22닢',money(22))
        ],2)
      ]
    }
  }
}

export const dwGear=makeDwGear()

// dw-spells.js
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

// choices.js
// A pack supplies groups in dependency order. Only the editor may prune
// invalidated selections or suggest examples. Submitted picks are never fixed up.
export const pickCount=g=>g.min===g.max?g.max+'개':g.min+'~'+g.max+'개'
export const own=(obj,key)=>Object.hasOwn(obj,key)?obj[key]:undefined
export function activeGroup(g,s,section){
  const p=s.picks||{},when=g.when
  if(when&&(when.race?when.race!==s.race:!p[when.key]?.includes(when.id)))return []
  const dep=g.countBy,count=dep&&own(dep.counts,p[dep.key]?.[0])
  if(dep&&count==null)return []
  const options=g.excludeKey?g.options.filter(o=>!p[g.excludeKey]?.includes(o.id)):g.options||[]
  const values=p[g.key]||[]
  const labels=g.text?values:options.filter(o=>values.includes(o.id)).map(o=>o.label)
  const min=count??g.min,max=count??g.max
  const invalid=values.length>max||new Set(values).size!==values.length||values.length!==labels.length
  const issue=values.length<min||invalid
    ?g.label+' · '+(g.text?'직접 적어 주세요.':pickCount({min,max})+'를 골라 주세요. 지금 '+values.length+'개예요.'):''
  return [{...g,options,min,max,section,values,labels,issue,invalid}]
}

export function readPicks(raw){
  if(raw===undefined)return {}
  const invalid=()=>{throw Error('직업 선택값의 형식과 길이를 확인해 주세요.')}
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>40)invalid()
  const result={}
  for(const [key,values] of Object.entries(raw)){
    if(!/^[a-z][a-zA-Z0-9]{0,48}$/.test(key)||!Array.isArray(values)||values.length>16||
      values.some(v=>typeof v!=='string'||!v.trim()||v.length>600))invalid()
    if(values.length)result[key]=values.map(v=>v.trim())
  }
  return result
}


export function resolvePicks(s,order,groupsFor,fill=false){
  const picks={}
  for(const {key} of order){
    const g=groupsFor({...s,picks}).find(x=>x.key===key)
    if(!g)continue
    const values=[...new Set(s.picks?.[key]||[])].filter(v=>g.text||g.options.some(o=>o.id===v)).slice(0,g.max)
    if(fill&&!g.text&&!g.manual)for(const o of g.options){
      if(values.length>=g.min)break
      if(!values.includes(o.id))values.push(o.id)
    }
    if(values.length)picks[key]=values
  }
  return picks
}

export function checkDraftPicks(groups,picks){
  for(const key of Object.keys(picks)){
    const g=groups.find(g=>g.key===key)
    if(!g||g.invalid)throw Error(g?.issue||'현재 시트와 맞지 않는 선택이 있어요. 직업과 선택지를 확인해 주세요.')
  }
}

// starting.js
// Persist one catalogue per table. A sheet only owns its selections. Recompute
// every grant, dependency and total from that table's edition on both sides.
export const startingPacks={
  'dw.start@1':{data:{moves:dwMoves,gear:dwGear,spells:dwSpells},create:startingKit}
}

export function itemLine(item){
  const {name,weight,quantity,uses,coins,armor,bonusArmor,detail}=item
  return [name,quantity&&quantity+'개',uses&&uses+'회',coins&&coins+'닢',armor&&'장갑 '+armor,
    bonusArmor&&'장갑 +'+bonusArmor,detail,'무게 '+weight].filter(Boolean).join(' · ')
}
export function startingKit(data){
  const {moves,gear,spells}=data
  function groupsFor(s,spell=spellState(own(spells,s.job),s)){
    const job=own(moves,s.job),itemsForJob=own(gear,s.job)
    return [
      ...(job?.groups||[]).flatMap(g=>activeGroup(g,s,'직업')),
      ...spell.groups.flatMap(g=>activeGroup(g,s,'주문')),
      ...(itemsForJob?.groups||[]).flatMap(g=>activeGroup(g,s,'장비'))
    ]
  }
  function view(s){
    const job=own(moves,s.job),itemsForJob=own(gear,s.job)
    const spell=spellState(own(spells,s.job),s),groups=groupsFor(s,spell)
    const selected=groups.flatMap(g=>g.options.filter(o=>g.values.includes(o.id)))
    const traits=s.picks?.signatureTraits||[]
    const items=[...(itemsForJob?.items||[]),...selected.flatMap(o=>o.items||[])].map(i=>{
      if(i.signature)return {...i,weight:i.weight+Number(traits.includes('heavy'))-Number(traits.includes('masterwork'))}
      if(i.choiceKey)return {...i,name:groups.find(g=>g.key===i.choiceKey)?.labels[0]||i.name}
      return i
    })
    const sum=key=>items.reduce((n,i)=>n+(i[key]||0),0)
    const coins=sum('coins'),weight=sum('weight')+Math.floor(coins/100)
    const armor=Math.max(0,...items.map(i=>i.armor||0))+sum('bonusArmor')
    const stale=Object.keys(s.picks||{}).some(key=>!groups.some(g=>key===g.key))
    const issue=stale?'지금 직업과 종족에 맞지 않는 선택이 남아 있어요.':spell.issue||groups.find(g=>g.issue)?.issue||''
    return {guide:job?.guide,moves:job?.moves||[],race:job&&own(job.races,s.race),alignment:job&&own(job.alignments,s.alignment),
      groups,automatic:spell.automatic,spellSummary:spell.summary,items,weight,armor,coins,issue}
  }

  // Dependencies only point backwards. Re-resolve after each change, so e.g.
  // switching a borrowed spell cannot leave it in the book or prepared list.
  function reconcile(s,fill=false){
    const job=own(moves,s.job)
    if(!job)return {}
    const order=[...job.groups,...(own(spells,s.job)?.groups||[]),...gear[s.job].groups]
    return resolvePicks(s,order,groupsFor,fill)
  }
  // A group the GM decides (a paladin's vows) can't be settled without the
  // GM. Drop it with the choice that opened it, then re-resolve dependents.
  function withoutGm(s){
    const picks={...s.picks}
    let dropped=false
    for(const g of groupsFor(s))if(g.manual){
      dropped=true
      delete picks[g.key]
      if(g.when?.key)delete picks[g.when.key]
    }
    if(!dropped)return s
    const next={...s,picks:reconcile({...s,picks})}
    if(!Object.keys(next.picks).length)delete next.picks
    return next
  }
  function readSelection(sheet,raw){
    const picks=readPicks(raw)
    if(Object.keys(picks).length)checkDraftPicks(groupsFor({...sheet,picks}),picks)
    return picks
  }
  function lines(s,detail=false){
    const v=view(s)
    const describe=o=>o.name||o.label
    const list=options=>options.map(o=>describe(o)+(detail&&o.detail?' · '+o.detail:'')).join(detail?'\n':', ')
    return [
      ['시작 액션',list(v.moves)],['종족 특전',v.race],['가치관 행동',v.alignment],
      ...v.groups.map(g=>[g.label,g.text?g.values.join(', '):list(g.options.filter(o=>g.values.includes(o.id)))]),
      ['자동 준비',list(v.automatic)],['주문 현황',v.spellSummary],
      ['시작 소지품',v.items.map(i=>detail?itemLine(i):i.name).join(detail?'\n':', ')]
    ].filter(([,v])=>v)
  }
  function optionsFor(job){
    const spell=own(spells,job)
    return [...moves[job].groups,...(spell?.groups||[]),...gear[job].groups].map(g=>{
      const {key,label,min,max,when,countBy,excludeKey}=g
      const options=g.text?'직접 입력':Object.fromEntries(g.options.map(o=>[o.id,o.label+(o.level==null?'':' Lv'+o.level)]))
      return {key,label,min,max,when,countBy,excludeKey,options}
    })
  }
  // Friend creation needs every open job, but not the reader-facing guide
  // text or jobs already taken by another PC.
  function guidance(exclude=[]){
    return {format:'picks는 그룹 key별로 options의 ID 배열이다. 단일 선택과 직접 입력도 배열이다. min~max개, 중복 없이 고른다. 선택하지 않은 키는 생략한다. when은 종족 또는 선행 선택 조건, excludeKey와 중복 불가. countBy는 선행 선택에 따른 정확한 개수다.',
      quest:'성기사는 GM과 합의하지 않은 신성한 임무와 맹세를 만들지 않는다. 이 경우 quest를 생략한다.',
      spells:'인간 사제와 인간 마법사는 spellBorrowed 하나. 0레벨은 자동, 1레벨은 후보에만 추가. 다른 직업의 나머지 주문은 제외. 엘프는 detect 자동이라 선택 불가. 마법사 spellBook은 1레벨 3개, spellPrepared는 그중 1~2개. 사제는 예배로 1레벨 1~2개.',
      jobs:Object.fromEntries(Object.keys(moves).filter(k=>!exclude.includes(k)).map(k=>{
        const borrowed=own(spells,k)?.groups.find(g=>g.key==='spellBorrowed')
        return [k,{groups:optionsFor(k).map(g=>{
          if(!borrowed||!['spellBook','spellPrepared'].includes(g.key))return g
          return {...g,options:Object.fromEntries(Object.entries(g.options).filter(([id])=>!borrowed.options.some(o=>o.id===id)))}
        })}]
      }))}
  }
  function extraStats(s,base){
    const {armor,weight,coins}=view(s)
    const limit=base.load
    return [{label:'장갑',value:armor,formula:'기본 + 추가 장갑'},
      {label:'짐 무게',value:weight+' / '+limit,formula:weight>limit?'하중 초과 · GM과 상의':'현재 무게 / 하중'},
      {label:'소지금',value:coins+'닢',formula:'시작 장비 기준'}]
  }
  const review='starting에 직업별 자동 지급과 선택 결과가 있다. 수치와 개수는 이미 확인했다. 선택 사항, 공개하지 않은 가치관, 공개 소개와 무관한 빈칸은 보완 사유가 아니다. 선언한 설정과의 모순, 합의가 필요한 임무와 맹세, 하중 초과를 함께 살핀다.'
  return {data,view,readSelection,withoutGm,prune:s=>reconcile(s),recommend:s=>reconcile(s,true),lines,guidance,extraStats,review}
}

// rules.js
const ruleAssert=(ok,message)=>{if(!ok)throw Error(message)}
const detached=value=>JSON.parse(JSON.stringify(value))

// A table stores only ids: {ruleId, formId, options}. Rules, forms and
// starting data are read from this release, so data fixes reach every table.
// Saves before 0.7.0 kept a full copy; only their ids are read back.
export function normalizeBuild(stored){
  if(!stored)return {ruleId:'simple@1',formId:'simple.pc@1',options:[]}
  const build=typeof stored.ruleId==='string'?{ruleId:stored.ruleId,formId:stored.formId,options:[...(stored.options||[])]}:
    {ruleId:stored.rule?.id,formId:stored.form?.id,options:(stored.patches||[]).map(o=>o.id)}
  if(build.ruleId==='dw.kr@1'&&retiredForms[build.formId])build.formId='dw.playbook@2'
  return build
}

// What a retired form held that the current one has no field for.
export function retiredNotes(stored,sheet){
  const formId=typeof stored?.ruleId==='string'?stored.formId:stored?.form?.id
  if(!retiredForms[formId]||!sheet)return null
  const notes=Object.entries(retiredFields).filter(([k])=>typeof sheet[k]==='string'&&sheet[k].trim())
    .map(([k,label])=>[label,sheet[k].trim()])
  return notes.length?notes:null
}

export function buildSheet(ruleId='simple@1',options=[]){
  const book=ruleBooks.find(r=>r.id===ruleId)
  ruleAssert(book,'이 룰 판본을 찾을 수 없어요.')
  const form=sheetForms.find(f=>f.family===book.family)
  ruleAssert(Array.isArray(options)&&new Set(options).size===options.length&&
    options.every(id=>houseOptions.some(o=>o.id===id&&o.base===book.id)),'이 룰에서 지원하지 않는 변형이에요.')
  return {ruleId:book.id,formId:form.id,options:houseOptions.filter(o=>options.includes(o.id)).map(o=>o.id)}
}

// The host executes only local methods. New score systems can supply
// their own validation/progress without teaching the editor game names.
function numericScores(rule,labels){
  const {keys,distribution,pool,total,modifiers}=rule.scores
  const options=(distribution||pool).map(String)
  const names=keys.map(k=>labels[k]).join('·')
  const condition=distribution?distribution.join(' · ')+'을 한 번씩 배정하세요.':
    names+'은 각각 '+pool[0]+'~'+pool.at(-1)+', 합계 '+total+'점이에요.'
  const sum=s=>keys.reduce((n,k)=>n+Number(s[k]||0),0)
  function remaining(s){
    const left=options.slice()
    for(const k of keys){
      const i=left.indexOf(s[k])
      if(i>=0)left.splice(i,1)
    }
    return left
  }
  function issue(s){
    if(keys.some(k=>!s[k]))return condition
    return (distribution?remaining(s).length>0:sum(s)!==total)?condition:''
  }
  function progress(s){
    if(!distribution)return '각 '+pool[0]+'~'+pool.at(-1)+' · 합계 '+sum(s)+' / '+total
    const left=remaining(s)
    return left.length?'남은 값  '+left.join(' · ')+'   /   한 번씩 배정':'능력치 배정 완료'
  }
  const modifier=v=>v?modifiers?.find(([cap])=>Number(v)<=cap)?.[1]:undefined
  return {keys,options,condition,progress,issue,modifiers,modifier}
}
const sheetMethods={
  'scores@1':numericScores,
  'free@1':()=>({keys:[],condition:'',progress:()=>'',issue:()=>'',modifier:()=>undefined})
}

export function sheetKit(stored){
  const build=normalizeBuild(stored)
  const book=ruleBooks.find(r=>r.id===build.ruleId)
  const form=sheetForms.find(f=>f.id===build.formId)
  ruleAssert(book&&form,'이 룰이나 시트 양식은 더 이상 지원하지 않아요.')
  const rule=detached(book),patches=houseOptions.filter(o=>build.options.includes(o.id)&&o.base===rule.id)
  ruleAssert(patches.length===build.options.length,'이 판본에서 지원하지 않는 변형이에요.')
  for(const o of patches)o.apply(rule)
  const start=form.startId?startingPacks[form.startId].create(startingPacks[form.startId].data):null
  const fields=form.fields,labels=Object.fromEntries(fields.map(f=>[f.key,f.label]))
  const shared=fields.filter(f=>!f.audience)
    const editable=Object.fromEntries(shared.filter(f=>!f.readOnly).map(f=>[f.key,f.label]))
  const {choices,required,unique}=rule
  ruleAssert(Object.hasOwn(sheetMethods,rule.method) && rule.family===form.family,'이 판본을 지원하는 계산기와 양식이 필요해요.')
  const scores=sheetMethods[rule.method](rule,labels)
  const keys=['name',...scores.keys,...required,...unique,...(choices?[choices.key,...choices.depends]:[])]
  const publicKeys=new Set(shared.map(f=>f.key))
  ruleAssert(keys.every(k=>publicKeys.has(k))&&Object.keys(labels).length===fields.length,'양식에 필요한 공개 칸이 없거나 중복돼요.')
  const row=s=>choices?.rows.find(r=>r[choices.key]===s?.[choices.key])
  const values=(key,s)=>{
    if(scores.keys.includes(key))return scores.options
    if(choices?.key===key)return choices.rows.map(r=>r[key])
    if(choices?.depends.includes(key))return row(s)?.[key]||[]
    return null
  }
  function withPicks(sheet,raw){
    if(start){
      const picks=start.readSelection(sheet,raw?.picks)
      if(Object.keys(picks).length)sheet.picks=picks
    }
    return sheet
  }
  function read(raw){
    return withPicks(Object.fromEntries(fields.map(({key,label})=>{
      const source=raw?.[key]??''
      const v=typeof source==='number'&&Number.isInteger(source)&&scores.keys.includes(key)?String(source):source
      ruleAssert(typeof v==='string'&&v.length<=600,label+' 항목은 600자 이내로 작성해 주세요.')
      return [key,v.trim()]
    })),raw)
  }
  const visible=s=>s?withPicks(Object.fromEntries(shared.map(({key})=>[key,s[key]??''])),s):null
  const {modifier,condition}=scores
  const requirements=required.map(k=>labels[k]).join(', ')+' 필수'
  const changes=patches.map(x=>x.label)
  const summary=[condition,requirements,...unique.map(k=>labels[k]+' 중복 불가'),...changes].filter(Boolean).join(' / ')
  function issue(s,others=[]){
    const missing=required.filter(k=>!s[k])
    if(missing.length)return missing.map(k=>labels[k]).join(', ')+' 항목을 채워 주세요.'
    for(const {key,label} of fields){
      const options=values(key,s)
      if(options&&s[key]&&!options.includes(s[key]))return label+' 선택을 확인해 주세요.'
    }
    for(const key of unique)if(s[key]&&others.some(o=>o?.[key]===s[key]))
      return labels[key]+' 중복 · '+s[key]+'은 다른 PC가 이미 골랐어요.'
    return scores.issue(s)||start?.view(s).issue||''
  }
  function validate(s,others){
    const problem=issue(s,others)
    ruleAssert(!problem,problem)
  }
  // Calculations are projections, never accepted as authored values.
  function derived(s){
    const playbook=row(s)
    const stats=(rule.derived||[]).map(({label,base,add,bonus=0,modifier:mod})=>{
      const initial=playbook?.[base],delta=add?(mod?modifier(s[add]):Number(s[add])):0
      const ready=initial!=null&&(!add||(s[add]&&values(add,s).includes(s[add])&&delta!=null))
      const baseLabel=labels[choices.key]+' 기본값'
      const formula=add?[initial??baseLabel,labels[add]+(mod?' 수정치':''),...(bonus?[bonus]:[])].join(' + '):baseLabel
      return {label,formula,value:!ready?'–':add?initial+delta+bonus:initial}
    })
    if(start?.extraStats&&playbook){
      const base=Object.fromEntries(stats.map((stat,i)=>[rule.derived[i].base,stat.value]))
      stats.push(...start.extraStats(s,base))
    }
    return stats
  }
  function guidance(task,taken={}){
    const info={rule:rule.name,form:form.name,conditions:summary}
    const closed=choices?(taken[choices.key]||[]):[]
    if(choices)info.options=choices.rows.filter(r=>task!=='friend'||!closed.includes(r[choices.key]))
      .map(({hint,...row})=>row)
    if(rule.derived?.length){
      info.computed=rule.derived
      info.formula='base는 선택한 행의 기본값, add는 더할 원점, modifier가 true이면 원점 대신 수정치, bonus는 마지막에 더한다. modifiers의 각 쌍은 원점 상한과 수정치다.'
      info.modifiers=scores.modifiers
    }
    info.fields=Object.fromEntries((task==='review'?fields:shared).map(f=>[f.key,f.label]))
    if(task==='reflect'||task==='friend'){
      info.scores=scores.keys
      info.unique=unique
    }
    if(task==='friend'){
      info.output={...Object.fromEntries(shared.map(f=>[f.key,''])),reason:'선택 이유'}
      info.required=required
      if(start){
        info.output.picks={}
        info.start=start.guidance(closed)
      }
    }
    if(start&&task==='review')info.review=start.review
    return JSON.stringify(info)
  }
  return {build,rule,form,fields,labels,shared,editable,start,read,visible,row,values,modifier,scores,issue,validate,derived,
    changes,summary,condition,requirements,guidance}
}

// scenario.js
// Scenario manuscripts and session drafts. Never infer play from an appointment
// or a submitted character. Reading an old table does not write a session.
export const partKinds={intro:'공개 소개',flow:'흐름',person:'인물',place:'장소',clue:'단서',question:'열린 질문'}
export const sessionFields={opening:'첫 장면',firstQuestion:'첫 질문',materials:'챙겨 갈 재료'}
export const storyTarget=t=>/^(scenario|session)\./.test(t)
const storyCheck=(ok,message='시나리오의 대상과 회차를 다시 확인해 주세요.')=>{if(!ok)throw Error(message)}
const numbered=(prefix,n)=>prefix+String(n).padStart(2,'0')
// Who takes part is decided when play starts (stage 2), not while drafting.
const newSession=(c,id,number)=>({id,number,status:'draft',opening:'',firstQuestion:'',locks:[],links:[],rev:1})
// A draft links material by ID only and always reads its latest text. 0.9.0
// stored {id,rev}; the text a session used is frozen when play starts.
export const linkIds=s=>(s.links||[]).map(l=>typeof l==='string'?l:l.id)
const draftsOf=c=>c.sessions?.length?c.sessions:[newSession(c,'s01',1)]
export const sessionsOf=draftsOf
const partsOf=c=>c.scenario?.parts||[]
const privatePart=(c,focus)=>partsOf(c).find(p=>p.audience==='gm'&&p.scope===focus)
// For the GM's own inputs only (play start, recap). Never in a view.
export const privateText=(c,focus)=>privatePart(c,focus)?.text||''
export const focusLabel=(c,focus)=>focus==='adventure'?'모험 전체':
  (draftsOf(c).find(s=>s.id===focus)?.number??'?')+'회차'

// This is also the only representation used for public proposals and prompts.
// A new property on a stored session (later: events, snapshots) is private by default.
export function storyView(c){
  const parts=partsOf(c).filter(p=>p.audience==='public'&&Object.hasOwn(partKinds,p.kind))
    .map(({id,kind,rev,text,locked})=>({id,kind,rev,text,locked:!!locked,audience:'public'}))
  const sessions=draftsOf(c).map(s=>({
    id:s.id,number:s.number,status:s.status,rev:s.rev,opening:s.opening,firstQuestion:s.firstQuestion,
    // Only the opening and first question can be fixed; 0.9.0 also locked the
    // material list, which now stays editable.
    locks:s.locks.filter(k=>k!=='materials'&&Object.hasOwn(sessionFields,k)),
    links:linkIds(s).filter(id=>parts.some(p=>p.id===id)),
    gmReady:!!privatePart(c,s.id),
    ...(s.checks?{checks:s.checks}:{})
  }))
  return {scenario:{parts,gmReady:!!privatePart(c,'adventure'),...(c.scenario?.checks?{checks:c.scenario.checks}:{})},sessions}
}

function editableSession(c,focus){
  const s=draftsOf(c).find(s=>s.id===focus)
  storyCheck(s?.status==='draft','준비 중인 회차만 고칠 수 있어요.')
  return s
}

export function addSession(c){
  const sessions=draftsOf(c)
  const seq=Math.max(c.scenario?.sessionSeq||1,sessions.length)+1
  const id=numbered('s',seq)
  storyCheck(!sessions.some(s=>s.id===id))
  c.scenario={parts:[],...c.scenario,sessionSeq:seq}
  c.sessions=[...sessions,newSession(c,id,Math.max(...sessions.map(s=>s.number))+1)]
  return id
}

// Deleting keeps IDs stable and renumbers the remaining drafts for display.
// The first session stays, so there is always one to prepare.
export function deleteSession(c,focus){
  const sessions=draftsOf(c)
  const s=editableSession({sessions},focus)
  storyCheck(sessions.indexOf(s)>0,'첫 회차는 지울 수 없어요. 내용을 고쳐 주세요.')
  c.sessions=sessions.filter(x=>x!==s)
  c.sessions.forEach((x,i)=>{x.number=i+1})
  if(c.scenario)c.scenario.parts=partsOf(c).filter(p=>!(p.audience==='gm'&&p.scope===focus))
}
export function deletePart(c,id){
  const part=partsOf(c).find(p=>p.id===id&&p.audience==='public')
  storyCheck(part,'지울 재료를 찾지 못했어요.')
  storyCheck(!part.locked,'고정된 재료는 먼저 고정을 풀고 저장해 주세요.')
  c.scenario.parts=partsOf(c).filter(p=>p!==part)
  for(const s of c.sessions||[])if(s.status==='draft')s.links=linkIds(s).filter(x=>x!==id)
}

// The table owner has to explicitly open one note. Never write it to plan,
// a version, an activity description, or a conversation summary.
export function gmNote(c,focus){
  if(focus!=='adventure')editableSession(c,focus)
  const note=privatePart(c,focus)
  return {focus,text:note?.text||'',rev:note?.rev||0}
}
export function writeGmNote(c,focus,rev,text){
  const current=gmNote(c,focus)
  storyCheck(current.rev===rev,'GM 원고가 바뀌었어요. 내용을 다시 확인해 주세요.')
  storyCheck(typeof text==='string'&&text.trim()&&text.length<=3000,'GM 원고를 1~3000자로 작성해 주세요.')
  const note=privatePart(c,focus)
  if(note){note.text=text.trim();note.rev++}
  else{
    c.scenario??={parts:[]}
    c.scenario.parts.push({id:'gm-'+focus,scope:focus,kind:'note',audience:'gm',text:text.trim(),rev:1})
  }
}

// Only exact keys listed here may be edited. The model never supplies an ID
// for a new part. A temporary new.<kind> reference lasts for one proposal.
export function storyFields(c,focus){
  const {scenario,sessions}=storyView(c),{parts}=scenario
  const fields={}
  const s=focus==='adventure'?null:editableSession({sessions},focus)
  const counts={}
  for(const part of parts){
    const n=counts[part.kind]=(counts[part.kind]||0)+1
    fields['scenario.'+part.id]={label:partKinds[part.kind]+' '+n,kind:part.kind,id:part.id,
      value:part.text,locked:part.locked,rev:part.rev,check:checkFor(scenario.checks,'scenario.'+part.id)}
  }
  for(const [kind,name] of Object.entries(partKinds)){
    fields['scenario.new.'+kind]={label:'새 '+name,kind,value:'',locked:false}
  }
  if(s)for(const [key,name] of Object.entries(sessionFields)){
    fields['session.'+s.id+'.'+key]={label:s.number+'회차 · '+name,key,
      value:key==='materials'?[...s.links]:s[key],locked:s.locks.includes(key),check:checkFor(s.checks,'session.'+s.id+'.'+key)}
  }
  return fields
}

const checkFor=(list,target)=>list?.find(k=>k.target===target)?.why

export function storyScope(c,focus){
  const fields=storyFields(c,focus)
  const story={},editable={}
  for(const [target,f] of Object.entries(fields)){
    // recheck: a closed session found this may no longer fit what happened.
    if(f.id||f.key)story[target]={label:f.label,value:f.value,locked:f.locked,...(f.check?{recheck:f.check}:{})}
    if(!f.locked)editable[target]=f.label
  }
  return {title:focusLabel(c,focus),story,editable}
}

export function storyContext(c,focus,target,value){
  const fields=storyFields(c,focus)
  const f=fields[target]
  storyCheck(f&&!f.locked,'고정됐거나 편집할 수 없는 시나리오 항목이에요.')
  if(!f.key)return {rev:f.rev||0}
  // The first question follows from the opening scene; other session fields
  // only need their own value unchanged (checked by the proposal's base).
  const s=editableSession(c,focus)
  return f.key==='firstQuestion'?{opening:s.opening||c.plan?.opening||''}:{}
}

export function storyValue(target,value,manual=false){
  if(target.endsWith('.materials')){
    storyCheck(Array.isArray(value)&&value.length<=40&&new Set(value).size===value.length&&
      value.every(id=>typeof id==='string'&&/^(p\d+|new\.[a-z]+)$/.test(id)),'준비할 재료를 다시 골라 주세요.')
    return [...value]
  }
  storyCheck(typeof value==='string'&&value.length<=1200&&
    (value.trim()||(manual&&target.startsWith('session.'))),'공개 원고는 한 항목에 1~1200자로 작성해 주세요.')
  return value.trim()
}

export function storyDescription(fields,target,value){
  if(!target.endsWith('.materials'))return value||'빈칸'
  if(!Array.isArray(value))return '연결할 수 없음'
  return value.map(id=>{
    const f=fields['scenario.'+id]
    return f?.id?partKinds[f.kind]+' · '+f.value:f?.label||'없는 재료'
  }).join('\n')||'선택 없음'
}

// Pure public projection used by both preview and direct saves. The returned
// patch contains public fields only. Commit merges into the original records.
export function assembleStory(c,focus,changes,manual=false){
  const fields=storyFields(c,focus)
  const updates=new Map()
  for(const x of changes){
    const f=fields[x.target]
    storyCheck(Object.hasOwn(fields,x.target)&&!updates.has(x.target))
    const value=storyValue(x.target,x.value,manual)
    const locked=manual?x.locked:f.locked
    storyCheck(typeof locked==='boolean')
    storyCheck(!f.locked||(manual&&!locked&&JSON.stringify(value)===JSON.stringify(f.value)),
      '고정된 원고는 먼저 고정을 풀고 저장해 주세요.')
    updates.set(x.target,{...f,value,locked})
  }
  const links=[...updates.values()].find(x=>x.key==='materials')
  for(const id of links?.value||[]){
    const target='scenario.'+id
    storyCheck(fields[target]?.id||updates.has(target),'함께 추가할 새 재료도 체크해 주세요.')
  }
  return updates
}

export function saveStory(c,focus,updates){
  c.scenario??={parts:[]}
  const {parts}=c.scenario
  const added=new Map()
  for(const [target,x] of updates){
    if(x.key)continue
    if(x.id){
      const part=parts.find(p=>p.id===x.id&&p.audience==='public')
      storyCheck(part)
      if(part.text!==x.value)part.rev++
      part.text=x.value
      part.locked=x.locked
    }else{
      c.scenario.partSeq=(c.scenario.partSeq||0)+1
      const id=numbered('p',c.scenario.partSeq)
      storyCheck(!parts.some(p=>p.id===id))
      parts.push({id,rev:1,kind:x.kind,text:x.value,locked:x.locked,audience:'public'})
      added.set(target.slice('scenario.'.length),id)
    }
  }
  if(focus==='adventure')return added
  c.sessions=draftsOf(c)
  const s=editableSession(c,focus)
  for(const x of updates.values())if(x.key){
    if(x.key==='materials')s.links=x.value.map(ref=>{
      const id=added.get(ref)||ref
      storyCheck(parts.some(p=>p.id===id&&p.audience==='public'))
      return id
    })
    else s[x.key]=x.value
    s.locks=s.locks.filter(k=>k!==x.key)
    if(x.locked)s.locks.push(x.key)
  }
  if([...updates.values()].some(x=>x.key))s.rev++
  return added
}

export function editStory(c,p){
  storyCheck(Array.isArray(p.changes)&&p.changes.length&&p.changes.length<=40)
  const fields=storyFields(c,p.focus)
  for(const x of p.changes){
    const f=fields[x?.target]
    storyCheck(f&&JSON.stringify(x.base)===JSON.stringify(f.value)&&x.wasLocked===f.locked,
      '편집을 시작한 뒤 원고가 바뀌었어요. 저장된 원고를 다시 확인해 주세요.')
  }
  saveStory(c,p.focus,assembleStory(c,p.focus,p.changes,true))
}
// Whether a focus can still be prepared: the adventure or a draft session.
// Where the scenario opens: the first session still being prepared.
export const firstFocus=c=>draftsOf(c).find(s=>s.status==='draft')?.id||'adventure'
export const openFocus=(c,focus)=>focus==='adventure'||draftsOf(c).some(s=>s.id===focus&&s.status==='draft')

// pc-state.js
// What the engine keeps of a PC during play: the sheet values that dice and
// rules change (HP, armor, coin, consumables, debilities). The approved sheet
// stays as written; this record starts from it and carries over between
// sessions. Dungeon World only; other rules keep no state.

// Dungeon World debilities, each −1 to one ability's modifier.
export const debilityList=[
  {id:'weak',label:'약함',stat:'str'},{id:'shaky',label:'떨림',stat:'dex'},{id:'sick',label:'병듦',stat:'con'},
  {id:'stunned',label:'멍함',stat:'int'},{id:'confused',label:'혼란',stat:'wis'},{id:'scarred',label:'흉터',stat:'cha'}
]
export const harmDice=['d4','d6','d8','d10','d12']

const stateCheck=(ok,message)=>{if(!ok)throw Error(message)}

// Consumables are rows with uses (회), a count (개) or ammo (발수 N).
function trackable(items){
  const list=[]
  for(const [i,item] of items.entries()){
    const ammo=Number(/발수\s*(\d+)/.exec(item.detail||'')?.[1])
    const [max,unit]=item.uses?[item.uses,'회']:item.quantity?[item.quantity,'개']:ammo?[ammo,'발']:[0,'']
    if(max)list.push({id:'i'+(i+1),name:item.name,left:max,max,unit})
  }
  return list
}

// The starting record from an approved sheet. growth adds level-up bonuses.
export function pcStateFrom(kit,sheet,conBonus=0,strBonus=0){
  const row=kit.row(sheet)
  if(kit.rule.family!=='dw'||!row||!kit.start)return null
  const hpRule=(kit.rule.derived||[]).find(d=>d.base==='hp')
  const maxHp=row.hp+Number(sheet.con||0)+conBonus+(hpRule?.bonus||0)
  const v=kit.start.view(sheet)
  const str=kit.modifier(String(Number(sheet.str||0)+strBonus))??0
  return {maxHp,hp:maxHp,armor:v.armor||0,coin:v.coins||0,load:row.load+str,weight:v.weight||0,
    items:trackable(v.items||[]),debilities:[],down:false}
}

// A saved record from the last session wins over the sheet, item by item.
export function carryState(fresh,saved){
  if(!fresh||!saved)return fresh
  const items=fresh.items.map(x=>{
    const old=saved.items?.find(o=>o.id===x.id&&o.name===x.name)
    return old?{...x,left:Math.min(x.max,Math.max(0,old.left))}:x
  })
  return {...fresh,hp:Math.min(fresh.maxHp,Math.max(0,saved.hp??fresh.hp)),coin:Math.max(0,saved.coin??fresh.coin),items,
    debilities:(saved.debilities||[]).filter(id=>debilityList.some(d=>d.id===id)),down:!!saved.down}
}

export const debilityPenalty=(state,stat)=>state?.debilities?.some(id=>debilityList.find(d=>d.id===id)?.stat===stat)?1:0

// One line the models read: numbers they must not invent, kept by the engine.
export function stateLine(state){
  if(!state)return undefined
  const deb=state.debilities.map(id=>debilityList.find(d=>d.id===id)?.label).filter(Boolean)
  return {hp:state.hp+'/'+state.maxHp,armor:state.armor,coin:state.coin,load:state.weight+'/'+state.load,
    ...(deb.length?{debilities:deb}:{}),...(state.down?{down:'마지막 숨에 실패해 쓰러졌다'}:{}),
    items:state.items.map(x=>x.name+' '+x.left+'/'+x.max+x.unit)}
}

// Apply one change to a PC record and say what changed. Harm is rolled by
// the caller; everything here is plain arithmetic the table can read back.
export function changeState(state,change){
  const {kind}=change
  stateCheck(state,'이 PC에는 엔진이 관리하는 수치가 없어요.')
  if(kind==='harm'){
    const armor=change.ignoreArmor?0:Math.max(0,state.armor-(change.piercing||0))
    const taken=Math.max(0,change.roll+(change.bonus||0)-armor)
    const from=state.hp
    state.hp=Math.max(0,from-taken)
    return {from,to:state.hp,armor,taken,text:'피해 '+change.die+' → '+change.roll+(change.bonus?(change.bonus<0?' − '+(-change.bonus):' + '+change.bonus):'')+
      (armor?' − 장갑 '+armor:'')+' = '+taken+(taken?' · HP '+from+' → '+state.hp:' · 장갑이 막음 · HP '+from+' 그대로')}
  }
  if(kind==='hp'){
    stateCheck(Number.isInteger(change.amount)&&change.amount!==0,'HP 변화량을 확인해 주세요.')
    const from=state.hp
    state.hp=Math.min(state.maxHp,Math.max(0,from+change.amount))
    if(state.hp>0){state.down=false;delete state.falling}
    return {from,to:state.hp,text:(change.amount>0?'회복 +':'HP ')+change.amount+' · HP '+from+' → '+state.hp}
  }
  if(kind==='coin'){
    stateCheck(Number.isInteger(change.amount)&&change.amount!==0,'소지금 변화량을 확인해 주세요.')
    stateCheck(state.coin+change.amount>=0,'소지금이 모자라요. 지금 '+state.coin+'닢이에요.')
    const from=state.coin
    state.coin+=change.amount
    return {from,to:state.coin,text:'소지금 '+(change.amount>0?'+':'')+change.amount+' · '+from+' → '+state.coin+'닢'}
  }
  if(kind==='item'){
    // The GM reads '투척용 단검 3/3개' and may copy the count with the name.
    const name=String(change.item??'').replace(/\s*\d+\s*\/\s*\d+\s*\S*$/,'').trim()
    const x=state.items.find(i=>i.id===change.item||i.name===change.item)||state.items.find(i=>i.name===name)
    stateCheck(x,'item에 쓸 수 있는 소모품: '+(state.items.map(i=>i.name).join(', ')||'없음')+'.')
    stateCheck(Number.isInteger(change.amount)&&change.amount!==0,'사용 횟수를 확인해 주세요.')
    stateCheck(x.left+change.amount>=0,x.name+'이 '+x.left+x.unit+'밖에 남지 않았어요.')
    const from=x.left
    x.left=Math.min(x.max,from+change.amount)
    return {from,to:x.left,text:x.name+' '+(change.amount>0?'+':'')+change.amount+' · '+from+' → '+x.left+x.unit}
  }
  if(kind==='debility'){
    const d=debilityList.find(x=>x.id===change.debility||x.label===change.debility)
    stateCheck(d,'그런 약화가 없어요.')
    const has=state.debilities.includes(d.id),on=change.on!==false
    stateCheck(has!==on,on?d.label+'은 이미 있어요.':d.label+'은 없어요.')
    state.debilities=on?[...state.debilities,d.id]:state.debilities.filter(x=>x!==d.id)
    return {text:'약화 '+d.label+(on?' 생김':' 풀림')+' (−1)'}
  }
  stateCheck(false,'바꿀 수 없는 항목이에요.')
}

// dice.js
// Dice the engine rolls before it asks the GM, for the rolls that are not the
// user's: a friend PC's move and damage, and harm from the world. The GM reads
// them in order and settles everything in one reply; the engine checks it.
// The user's own dice are never here, so the GM cannot see them coming.
const diceSides=[4,6,8,10,12]
export const diceRows=8
// The most one reply can use: a check with its damage, and two hits.
export const diceNeed=3

const rollRow=random=>{
  const die=n=>1+Math.floor(random()*n)
  return {'2d6':[die(6),die(6)],...Object.fromEntries(diceSides.map(n=>['d'+n,die(n)]))}
}
// Fills the set up when it is missing or short. Rows already there never
// change. Says whether anything was rolled, so the caller saves it first.
export function fillDice(play,random){
  const set=play.dice??={rows:[],used:0,log:[]}
  if(set.rows.length-set.used>=diceNeed)return false
  while(set.rows.length-set.used<diceRows)set.rows.push(rollRow(random))
  return true
}
// What the GM reads: only the rows this reply could use.
export function diceView(play,friend){
  const {rows,used}=play.dice
  return rows.slice(used,used+(friend?diceNeed:2)).map(row=>{
    const {'2d6':[x,y],...harm}=row
    return friend?{'2d6':x+' + '+y+' = '+(x+y),...harm}:harm
  })
}
// Reads rows in order without spending them; the log is kept on apply.
// A check and its damage share a row (same), so the GM has one place to look.
export function diceReader(play){
  const {rows,used}=play.dice||{rows:[],used:0}
  const log=[]
  let next=used
  return {log,take(formula,label,same){
    const slot=same?next-1:next++,row=rows[slot]
    if(!row)throw Error('준비한 주사위를 모두 썼어요.')
    log.push({slot,formula,label})
    return row[formula]
  }}
}
export function spendDice(play,log){
  if(!log.length)return
  play.dice.used=log.at(-1).slot+1
  play.dice.log.push(...log)
}

// foes.js
// Foes the engine keeps while a session is played: name, HP and armor. The GM
// names a foe once; from then on only the engine changes its numbers, so a hit
// is worked out before the GM tells what came of it.


export const foeLimits={reply:4,kept:24,hp:60,armor:5}
const foeCheck=(ok,message)=>{if(!ok)throw Error(message)}
const foeKey=name=>String(name??'').replace(/\s+/g,'')
export const findFoe=(foes,name)=>foes.find(f=>f.name===name)||foes.find(f=>foeKey(f.name)===foeKey(name))
export const foeStands=f=>f.hp>0&&!f.out

// What a reply says of foes: a new one with its numbers, or one that left.
export function parseFoes(foes,list,taken=[]){
  foeCheck(Array.isArray(list)&&list.length<=foeLimits.reply,'foes는 '+foeLimits.reply+'개까지 써요.')
  const known=structuredClone(foes),steps=[]
  for(const x of list){
    foeCheck(x&&typeof x==='object'&&Object.keys(x).every(k=>['name','hp','armor','out','reason'].includes(k)),'foes 형식 오류')
    const name=String(x.name??'').trim()
    foeCheck(name&&name.length<=40&&!taken.some(t=>foeKey(t)===foeKey(name)),'foes의 name에는 PC가 아닌 적의 이름을 40자 안으로 써요.')
    const had=findFoe(known,name)
    if(x.out===true){
      foeCheck(had,'등록되지 않은 적이에요: '+name)
      if(!foeStands(had))continue
      const reason=String(x.reason??'').trim().slice(0,100)
      steps.push({name:had.name,out:true,...(reason?{reason}:{})})
    }else{
      foeCheck(!had||had.hp>0,had?.name+' · 이미 쓰러진 적이에요. 새 적이면 다른 이름을 써요.')
      // One already standing keeps the engine's numbers; one that left returns with them.
      if(had&&!had.out)continue
      if(!had){
        foeCheck(Number.isInteger(x.hp)&&x.hp>=1&&x.hp<=foeLimits.hp&&Number.isInteger(x.armor??0)&&(x.armor??0)>=0&&(x.armor??0)<=foeLimits.armor,
          name+'의 hp는 1~'+foeLimits.hp+', armor는 0~'+foeLimits.armor+'의 정수로 써요.')
        foeCheck(known.length<foeLimits.kept,'이 회차에 등록할 수 있는 적을 모두 썼어요.')
      }
      steps.push(had?{name:had.name,back:true}:{name,hp:x.hp,armor:x.armor??0})
    }
    stepFoe(known,steps.at(-1))
  }
  return {steps,known}
}
// One step on a list of foes. Says what the record shows.
export function stepFoe(foes,step,id){
  const had=findFoe(foes,step.name)
  if(step.out){had.out=true;return {foe:had,text:'장면에서 빠짐'+(step.reason?' · '+step.reason:'')}}
  if(step.back){delete had.out;return {foe:had,text:'다시 나타남 · HP '+had.hp+' / '+had.maxHp}}
  const foe={id,name:step.name,hp:step.hp,maxHp:step.hp,armor:step.armor}
  foes.push(foe)
  return {foe,text:'적으로 등장 · HP '+foe.hp+' · 장갑 '+foe.armor}
}
// The foe an attack aims at. It has to be named and still standing.
export function aimFoe(foes,name,key){
  const standing=foes.filter(foeStands).map(f=>f.name)
  const hint=standing.length?'지금 맞설 수 있는 적: '+standing.join(', ')+'. 다른 적이면 이 응답의 foes에 이름·hp·armor로 함께 등록해요.':
    '아직 등록된 적이 없어요. 이 응답의 foes에 맞서는 적을 이름·hp·armor로 함께 등록해요.'
  foeCheck(typeof name==='string'&&name.trim(),key+'.target에 공격받는 적의 이름을 써요. '+hint)
  const foe=findFoe(foes,name.trim())
  foeCheck(foe&&foeStands(foe),(foe?foe.name+' · 이미 쓰러졌거나 자리를 떠났어요. ':name.trim().slice(0,40)+' · 등록되지 않은 적이에요. ')+hint)
  return foe
}
// A PC's damage on a foe: the same sum as harm on a PC. less is what a shot
// gave up as its price.
export function hitFoe(foe,damage){
  const less=damage.less||0,grazed=less>=damage.roll
  const r=changeState(foe,{kind:'harm',die:damage.die,roll:damage.roll,bonus:-less})
  return {id:foe.id,name:foe.name,armor:r.armor,taken:r.taken,from:r.from,to:r.to,max:foe.maxHp,...(less?{less}:{}),...(grazed?{grazed}:{}),
    text:(less?'피해 감소 d6 → '+less+' · ':'')+(grazed?r.text.replace('장갑이 막음','스치기만 함'):r.text)+(r.to===0?' · 쓰러짐':'')}
}
export const hitView=h=>({name:h.name,armor:h.armor,taken:h.taken,hp:h.from+' → '+h.to+' / '+h.max,
  ...(h.to===0?{fallen:true}:{}),...(h.grazed?{grazed:true}:h.taken===0?{blocked:true}:{})})
// What models read of the foes. damage is a hit already prepared for this
// reply: what it would do to each one standing. A shot that pays with its
// damage has its own sum.
const ifView=(f,damage)=>(({taken,hp,fallen,blocked,grazed})=>({taken,hp,...(fallen?{fallen}:{}),...(blocked?{blocked}:{}),...(grazed?{grazed}:{})}))(hitView(hitFoe({...f},damage)))
export const foeView=(foes,damage,less)=>foes.map(f=>({name:f.name,hp:f.hp+'/'+f.maxHp,armor:f.armor,
  ...(f.hp===0?{fallen:true}:f.out?{out:true}:damage?{ifHit:ifView(f,damage),...(less?{ifWeakVolley:ifView(f,{...damage,less})}:{})}:{})}))

// play.js
// Playing one session: start, the GM's replies, rule moves, corrections,
// closing and growth between sessions.
// Everything that decides the outcome (who waits, dice, chosen questions)
// is saved before a model is asked to describe it, so a failed or repeated
// request never rolls or spends a choice twice.






const playCheck=(ok,message='진행 상태를 다시 확인해 주세요.')=>{if(!ok)throw Error(message)}
const playText=(v,limit,label)=>{
  playCheck(typeof v==='string'&&v.trim()&&v.length<=limit,label+'은 1~'+limit+'자로 써 주세요.')
  return v.trim()
}
// Model text is shown as plain lines: bold marks and heading marks go.
const plainText=v=>typeof v==='string'?v.replace(/\*\*([^*]+?)\*\*/g,'$1').replace(/__([^_]+?)__/g,'$1').replace(/^#{1,6}\s+/gm,''):v
export const playKeep={feed:400,context:60}

// Moves the table resolves itself, per rule family. A rule without entries
// is played by conversation only: the GM never asks it for a roll.
// Dungeon World SRD basic moves (CC BY 3.0), summarised. 10+ strong, 7-9
// weak, 6- miss: the GM makes a move and the PC marks XP. 위험 무릅쓰기 rolls
// the stat the GM names for how the danger is faced.
const dwStats=['str','dex','con','int','wis','cha']
export const playMoves={
  dw:[
    {id:'discern',label:'상황 파악',stat:'wis',when:'상황이나 사람을 꼼꼼히 살필 때',
      strong:'질문 3개',weak:'질문 1개',asks:{strong:3,weak:1},
      questions:['여기서 최근에 무슨 일이 있었나?','곧 무슨 일이 일어날 것인가?','무엇을 조심해야 하나?',
        '여기서 내게 쓸모 있거나 값진 것은 무엇인가?','여기서 실제로 주도권을 쥔 자는 누구인가?','여기서 겉보기와 다른 것은 무엇인가?'],
      after:'상황 파악의 답에 따라 행동하면 다음 판정 +1'},
    {id:'defy',label:'위험 무릅쓰기',stats:dwStats,when:'위험을 무릅쓰거나 재앙을 피하려 할 때. 근력은 힘으로, 민첩성은 재빠르게, 체력은 버텨서, 지능은 재치로, 지혜는 의지로, 매력은 말과 매력으로',
      strong:'해낸다',weak:'해내지만 GM이 더 나쁜 결과·어려운 선택·대가 중 하나를 제시한다'},
    {id:'hack',label:'대결',stat:'str',damage:true,counter:true,when:'근접한 적과 맞서 공격할 때',
      strong:'피해를 주고 반격을 피한다(또는 피해 +1d6을 더 주고 반격을 받는다)',weak:'피해를 주고 적의 반격을 받는다'},
    {id:'volley',label:'사격',stat:'dex',damage:true,when:'멀리서 노리고 쏘거나 던질 때',
      strong:'명중해 피해를 준다',weak:'명중하되 위험한 위치로 몰리기·탄약 소모·피해 감소 중 하나를 고른다',
      // The shooter's player picks the price before the GM tells the shot.
      open:'명중하되 위험한 위치로 몰리기·탄약 소모 중 하나를 고른다',
      price:{danger:{label:'위험한 위치로 몰리기',text:'쏘느라 위험한 위치로 몰린다'},ammo:{label:'탄약 소모',text:'탄약이나 던진 무기를 하나 더 잃는다'},less:{label:'피해 감소',text:'피해가 1d6 줄어든다'}}},
    {id:'defend',label:'수호',stat:'con',when:'사람이나 물건, 장소를 지킬 때',
      strong:'보호 3점을 얻어 공격 돌리기·대신 받기·반격 등에 쓴다',weak:'보호 1점'},
    {id:'spout',label:'지식 더듬기',stat:'int',when:'쌓아 둔 지식에서 무언가를 떠올릴 때',
      strong:'흥미롭고 바로 쓸모 있는 사실을 안다',weak:'흥미롭지만 어떻게 쓸지는 스스로 찾아야 한다'},
    {id:'parley',label:'협상',stat:'cha',when:'상대가 원하는 것을 지렛대로 무언가를 얻으려 할 때',
      strong:'약속만 해도 요구를 들어준다',weak:'약속에 대한 구체적인 보장을 먼저 요구한다'},
    // Opened by the engine when HP reaches 0; the GM never asks for it.
    {id:'lastBreath',label:'마지막 숨',engine:true,when:'HP가 0이 되었을 때 엔진이 연다',
      strong:'죽음의 문턱에서 돌아온다. HP 1로 버틴다',weak:'죽음이 거래를 내민다. 받아들이면 HP 1로 버티고, 거절하면 죽는다',
      miss:'죽음이 데려간다',results:{strong:'살아남음',weak:'죽음의 거래',miss:'쓰러짐'}}
  ]
}
// End-of-session questions that each give 1 XP (Dungeon World).
export const sessionEndQuestions={dw:['이번 회차에 세상이나 모험에 대해 새롭고 중요한 사실을 알게 됐나요?',
  '내 성향에 맞는 행동을 했나요?','인연 하나를 해소했나요?']}
const familyOf=build=>sheetKit(build).rule.family
const movesFor=c=>playMoves[familyOf(c.build)]||[]
const tierOf=total=>total>=10?'strong':total>=7?'weak':'miss'

export const liveSession=c=>sessionsOf(c).find(s=>s.status==='live')
function playSession(c,id,paused=false){
  const s=sessionsOf(c).find(s=>s.id===id)
  playCheck(s?.status==='live','진행 중인 회차가 아니에요.')
  playCheck(paused||!s.play.paused,'잠시 중단한 회차예요. 이어서 하기를 먼저 눌러 주세요.')
  return s
}
export const pausedCheck=s=>playCheck(!s.play.paused,'잠시 중단한 회차예요. 이어서 하기를 먼저 눌러 주세요.')

// Growth carried between sessions for the user's PC. It belongs to one PC
// (name and job); a new PC starts without it.
const pcKey=sheet=>[sheet?.name,sheet?.job].join('|')
export const levelNeed=level=>level+7
export function growthOf(c){
  const g=c.progress
  return g&&g.pc===pcKey(c.approved)?g:null
}
// PCs that ended their last session fallen: 마지막 숨 lost, or closed at 0 HP
// (a value set by hand never opens 마지막 숨). Each needs a
// choice before the next start: 'rescue' keeps the PC at 1 HP, 'new' waits
// for another sheet. The choice sits beside the record and can be changed.
const endedDown=kept=>!!kept?.state&&(kept.state.down||kept.state.hp===0)
const fallRecord=(c,seat)=>{
  const [kept,sheet]=seat==='me'?[c.progress,c.approved]:[c.friendState,c.friend]
  return sheet&&endedDown(kept)&&kept.pc===pcKey(sheet)?kept:null
}
export const fallenPcs=c=>['me','friend'].flatMap(seat=>{
  const kept=fallRecord(c,seat)
  return kept?[{seat,name:(seat==='me'?c.approved:c.friend).name,after:kept.after||null}]:[]
})
export function chooseAfterFall(c,p){
  playCheck(!liveSession(c),'진행 중인 회차를 마친 뒤 고를 수 있어요.')
  playCheck(['rescue','new'].includes(p.after),'구조와 새 PC 중에서 골라 주세요.')
  const kept=['me','friend'].includes(p.seat)&&fallRecord(c,p.seat)
  playCheck(kept,'쓰러진 PC가 아니에요.')
  kept.after=p.after
}
// A new sheet took the seat: the fallen PC's level, HP and goods end here,
// even when the new PC has the same name and job. Whose place it takes waits
// in c.joined for the next session, where the GM introduces the new PC.
export function seatRenewed(c,seat){
  const key=seat==='me'?'progress':'friendState',kept=c[key],name=fellBefore(c,seat)
  if(!kept)return
  if(name&&(kept.after==='new'||kept.pc!==pcKey(seat==='me'?c.approved:c.friend)))c.joined={...c.joined,[seat]:name}
  else if(c.joined)delete c.joined[seat]
  if(kept.after==='new')delete c[key]
}
// The PC that last held this seat, if it ended fallen.
export function fellBefore(c,seat){
  const kept=seat==='me'?c.progress:c.friendState
  return endedDown(kept)?kept.pc.slice(0,kept.pc.lastIndexOf('|')):undefined
}
const statBonus=(g,key)=>(g?.advances||[]).filter(a=>a.stat===key).length

// What the session used when it started. Later sheet, friend or manuscript
// edits do not change it. The GM notes are copied for the GM only.
export function startSession(c,focus,withFriend=true){
  playCheck(!liveSession(c),'이미 진행 중인 회차가 있어요. 먼저 이어서 하거나 마쳐 주세요.')
  c.sessions=sessionsOf(c)
  const s=c.sessions.find(s=>s.id===focus)
  playCheck(s?.status==='draft','준비 중인 회차만 시작할 수 있어요.')
  playCheck(c.approved,'GM 승인을 받은 내 PC가 있어야 시작할 수 있어요.')
  const kit=sheetKit(c.build)
  const pcs=[{seat:'me',player:c.me.name,sheet:kit.visible(c.approved)}]
  if(c.player&&c.friend&&withFriend!==false)pcs.push({seat:'friend',player:c.player.name,sheet:kit.visible(c.friend)})
  const fell=fallenPcs(c).filter(x=>pcs.some(p=>p.seat===x.seat))
  for(const x of fell){
    playCheck(x.after,x.name+' · 지난 회차에 쓰러졌어요. 구조할지 새 PC로 바꿀지 먼저 골라 주세요.')
    playCheck(x.after==='rescue',x.name+' · 대신 나올 새 PC의 시트가 아직 없어요. 새 시트를 '+(x.seat==='me'?'승인받거나':'받거나')+' 구조로 바꿔 주세요.')
  }
  const growth=growthOf(c)
  for(const pc of pcs){
    const g=pc.seat==='me'?growth:null
    pc.mods=Object.fromEntries(kit.scores.keys.map(k=>{
      const score=Number(pc.sheet[k])+statBonus(g,k)
      return [k,pc.sheet[k]?kit.modifier(String(score))??null:null]
    }))
    if(g)pc.growth={level:g.level,advances:g.advances.map(({level,stat,move})=>({level,stat,move}))}
    // The job's base damage die, rolled by the table on a hit.
    const row=kit.rule.choices?.rows?.find(r=>r.job===pc.sheet.job)
    if(/^d\d+$/.test(row?.damage||''))pc.damage=row.damage
  }
  const parts=c.scenario?.parts||[]
  s.status='live'
  s.started={at:Date.now(),version:c.version,build:structuredClone(c.build),rule:kit.rule.name,
    pcs,opening:s.opening||c.plan?.opening||'',firstQuestion:s.firstQuestion,
    materials:linkIds(s).map(id=>parts.find(p=>p.id===id&&p.audience==='public')).filter(Boolean)
      .map(({id,kind,text})=>({id,kind,text})),
    gm:{adventure:privateText(c,'adventure'),session:privateText(c,s.id)}}
  s.play={seq:0,feed:[],facts:[],actions:[],effects:[],corrections:[],xp:{},wait:'gm',pending:{kind:'opening'},action:null}
  // HP, armor, coin and consumables start from the sheet, then from where
  // the last session left each PC.
  const saved={me:c.progress?.pc===pcKey(c.approved)?c.progress.state:null,
    friend:c.friendState?.pc===pcKey(c.friend)?c.friendState.state:null}
  s.play.state=Object.fromEntries(pcs.map(pc=>{
    const g=pc.seat==='me'?growth:null
    return [pc.seat,carryState(pcStateFrom(kit,pc.sheet,statBonus(g,'con'),statBonus(g,'str')),saved[pc.seat])]
  }).filter(([,v])=>v))
  // The rescue itself is the GM's to tell, in the opening it was going to write.
  for(const {seat} of fell){
    const st=s.play.state[seat]
    st.hp=Math.max(1,st.hp)
    st.down=false
    engineLine(s,seat,{kind:'rescue',text:'지난 회차에 쓰러졌다가 구조됨 · HP '+st.hp+'로 시작'})
    delete fallRecord(c,seat).after
  }
  if(fell.length)s.play.pending.rescued=fell.map(x=>pcLabel(pcs.find(p=>p.seat===x.seat)))
  // The replaced PC stays named for the whole session, so nobody forgets it.
  const joined=pcs.filter(p=>c.joined?.[p.seat])
  if(joined.length)s.started.joined=joined.map(p=>({pc:pcLabel(p),instead:c.joined[p.seat]}))
  for(const {seat} of joined){
    engineLine(s,seat,{kind:'join',text:'쓰러진 '+c.joined[seat]+' 대신 새로 합류함'})
    delete c.joined[seat]
  }
  return s
}
// Sessions started before the engine kept state get one from the sheets.
function stateOf(s,keep=true){
  if(s.play.state)return s.play.state
  const kit=sheetKit(s.started.build)
  const state=Object.fromEntries(s.started.pcs.map(pc=>[pc.seat,pcStateFrom(kit,pc.sheet)]).filter(([,v])=>v))
  if(keep)s.play.state=state
  return state
}

const nextId=(play,prefix)=>prefix+String(++play.seq).padStart(3,'0')
function addFeed(play,entry){
  const item={id:nextId(play,'m'),at:Date.now(),...entry}
  play.feed.push(item)
  if(play.feed.length>playKeep.feed)play.feed.splice(0,play.feed.length-playKeep.feed)
  return item
}
const rollSum=a=>a.dice.join(' + ')+(a.mod<0?' − '+(-a.mod):' + '+a.mod)+(a.bonus?' + '+a.bonus:'')+' = '+a.total
// What the table shows of one engine roll, step by step.
const rollView=a=>({label:a.label,statLabel:a.statLabel,dice:[...a.dice],mod:a.mod,bonus:a.bonus||0,total:a.total,tier:a.tier,
  result:tierText(a),...(a.damage?{damage:{...a.damage}}:{})})
const actionOpen=a=>a&&['roll','pick','choose','deal','answer','result','miss'].includes(a.stage)
const forwardFor=(play,seat)=>(play.effects||[]).find(e=>e.seat===seat&&!e.used)

// The user's line. Table talk is out of character: it never spends a roll
// or a question, and the GM answers it without moving the scene.
export function playSay(c,p){
  const s=playSession(c,p.session),{play}=s
  playCheck(play.wait==='me','GM의 응답을 기다리는 중이에요.')
  const table=p.table===true
  playCheck(table||!stateOf(s).me?.down,'내 PC가 쓰러져 있어 말하거나 행동할 수 없어요. 테이블 이야기는 할 수 있어요.')
  playCheck(table||!['roll','pick','choose','deal'].includes(play.action?.stage),'판정을 먼저 마무리해 주세요. 테이블 이야기는 할 수 있어요.')
  addFeed(play,{role:'me',text:playText(p.text,1000,'발언'),...(table?{table:true}:{})})
  play.wait='gm'
  play.pending={kind:table?'table':'reply'}
  if(!table)delete play.dice
}
// Before the GM is asked, the dice it may read are rolled and saved, so a
// failed or repeated request meets the same ones.
export function readyDice(s,random=Math.random){
  if(!diceKind(s))return false
  const task=s.play.pending,less=task.price==='less'&&!task.less
  if(less)task.less=1+Math.floor(random()*6)
  return fillDice(s.play,random)||less
}
const diceKind=s=>['reply','result','miss'].includes(s.play.pending?.kind)&&!dealOpen(s,s.play.action)&&Object.keys(stateOf(s)).length>0
// A friend's line is settled in the reply to it, its roll included.
const friendReply=play=>play.pending?.kind==='reply'&&play.pending.from==='friend'

// The roll is saved with its tier. A +1 forward is spent only when used.
export function playRoll(c,p,random=Math.random){
  const s=playSession(c,p.session),{play}=s,a=play.action
  playCheck(play.wait==='me'&&a?.stage==='roll','굴릴 판정이 없어요.')
  play.effects??=[]
  const forward=p.forward===true?forwardFor(play,a.who):null
  playCheck(p.forward!==true||forward,'쓸 수 있는 +1 보너스가 없어요.')
  if(forward){forward.used=a.id;a.bonus=1}
  const die=()=>1+Math.floor(random()*6)
  a.dice=[die(),die()]
  settleRoll(s,a)
  // Damage on a hit is the table's roll too: the job's die, once.
  const move=movesFor({build:s.started.build}).find(m=>m.id===a.move)
  const die2=s.started.pcs.find(p=>p.seat===a.who)?.damage
  if(move.damage&&a.tier!=='miss'&&die2){
    const sides=Number(die2.slice(1))
    a.damage={die:die2,roll:1+Math.floor(random()*sides)}
  }
  rollLine(s,a)
  // The foe's HP moves before the GM is asked to tell it, and a price that
  // changes the damage is picked before that.
  if(move.price&&a.tier==='weak'){a.stage='pick';play.wait='me';play.pending=null;return}
  strikeFoe(s,a)
  if(a.move==='lastBreath')breathAfter(s,a)
  nextAfterRoll(s,a)
}
// The user picks what a 7~9 shot costs. The engine settles it, then the GM tells.
export function playPick(c,p,random=Math.random){
  const s=playSession(c,p.session),{play}=s,a=play.action
  playCheck(play.wait==='me'&&a?.stage==='pick','고를 대가가 없어요.')
  playCheck(typeof p.price==='string'&&Object.hasOwn(moveOf(s,a).price,p.price)&&(p.price!=='less'||a.damage),'치를 대가를 다시 골라 주세요.')
  if(p.price==='less')a.less=1+Math.floor(random()*6)
  payPrice(s,a,p.price)
  strikeFoe(s,a)
  nextAfterRoll(s,a)
}
const moveOf=(s,a)=>movesFor({build:s.started.build}).find(m=>m.id===a.move)
function payPrice(s,a,price){
  a.choice=price
  return addFeed(s.play,{role:a.who==='friend'?'friend':'me',action:a.id,text:'사격의 대가 · '+moveOf(s,a).price[price].label})
}
// The damage a roll really deals: a price paid in damage counts on a 7~9 only.
const dealt=a=>a.damage&&{...a.damage,...(a.tier==='weak'&&a.choice==='less'&&a.less?{less:a.less}:{})}
const foesOf=s=>s.play.foes??=[]
const foeLine=(s,foe,text)=>addFeed(s.play,{role:'table',change:{foe:foe.id,kind:'foe'},text:foe.name+' · '+text})
const foeStep=(s,step)=>{const {foe,text}=stepFoe(foesOf(s),step,nextId(s.play,'n'));return foeLine(s,foe,text)}
// A roll's damage on the foe it aimed at, once. Sessions from before 0.14 aim
// at nobody, and their damage stays a number the GM tells.
function strikeFoe(s,a){
  const foe=a.damage&&a.target&&foesOf(s).find(f=>f.id===a.target.id)
  if(!foe||a.hit)return ''
  const {text,...hit}=hitFoe(foe,dealt(a))
  a.hit=hit
  foeLine(s,foe,text)
  return text
}
// A corrected or voided hit gives the foe its HP back.
function unstrikeFoe(s,a){
  const foe=a.hit&&foesOf(s).find(f=>f.id===a.hit.id),h=a.hit
  delete a.hit
  if(!foe||h.from===h.to)return ''
  const from=foe.hp
  foe.hp=Math.min(foe.maxHp,foe.hp+h.from-h.to)
  return foe.name+' HP '+from+' → '+foe.hp
}
function rollLine(s,a){
  const {play}=s
  const sign=a.mod<0?String(a.mod):'+'+a.mod
  // A friend's roll carries its PC's name so the table sees whose it was.
  const pc=a.who==='friend'?s.started.pcs.find(p=>p.seat==='friend')?.sheet?.name:''
  return addFeed(play,{role:'table',action:a.id,roll:{...rollView(a),...(pc?{pc}:{})},text:(pc?pc+' · ':'')+a.label+' · '+a.statLabel+' '+sign+(a.bonus?' · 보너스 +1':'')+'　'+rollSum(a)+'　'+tierText(a)+
    (a.damage?' · 피해 '+a.damage.die+' → '+a.damage.roll:'')})
}
// A last breath ends at once on 10+ or a miss. On 7~9 Death offers a deal,
// and the PC stays at 0 HP until its player answers.
function breathAfter(s,a){
  if(a.tier==='weak')return
  breathEnd(s,a,a.tier!=='miss',a.tier==='miss'?'마지막 숨 실패 · 쓰러짐':'마지막 숨 · HP 1로 버팀')
}
function breathEnd(s,a,lives,text){
  const st=stateOf(s)[a.who]
  if(!st)return
  if(lives)st.hp=Math.max(st.hp,1)
  st.down=!lives
  delete st.falling
  engineLine(s,a.who,{kind:'breath',text})
}
// Sessions from before 0.12.3 already gave the 1 HP back, so they have none.
const dealOpen=(s,a)=>a?.move==='lastBreath'&&a.tier==='weak'&&!a.deal&&stateOf(s)[a.who]?.hp===0
function settleDeal(s,accept){
  const {play}=s,a=play.action
  a.deal=accept?'accept':'refuse'
  breathEnd(s,a,accept,accept?'거래를 받아들임 · HP 1로 버팀':'거래를 거절함 · 쓰러짐')
  a.stage='result'
  play.wait='gm'
  play.pending={kind:'result',tier:a.tier}
}
// The user answers for their own PC only; the friend answers in their turn.
export function playDeal(c,p){
  const s=playSession(c,p.session),{play}=s,a=play.action
  playCheck(play.wait==='me'&&a?.stage==='deal','답할 거래가 없어요.')
  playCheck(a.who==='me','친구 PC의 거래는 친구에게 물어봐 주세요.')
  playCheck(typeof p.accept==='boolean','거래를 받아들일지 골라 주세요.')
  settleDeal(s,p.accept)
}
// One engine line in the record, named by the PC it changed.
function engineLine(s,seat,change){
  const pc=s.started.pcs.find(p=>p.seat===seat)
  const name=pc?.sheet?.name||'PC'
  return addFeed(s.play,{role:'table',change:{seat,kind:change.kind},text:name+' · '+change.text})
}
// Opens 마지막 숨 for the next PC that harm brought to 0 HP, unless a move is
// open. seats covers harm saved before the engine marked who was falling.
function breathCheck(s,seats=[]){
  const {play}=s,st=stateOf(s)
  const seat=Object.keys(st).find(x=>st[x].hp===0&&!st[x].down&&(st[x].falling||seats.includes(x)))
  if(!seat||actionOpen(play.action))return false
  const found=movesFor({build:s.started.build}).find(m=>m.id==='lastBreath')
  if(!found)return false
  play.action={id:nextId(play,'a'),move:found.id,label:found.label,who:seat,stat:null,statLabel:'능력치 없음',mod:0,
    reason:'HP가 0이 됐어요.',results:found.results,stage:'roll'}
  play.wait='me'
  play.pending=null
  return true
}
const tierText=a=>a.results?.[a.tier]?a.results[a.tier]+(a.tier==='miss'?' · 경험치 1':''):a.tier==='miss'?'실패 · 경험치 1':a.asks?'질문 '+a.asks+'개':a.tier==='strong'?'완전한 성공':'부분 성공'
function settleRoll(s,a){
  a.total=a.dice[0]+a.dice[1]+a.mod+(a.bonus||0)
  a.tier=tierOf(a.total)
  const move=movesFor({build:s.started.build}).find(m=>m.id===a.move)
  a.asks=move.asks?.[a.tier]||0
  a.asked??=[]
}
function nextAfterRoll(s,a){
  const {play}=s
  if(a.tier==='miss')play.xp[a.who]=(play.xp[a.who]||0)+1
  if(a.asks){a.stage='choose';play.wait='me';play.pending=null}
  else{a.stage='result';play.wait='gm';play.pending={kind:'result',tier:a.tier}}
}

// A chosen question is spent before its answer is asked for. Stopping early
// gives up the rest.
export function playChoose(c,p){
  const s=playSession(c,p.session),{play}=s,a=play.action
  playCheck(play.wait==='me'&&a?.stage==='choose','고를 질문이 없어요.')
  playCheck(p.question===null||a.asked.length<a.asks,'이 판정의 질문을 모두 썼어요. 질문 그만하기로 마쳐 주세요.')
  const move=movesFor({build:s.started.build}).find(m=>m.id===a.move)
  if(p.question===null){
    a.unused=Math.max(0,a.asks-a.asked.length)
    addFeed(play,{role:'table',action:a.id,text:a.label+' · 남은 질문 '+a.unused+'개를 쓰지 않았어요.'})
    finishAction(play,move)
    return
  }
  playCheck(Number.isInteger(p.question)&&move.questions[p.question]&&!a.asked.includes(p.question),'질문을 다시 골라 주세요.')
  a.asked.push(p.question)
  addFeed(play,{role:a.who==='friend'?'friend':'me',action:a.id,text:'질문 · '+move.questions[p.question]})
  a.stage='answer'
  play.wait='gm'
  play.pending={kind:'answer',question:move.questions[p.question]}
}
function finishAction(play,move){
  const a=play.action
  if(move?.after&&a.asked?.length)(play.effects??=[]).push({id:nextId(play,'e'),seat:a.who,text:move.after,from:a.id})
  a.stage='done'
  a.doneAt=play.seq
  play.actions.push(a)
  play.action=null
  play.wait='me'
  play.pending=null
}

// Models read people by name, never by seat: a PC is “리안(하늘)”, its
// player's name in brackets. Seats stay inside the engine.
const pcLabel=pc=>(pc?.sheet?.name||pc?.player||'PC')+(pc?.player&&pc?.sheet?.name?'('+pc.player+')':'')
function speakers(c,s){
  const pc=seat=>s.started.pcs.find(p=>p.seat===seat)
  return {gm:(c.gm?.name||'GM')+'(GM)',me:pcLabel(pc('me')),friend:pcLabel(pc('friend')),table:'테이블'}
}
const namedPcs=s=>s.started.pcs.map(({seat,...pc})=>{
  const st=stateLine(stateOf(s)[seat])
  return {pc:pcLabel(pc),...pc,...(st?{state:st}:{})}
})
// A model names a PC by label or by sheet name.
function seatOf(c,s,to){
  const who=speakers(c,s)
  const pc=s.started.pcs.find(p=>who[p.seat]===to||p.sheet?.name===to)
  playCheck(pc,'대상 PC를 확인해 주세요: '+String(to).slice(0,40))
  return pc.seat
}
function recentLines(c,s){
  const who=speakers(c,s)
  return s.play.feed.slice(-playKeep.context).map(({role,text,table})=>({who:who[role]||role,text,...(table?{table}:{})}))
}

// Foes come in with the scene or a result, in rules the table rolls for.
const foesOpen=s=>['opening','reply','result','miss'].includes(s.play.pending?.kind)&&movesFor({build:s.started.build}).length>0
// The keys this reply may use, beside say.
function gmKeys(s){
  const {kind}=s.play.pending,dice=diceKind(s)
  return ['say',...(kind==='table'?[]:['facts']),
    ...(kind==='reply'&&movesFor({build:s.started.build}).length?[friendReply(s.play)?'check':'move']:[]),
    ...(foesOpen(s)?['foes']:[]),...(dice?['harm']:[]),...(dice||kind==='harm'?['changes']:[]),'note']
}
// What a PC adds to its dice: modifiers with debilities taken off, its damage
// die and an unspent +1.
function rollerOf(s,seat){
  const {play}=s,pc=s.started.pcs.find(p=>p.seat===seat),forward=forwardFor(play,seat)
  return {mods:Object.fromEntries(Object.entries(pc.mods).map(([k,v])=>[k,(v??0)-debilityPenalty(stateOf(s)[seat],k)])),
    ...(pc.damage?{damage:pc.damage}:{}),...(forward?{forward:forward.text}:{})}
}
const dealText={accept:'받아들임',refuse:'거절'}
// What the GM model reads. GM notes are its own; the friend never gets them.
export function gmInput(c,s){
  const {play,started}=s
  const defs=movesFor({build:started.build})
  const byFriend=friendReply(play)
  // What the friend already chose to pay if a shot comes to 7~9.
  const price=byFriend&&play.pending.price
  const moves=defs.filter(m=>!m.engine).map(({id,label,when,stat,stats,strong,weak,open,price:prices,damage,counter,questions})=>({id,label,when,strong,weak:prices&&byFriend?price?'명중하고, 플레이어가 미리 고른 대가를 치른다: '+prices[price].text:open:weak,...(stats?{stats}:{}),...(damage?{target:true}:{}),
    // The friend's roll is settled in this reply, so its parts come along.
    ...(byFriend?{...(stats?{}:{stat}),...(damage?{damage}:{}),...(counter?{counter}:{}),...(questions?{questions:Object.fromEntries(questions.entries())}:{})}:{})}))
  const a=play.action
  // What the friend's prepared damage would do to each foe, already worked out.
  const die=byFriend&&moves.length&&started.pcs.find(p=>p.seat==='friend')?.damage,first=play.dice?.rows[play.dice.used]
  const foes=foeView(play.foes||[],die&&first?{die,roll:first[die]}:null,play.pending.less)
  // A judgment that just ended stays in view so the GM does not reopen it.
  const last=!a&&play.actions.at(-1)
  const recentDone=last&&!last.void&&last.dice&&play.seq-(last.doneAt??0)<=8
  const def=x=>defs.find(m=>m.id===x.move)
  const who=speakers(c,s)
  // A reply or table question names the PC whose line it answers.
  const {from,harm,price:_,less,...task}=play.pending
  // After harm, the GM gets what the engine rolled and tells it from there.
  if(harm)task.harm=harm.map(({seat,die,roll,bonus,armor,taken,from:hpFrom,to,max,reason})=>({pc:who[seat],die,roll,
    ...(bonus?{bonus}:{}),armor,taken,hp:hpFrom+' → '+to+' / '+max,...(to===0?{fallen:true}:{}),...(taken===0?{blocked:true}:{}),reason}))
  return {session:focusLabel(c,s.id),rule:started.rule,pcs:namedPcs(s),...(started.joined?{joined:started.joined}:{}),opening:started.opening,firstQuestion:started.firstQuestion,
    materials:started.materials,gmNotes:started.gm,previous:previousSessions(c,s.id,true),...(foes.length?{foes}:{}),
    facts:play.facts.map(f=>f.text),recent:recentLines(c,s),
    task:{...task,...(['reply','table','harm'].includes(task.kind)?{from:who[from||'me']}:{}),allowed:gmKeys(s)},moves:play.pending.kind==='reply'?moves:[],
    ...(play.dice&&diceKind(s)?{dice:diceView(play,byFriend&&moves.length>0)}:{}),
    ...(byFriend&&moves.length?{roller:{...rollerOf(s,'friend'),...(price?{price:defs.find(m=>m.price).price[price].label,...(less?{less}:{})}:{})}}:{}),
    ...(a?{action:{move:a.label,stat:a.statLabel,who:who[a.who],reason:a.reason,
      ...(a.dice?{engine:'테이블 엔진이 굴린 값. 바꾸지 않는다.',roll:rollSum(a),total:a.total,tier:a.tier,result:tierText(a)}:{}),
      outcome:a.deal?(a.deal==='accept'?'거래를 받아들여 HP 1로 버틴다':'거래를 거절하고 쓰러진다'):a.choice?'명중하고, 플레이어가 고른 대가를 치른다: '+def(a).price[a.choice].text:a.tier&&a.tier!=='miss'?(a.tier==='weak'&&def(a)?.open)||def(a)?.[a.tier]:undefined,
      ...(a.choice?{choice:def(a).price[a.choice].label}:{}),
      ...(dealOpen(s,a)||a.deal?{deal:a.deal?dealText[a.deal]:a.stage==='deal'?'답을 기다리는 중':'조건 제시'}:{}),
      ...(a.target?{target:a.target.name}:{}),
      ...(a.damage?{damage:Math.max(0,a.damage.roll-(dealt(a).less||0))+' ('+a.damage.die+')'}:{}),...(a.hit?{hit:hitView(a.hit)}:{}),
      ...(a.tier==='weak'&&def(a)?.counter?{counter:true}:{}),
      ...(a.asks?{asked:a.asked.map(i=>def(a).questions[i]),questionsLeft:a.asks-a.asked.length}:{})}}:{}),
    ...(recentDone?{lastAction:{move:last.label,result:tierText(last),...(last.deal?{deal:dealText[last.deal]}:{}),...(last.choice?{choice:def(last).price[last.choice].label}:{}),status:'끝난 판정',
      ...(last.asks?{asked:last.asked.map(i=>def(last).questions[i]),questionsUnused:last.unused||0}:{})}}:{}),
    ...(play.corrections?.length?{corrections:play.corrections.slice(-5).map(({label,reason,text})=>({label,reason,text}))}:{})}
}

export function parseGm(c,s,data){
  const {kind}=s.play.pending
  const keys=Object.keys(data||{})
  playCheck(keys.every(k=>['say','facts','move','check','note','harm','changes','foes'].includes(k)),'GM 응답 형식 오류')
  const say=playText(plainText(data.say),1500,'GM 발언')
  const note=data.note==null||data.note===''?'':playText(plainText(data.note),300,'테이블 메모')
  const facts=data.facts??[]
  playCheck(Array.isArray(facts)&&facts.length<=5&&(kind!=='table'||!facts.length),'사실 목록 오류')
  for(const f of facts)playText(f,300,'사실')
  playCheck(!data.foes?.length||foesOpen(s),'지금은 적을 등록할 수 없어요.')
  const foes=parseFoes(s.play.foes||[],data.foes??[],s.started.pcs.flatMap(p=>[pcLabel(p),p.sheet?.name].filter(Boolean)))
  let move=null
  if(data.move!=null){
    // A move answers what a player just did, never the opening or table talk.
    playCheck(kind==='reply','지금은 판정을 요청할 수 없어요.')
    playCheck(!friendReply(s.play),'친구 PC의 판정은 move가 아니라 check로 이 응답에서 끝내요.')
    const found=movesFor({build:s.started.build}).find(m=>m.id===data.move?.id)
    playCheck(found&&!found.engine,'지원하지 않는 판정이에요.')
    playCheck(Object.keys(data.move).every(k=>['id','reason','stat','target'].includes(k)),'판정 형식 오류')
    const stat=found.stats?data.move.stat:found.stat
    playCheck(found.stats?found.stats.includes(stat):data.move.stat==null||data.move.stat===found.stat,statHint('move',found))
    move={found,stat,reason:playText(data.move.reason,300,'판정 이유'),...(found.damage?{target:aimFoe(foes.known,data.move.target,'move').name}:{})}
  }
  // Lasting facts only: a few per reply, none the table already holds.
  const known=new Set(s.play.facts.map(f=>f.text))
  const kept=[...new Set(facts.map(f=>f.trim()))].filter(f=>!known.has(f)).slice(0,factsPerReply)
  // The dice are spent in the order they are read: the check, then harm.
  const dice=diceReader(s.play)
  const check=data.check==null?null:parseCheck(s,data.check,dice,foes.known)
  const {harm,changes}=parseStateChanges(c,s,data,kind,dice)
  // 7-9 on 대결 always costs a counterattack, even when the foe drops: the
  // model tends to forgive it, so the rule is held here and not by wording.
  const fight=check||(kind==='result'?s.play.action:null)
  if(fight?.tier==='weak'&&stateOf(s)[fight.who]&&movesFor({build:s.started.build}).find(m=>m.id===fight.move)?.counter)
    playCheck(harm.some(h=>h.seat===fight.who),fight.label+' 부분 성공이라 적의 반격이 먼저 들어왔어요. harm에 '+speakers(c,s)[fight.who]+'의 피해를 써요.')
  // My PC's move stops the scene before anything else happens to it.
  playCheck(!harm.length||!move,'move로 판정을 요청한 응답에서는 피해를 함께 쓰지 않아요. 판정 결과가 나온 뒤에 이어 가요.')
  return {say,facts:kept,move,check,harm,changes,foes:foes.steps,spent:dice.log,...(note?{note}:{})}
}
const modText=n=>n<0?'−'+(-n):'+'+n
// A friend PC's finished roll. The GM read the dice and did the sum; anything
// that differs from the engine's own sends the reply back with the right one.
// What the retry needs to hear: which key, and what it may hold.
function statHint(key,found){
  return found.label+'의 '+key+'.stat에는 '+(found.stats||[found.stat]).join('·')+(found.stats?' 중 하나를 꼭 써요.':'를 써요.')
}
function parseCheck(s,x,dice,foes){
  const {play}=s
  playCheck(friendReply(play),'check는 친구 PC의 발언에 답할 때만 써요. 내 PC의 판정은 move로 요청해요.')
  playCheck(Object.keys(x).every(k=>['id','stat','reason','total','tier','forward','damage','asked','target','fallen'].includes(k)),'check 형식 오류')
  const found=movesFor({build:s.started.build}).find(m=>m.id===x.id)
  playCheck(found&&!found.engine,'지원하지 않는 판정이에요.')
  const stat=found.stats?x.stat:found.stat
  playCheck(found.stats?found.stats.includes(stat):x.stat==null||x.stat===found.stat,statHint('check',found))
  const foe=found.damage?aimFoe(foes,x.target,'check'):null
  const a=newAction(s,{found,stat,reason:playText(x.reason,300,'판정 이유')},'friend')
  if(foe)a.target={name:foe.name}
  playCheck(x.forward!==true||forwardFor(play,'friend'),'쓸 수 있는 +1 보너스가 없어요.')
  if(x.forward===true)a.bonus=1
  a.dice=[...dice.take('2d6',a.label)]
  settleRoll(s,a)
  playCheck(x.total===a.total&&x.tier===a.tier,'첫 칸의 2d6은 '+a.dice.join(', ')+'이고 수정치 '+modText(a.mod)+(a.bonus?', 보너스 +1':'')+'이라 total='+a.total+', tier='+a.tier+'예요.')
  if(found.price&&a.tier==='weak'&&play.pending.price){a.choice=play.pending.price;if(play.pending.less)a.less=play.pending.less}
  const die=s.started.pcs.find(p=>p.seat==='friend')?.damage
  if(found.damage&&a.tier!=='miss'&&die){
    a.damage={die,roll:dice.take(die,a.label+' 피해',true)}
    playCheck(x.damage===a.damage.roll,'맞혔으니 2d6을 읽은 첫 칸의 '+die+'를 읽어 damage='+a.damage.roll+'예요.')
    // The engine's own sum decides whether the foe stands.
    const h=hitFoe(foe,dealt(a))
    playCheck((x.fallen===true)===(h.to===0),foe.name+' · '+h.text+'. '+(h.to===0?'쓰러졌으니 check.fallen=true로 쓰고 쓰러지는 장면을 써요.':'아직 서 있으니 check.fallen을 빼고 버티는 장면을 써요.'))
  }
  // A damage value on a miss is a leftover; the engine's own result has none.
  const asked=Array.isArray(x.asked??[])?(x.asked??[]).map(i=>/^\d$/.test(i)?Number(i):i):null
  playCheck(Array.isArray(asked)&&asked.length<=a.asks&&new Set(asked).size===asked.length&&asked.every(i=>Number.isInteger(i)&&found.questions[i]),
    a.asks?'asked에는 questions의 번호를 '+a.asks+'개까지 써요.':'이 판정에는 asked를 쓰지 않아요.')
  a.asked=[...asked]
  return a
}
// Harm and other sheet changes. The GM picks the die for the danger and reads
// it from the next row; the engine works the hit out again and keeps its own
// numbers. All of it is tried on a copy first, in the order it will apply.
const harmLimit=2,changeLimit=4
function parseStateChanges(c,s,data,kind,dice){
  const harm=data.harm??[],changes=data.changes??[]
  playCheck(Array.isArray(harm)&&harm.length<=harmLimit&&Array.isArray(changes)&&changes.length<=changeLimit,'피해·변화 목록 오류')
  if(!harm.length&&!changes.length)return {harm:[],changes:[]}
  playCheck(['reply','result','miss','harm'].includes(kind),'지금은 피해나 수치 변화를 요청할 수 없어요.')
  playCheck(!dealOpen(s,s.play.action),'거래에 답하기 전에는 피해나 수치 변화를 요청할 수 없어요. 조건만 제시해 주세요.')
  playCheck(kind!=='harm'||!harm.length,'엔진이 굴린 피해를 이야기로 옮길 차례예요. 새 피해는 다음 장면에서 요청해요.')
  const states=structuredClone(stateOf(s))
  const int=(v,lo,hi)=>v==null?0:(playCheck(Number.isInteger(v)&&v>=lo&&v<=hi,'수치 범위를 확인해 주세요.'),v)
  const harmOut=harm.map(h=>{
    playCheck(h&&Object.keys(h).every(k=>['to','die','roll','bonus','piercing','ignoreArmor','taken','fallen','reason'].includes(k)),'피해 형식 오류')
    const seat=seatOf(c,s,h.to)
    playCheck(states[seat],'이 PC에는 엔진이 관리하는 HP가 없어요.')
    playCheck(harmDice.includes(h.die),'피해 주사위는 '+harmDice.join('·')+' 중 하나예요.')
    const reason=playText(plainText(h.reason),200,'피해 이유')
    const hit={kind:'harm',die:h.die,roll:dice.take(h.die,'피해 · '+reason),bonus:int(h.bonus,-3,6),piercing:int(h.piercing,0,5),ignoreArmor:h.ignoreArmor===true}
    const r=changeState(states[seat],hit)
    playCheck(h.roll===hit.roll&&h.taken===r.taken&&(!r.from||(h.fallen===true)===(r.to===0)),
      '차례인 칸으로 계산하면 '+r.text+', roll='+hit.roll+', taken='+r.taken+(r.from&&r.to===0?', fallen=true':', fallen 없음')+'이에요.')
    return {seat,...hit,reason}
  })
  const changeOut=changes.map(x=>{
    playCheck(x&&Object.keys(x).every(k=>['to','kind','amount','item','debility','on','reason'].includes(k)),'변화 형식 오류')
    const seat=seatOf(c,s,x.to)
    playCheck(['hp','coin','item','debility'].includes(x.kind),'바꿀 수 있는 건 hp·coin·item·debility예요.')
    // HP goes down only through harm, which the engine rolls.
    if(x.kind==='hp')playCheck(Number.isInteger(x.amount)&&x.amount>0&&x.amount<=30,'HP는 회복만 적어요. 피해는 harm으로 요청해요.')
    if(x.kind==='coin')int(x.amount,-1000,1000)
    if(x.kind==='item')int(x.amount,-10,10)
    const change={seat,kind:x.kind,...(x.amount!=null?{amount:x.amount}:{}),...(x.item!=null?{item:String(x.item)}:{}),
      ...(x.debility!=null?{debility:String(x.debility)}:{}),...(x.on===false?{on:false}:{}),reason:playText(plainText(x.reason),200,'변화 이유')}
    changeState(states[seat],change)
    return change
  })
  return {harm:harmOut,changes:changeOut}
}
export const factsPerReply=3

// A move as it stands before its dice. A debility takes 1 off its ability.
function newAction(s,{found,stat,reason},who){
  const pc=s.started.pcs.find(p=>p.seat===who),weak=debilityPenalty(stateOf(s)[who],stat)
  return {move:found.id,label:found.label,who,stat,
    statLabel:sheetKit(s.started.build).labels[stat]+(weak?' (약화 −1)':''),mod:(pc.mods[stat]??0)-weak,reason}
}
const aimed=(s,name)=>{const f=foesOf(s).find(f=>f.name===name);return {id:f.id,name:f.name}}
// Apply one GM reply. The state before it is kept so 다시 받기 can replace
// the words without touching dice or spent questions. Nothing is rolled here:
// parseGm already read every die from the set saved before the request.
export function applyGm(c,s,reply){
  const {play}=s
  const before={wait:play.wait,pending:play.pending,action:structuredClone(play.action),facts:play.facts.length,
    effects:structuredClone(play.effects??=[]),actions:play.actions.length,feed:play.feed.at(-1)?.id||null,
    state:structuredClone(stateOf(s)),xp:{...play.xp},dice:structuredClone(play.dice),foes:structuredClone(foesOf(s))}
  const kind=play.pending.kind
  const from=play.pending.from
  const who=from==='friend'?'friend':'me'
  // A friend's roll is on the table before the GM tells what came of it.
  const a=reply.check,rolled=[],steps=reply.foes||[]
  if(a){
    a.id=nextId(play,'a')
    for(const x of steps)rolled.push(foeStep(s,x))
    if(a.target)a.target=aimed(s,a.target.name)
    if(a.bonus)forwardFor(play,'friend').used=a.id
    rolled.push(rollLine(s,a))
    if(a.choice)payPrice(s,a,a.choice)
    strikeFoe(s,a)
    const def=movesFor({build:s.started.build}).find(m=>m.id===a.move)
    for(const i of a.asked)addFeed(play,{role:'friend',action:a.id,text:'질문 · '+def.questions[i]})
    if(a.asks)a.unused=a.asks-a.asked.length
    if(a.tier==='miss')play.xp.friend=(play.xp.friend||0)+1
  }
  spendDice(play,reply.spent||[])
  const line=addFeed(play,{role:'gm',text:reply.say,...(kind==='table'?{table:true}:{}),...(reply.note?{note:reply.note}:{})})
  play.undo={...before,line:line.id,first:(rolled[0]||line).id}
  for(const text of reply.facts)play.facts.push({id:nextId(play,'f'),text,from:line.id})
  play.wait='me'
  play.pending=null
  if(!a)for(const x of steps)foeStep(s,x)
  if(reply.move){
    play.action={id:nextId(play,'a'),...newAction(s,reply.move,who),...(reply.move.target?{target:aimed(s,reply.move.target)}:{}),stage:'roll'}
    line.action=play.action.id
  }else if(a){
    play.action=a
    finishAction(play,movesFor({build:s.started.build}).find(m=>m.id===a.move))
  }else if(kind==='answer'){
    const a=play.action
    a.stage='choose'
    if(a.asked.length>=a.asks)finishAction(play,movesFor({build:s.started.build}).find(m=>m.id===a.move))
  }else if(kind==='result'||kind==='miss'){
    // The GM has named Death's terms; now the PC's player decides.
    if(dealOpen(s,play.action)){play.action.stage='deal';play.action.terms=reply.say}
    else finishAction(play)
  }
  // The engine's own numbers for harm and the other changes follow the words,
  // each on its own line.
  const st=stateOf(s)
  for(const h of reply.harm){
    const r=changeState(st[h.seat],h)
    if(r.to===0&&!st[h.seat].down)st[h.seat].falling=true
    engineLine(s,h.seat,{kind:'harm',text:r.text+' · '+h.reason})
  }
  for(const x of reply.changes)engineLine(s,x.seat,{kind:x.kind,text:changeState(st[x.seat],x).text+' · '+x.reason})
  play.undo.last=play.feed.at(-1).id
  // 마지막 숨 opens once the fall is told, and for a second PC once the first
  // is settled. Sessions from 0.12 may still wait for harm to be told.
  if(!actionOpen(play.action))breathCheck(s,kind==='harm'?play.undo.pending.harm.map(h=>h.seat):[])
}
// The last GM reply can be asked again while only engine lines follow it.
function redoOpen(play){
  const u=play.undo
  if(!u||play.wait!=='me')return false
  if(u.last)return play.feed.at(-1)?.id===u.last
  const i=play.feed.findIndex(m=>m.id===u.line)
  return i>=0&&play.feed.slice(i+1).every(m=>m.change)
}

// 다시 받기 for the last GM reply only, before anyone answered it.
export function undoGm(s){
  const {play}=s,u=play.undo
  playCheck(redoOpen(play),'다시 받을 수 있는 건 아직 아무도 답하지 않은 마지막 GM 발언이에요.')
  play.feed.splice(play.feed.findIndex(m=>m.id===(u.first||u.line)))
  if(u.state)play.state=u.state
  if(u.xp)play.xp=u.xp
  if(u.foes)play.foes=u.foes
  play.facts.length=u.facts
  play.wait=u.wait;play.pending=u.pending;play.action=u.action
  // A forward granted by the undone answer goes with it.
  if(Array.isArray(u.effects))play.effects=u.effects
  else if(u.effects!==undefined)play.effects.length=u.effects
  // The same dice wait for the new reply.
  if(u.dice)play.dice=u.dice
  if(u.actions!==undefined)play.actions.length=u.actions
  delete play.undo
}

// The friend speaks for their own PC only, from what was said in the open.
// The friend reads every line by its writer's name, its own PC's included.
export function friendInput(c,s){
  const {play,started}=s
  const pcs=namedPcs(s),mine=pcLabel(started.pcs.find(p=>p.seat==='friend'))
  return {session:focusLabel(c,s.id),rule:started.rule,you:pcs.find(p=>p.pc===mine),
    party:pcs.filter(p=>p.pc!==mine),...(started.joined?{joined:started.joined}:{}),opening:started.opening,previous:previousSessions(c,s.id,false),
    ...(play.foes?.length?{foes:foeView(play.foes)}:{}),facts:play.facts.map(f=>f.text),recent:recentLines(c,s),
    ...(friendDeal(play)?{deal:{move:play.action.label,terms:play.action.terms,accept:'HP 1로 버틴다',refuse:'쓰러진다'}}:pricesFor(s)?{price:Object.fromEntries(Object.entries(pricesFor(s)).map(([k,v])=>[k,v.text]))}:{})}
}
const pricesFor=s=>movesFor({build:s.started.build}).find(m=>m.price)?.price
const friendDeal=play=>play.action?.stage==='deal'&&play.action.who==='friend'
// A friend's line, and its answer when Death is waiting for one.
export function parseFriend(s,data){
  const deal=friendDeal(s.play)
  // A price is worth nothing outside a shot, so a stray one is dropped.
  const {price,...rest}=data||{},prices=!deal&&pricesFor(s)
  playCheck((price===undefined||prices)&&Object.keys(rest).sort().join()===(deal?'deal,say':'say')&&typeof data.say==='string'&&data.say.trim()&&data.say.length<=1000,'친구 발언 형식 오류')
  playCheck(!deal||['accept','refuse'].includes(data.deal),'거래에 대한 답은 accept나 refuse예요.')
  return {...rest,...(prices&&typeof price==='string'&&Object.hasOwn(prices,price)?{price}:{})}
}
export function friendTurn(c,s,{say,deal,price}){
  const {play}=s
  friendCheck(s)
  addFeed(play,{role:'friend',text:playText(plainText(say),1000,'친구 발언')})
  if(friendDeal(play)){settleDeal(s,deal==='accept');return}
  play.wait='gm'
  // A judgment asked for in reply to this line is the friend's PC's own.
  play.pending={kind:'reply',from:'friend',...(price?{price}:{})}
  delete play.dice
}
export function friendCheck(s){
  playCheck(s.play.wait==='me'&&(!actionOpen(s.play.action)||friendDeal(s.play)),'판정 중에는 친구에게 차례를 넘길 수 없어요.')
  playCheck(s.started.pcs.some(p=>p.seat==='friend'),'이 회차에 함께한 친구 PC가 없어요.')
  playCheck(!stateOf(s).friend?.down,'친구 PC가 쓰러져 있어 차례를 넘길 수 없어요.')
}

// Closing keeps the facts and settlement whether or not a recap follows.
// End-of-session XP goes to the user's PC once, here; friends keep theirs
// in the session record only.
export function closeSession(c,p){
  const s=playSession(c,p.session,true),{play}=s
  playCheck(play.wait==='me'&&!actionOpen(play.action),'GM의 응답이나 판정을 먼저 마무리해 주세요.')
  const family=familyOf(s.started.build)
  const questions=sessionEndQuestions[family]||[]
  const answers=p.endQuestions??[]
  playCheck(Array.isArray(answers)&&answers.length<=questions.length&&answers.every(x=>typeof x==='boolean'),'마무리 질문을 다시 확인해 주세요.')
  for(const [seat,x] of Object.entries(play.state||{}))if(x.hp===0&&!x.down)engineLine(s,seat,{kind:'fall',text:'HP 0으로 회차를 마쳐 쓰러짐'})
  const end=answers.filter(Boolean).length
  if(end)play.xp.me=(play.xp.me||0)+end
  s.status='closed'
  delete play.paused
  s.close={at:Date.now(),settle:Object.entries(play.xp).map(([seat,xp])=>({seat,xp})),
    ...(questions.length?{endQuestions:questions.map((q,i)=>({q,yes:!!answers[i]}))}:{})}
  const me=s.started.pcs.find(x=>x.seat==='me').sheet
  const fresh=()=>{if(!c.progress||c.progress.pc!==pcKey(me))c.progress={pc:pcKey(me),level:1,xp:0,advances:[]}}
  if(questions.length&&play.xp.me){
    fresh()
    c.progress.xp+=play.xp.me
    s.close.applied=true
  }
  // HP, coin and consumables go on to the next session of the same PC.
  const st=play.state||{}
  if(st.me){fresh();c.progress.state=structuredClone(st.me)}
  const friend=s.started.pcs.find(x=>x.seat==='friend')
  if(st.friend&&friend)c.friendState={pc:pcKey(friend.sheet),state:structuredClone(st.friend)}
  delete play.undo
  return s
}

// The table may set a value by hand (a purchase, a rest, a correction).
// It never rolls and never opens 마지막 숨; the line says it was by hand.
export function playAdjust(c,p){
  const s=playSession(c,p.session),{play}=s
  playCheck(play.wait==='me'&&!actionOpen(play.action),'GM의 응답이나 판정을 먼저 마무리해 주세요.')
  pausedCheck(s)
  const st=stateOf(s),reason=p.reason==null||p.reason===''?'':playText(p.reason,200,'조정 이유')
  const foe=(play.foes||[]).find(f=>f.id===p.seat)
  if(foe){
    playCheck(p.kind==='hp','적은 HP만 조정할 수 있어요.')
    const r=changeState(foe,{kind:'hp',amount:Number(p.amount)})
    foeLine(s,foe,r.text+(foe.hp===0?' · 쓰러짐':'')+' · 직접 조정'+(reason?' · '+reason:''))
    delete play.undo
    return
  }
  playCheck(['me','friend'].includes(p.seat)&&st[p.seat],'조정할 PC를 확인해 주세요.')
  playCheck(['hp','coin','item','debility'].includes(p.kind),'조정할 항목을 확인해 주세요.')
  const change={kind:p.kind,...(p.amount!=null?{amount:Number(p.amount)}:{}),...(p.item!=null?{item:String(p.item)}:{}),
    ...(p.debility!=null?{debility:String(p.debility)}:{}),...(p.on===false?{on:false}:{})}
  const r=changeState(st[p.seat],change)
  engineLine(s,p.seat,{kind:p.kind,text:r.text+' · 직접 조정'+(reason?' · '+reason:'')})
  delete play.undo
}

// Level up keeps the level-1 sheet as written and records each step.
export function levelUp(c,p){
  playCheck(c.approved&&familyOf(c.build)==='dw','레벨 업은 던전월드 승인 시트에서만 할 수 있어요.')
  const g=growthOf(c)
  playCheck(g&&g.xp>=levelNeed(g.level),'경험치가 '+(g?levelNeed(g.level):8)+' 이상이어야 레벨을 올릴 수 있어요.')
  playCheck(!liveSession(c),'진행 중인 회차를 마친 뒤 레벨을 올릴 수 있어요.')
  playCheck(dwStats.includes(p.stat),'올릴 능력치를 골라 주세요.')
  playCheck(Number(c.approved[p.stat])+statBonus(g,p.stat)<18,'능력치는 18을 넘을 수 없어요.')
  const move=playText(p.move,300,'새 고급 액션')
  g.xp-=levelNeed(g.level)
  g.level++
  g.advances.push({level:g.level,stat:p.stat,move,at:Date.now()})
  return g
}

// Corrections never reroll. They change a modifier or void a move and keep
// the reason next to the original roll. Only damage a corrected hit never had
// is rolled, once. What was already spent stays, and the line says so.
export function playCorrect(c,p,random=Math.random){
  const s=playSession(c,p.session),{play}=s
  playCheck(play.wait==='me','GM의 응답이 끝난 뒤 정정할 수 있어요.')
  const reason=playText(p.reason,300,'정정 이유')
  const current=play.action?.id===p.action
  const a=current?play.action:play.actions.find(x=>x.id===p.action&&!x.void)
  playCheck(a,'정정할 판정을 찾지 못했어요.')
  playCheck(a.move!=='lastBreath','마지막 숨은 정정할 수 없어요. 결과가 정해진 뒤 HP를 ‘수치 직접 조정’에서 고쳐 주세요.')
  const move=movesFor({build:s.started.build}).find(m=>m.id===a.move)
  const wasMiss=a.tier==='miss'
  play.corrections??=[]
  let text
  if(p.kind==='void'){
    if(wasMiss&&play.xp[a.who])play.xp[a.who]--
    for(const e of play.effects||[]){if(e.used===a.id)delete e.used}
    if(play.effects)play.effects=play.effects.filter(e=>e.from!==a.id||e.used)
    a.void=true
    if(current){a.stage='void';play.actions.push(a);play.action=null}
    const back=unstrikeFoe(s,a)
    text=a.label+' 판정을 없던 일로 했어요.'+(back?' · '+back:'')
  }else{
    playCheck(p.kind==='mod'&&Number.isInteger(p.mod)&&p.mod>=-3&&p.mod<=4&&a.dice,'고칠 수정치를 확인해 주세요.')
    playCheck(!current||a.stage==='choose','진행 중인 판정은 질문을 고를 때만 수정치를 고칠 수 있어요.')
    const before={mod:a.mod,total:a.total,tier:a.tier,asks:a.asks}
    a.mod=p.mod
    settleRoll(s,a)
    if(current&&a.asks<a.asked.length){a.mod=before.mod;settleRoll(s,a);playCheck(false,'이미 고른 질문보다 줄일 수 없어요.')}
    if(wasMiss!==(a.tier==='miss'))play.xp[a.who]=Math.max(0,(play.xp[a.who]||0)+(a.tier==='miss'?1:-1))
    const notes=[]
    // A roll of damage is kept aside on a miss, so it is never rolled twice.
    if(a.tier==='miss'){
      if(a.damage){a.heldDamage=a.damage;delete a.damage}
      const back=unstrikeFoe(s,a)
      if(back)notes.push(back)
    }
    else if(move.damage&&!a.damage){
      const die=s.started.pcs.find(p=>p.seat===a.who)?.damage
      a.damage=a.heldDamage||(die?{die,roll:1+Math.floor(random()*Number(die.slice(1)))}:undefined)
      if(a.damage)notes.push('피해 '+a.damage.die+' → '+a.damage.roll)
      else delete a.damage
      strikeFoe(s,a)
    }else if(a.less&&before.tier!==a.tier){
      // The damage given up belongs to the 7~9 only.
      unstrikeFoe(s,a)
      const line=strikeFoe(s,a)
      if(line)notes.push(a.tier==='weak'?'피해 감소를 다시 적용':'피해 감소를 거둠')
    }
    // A current roll that drops to a miss now waits for the GM's move.
    if(current&&a.tier==='miss'){a.stage='result';play.wait='gm';play.pending={kind:'result',tier:'miss'}}
    else if(current&&a.asked.length>=a.asks){finishAction(play,move);notes.push('질문을 모두 써서 판정을 마침')}
    else if(!current&&move.asks)notes.push(...settleAsked(play,a,move,before.asks))
    text=a.label+' · 수정치 '+before.mod+' → '+a.mod+' · '+before.total+' → '+a.total+(before.tier!==a.tier?' ('+tierText(a)+')':'')+notes.map(n=>' · '+n).join('')
  }
  play.corrections.push({id:nextId(play,'c'),action:a.id,label:a.label,kind:p.kind,reason,text,at:Date.now()})
  addFeed(play,{role:'table',action:a.id,text:'정정 · '+text+' — '+reason})
  delete play.undo
}

// A finished 상황 파악 whose result changed: its unspent +1 follows the new
// result, while answers and a spent +1 stay as they happened.
function settleAsked(play,a,move,asksBefore){
  const notes=[],mine=(play.effects??=[]).filter(e=>e.from===a.id)
  a.unused=Math.max(0,a.asks-a.asked.length)
  if(a.tier==='miss'){
    if(mine.some(e=>!e.used)){play.effects=play.effects.filter(e=>e.from!==a.id||e.used);notes.push('쓰지 않은 보너스 +1을 거둠')}
    else if(mine.length)notes.push('이미 쓴 +1은 그대로 둠')
  }else if(a.asked.length&&!mine.length){
    play.effects.push({id:nextId(play,'e'),seat:a.who,text:move.after,from:a.id})
    notes.push('보너스 +1을 돌려줌')
  }
  if(a.asked.length>a.asks)notes.push('이미 받은 답은 그대로 둠')
  const more=a.asks-Math.max(asksBefore,a.asked.length)
  if(more>0)notes.push('끝난 판정이라 늘어난 질문 '+more+'개는 쓰지 않음')
  return notes
}

export function pauseSession(c,p,paused){
  const s=playSession(c,p.session,true),{play}=s
  playCheck(play.wait==='me'||!paused,'GM의 응답을 받은 뒤 잠시 중단할 수 있어요.')
  playCheck(!!play.paused!==paused,paused?'이미 잠시 중단했어요.':'중단한 회차가 아니에요.')
  if(paused)play.paused=Date.now()
  else delete play.paused
  addFeed(play,{role:'table',text:paused?'잠시 중단 · 차례와 남은 선택을 그대로 저장했어요.':'다시 시작'})
  delete play.undo
}

// The recap reads the session as played and the drafts that follow it.
export function recapInput(c,s){
  const drafts=sessionsOf(c).filter(x=>x.status==='draft')
  return {session:focusLabel(c,s.id),pcs:namedPcs(s),opening:s.started.opening,materials:s.started.materials,
    gmNotes:s.started.gm,...(s.play.foes?.length?{foes:foeView(s.play.foes)}:{}),facts:s.play.facts.map(f=>f.text),recent:recentLines(c,s),
    next:drafts.map(x=>({id:x.id,title:focusLabel(c,x.id),opening:x.opening,firstQuestion:x.firstQuestion,
      materials:linkIds(x).map(id=>c.scenario?.parts.find(p=>p.id===id)).filter(Boolean).map(({id,text})=>({id,text}))})),
    targets:recapTargets(c)}
}
function recapTargets(c){
  const list=[]
  for(const x of sessionsOf(c).filter(x=>x.status==='draft'))list.push('session.'+x.id+'.opening','session.'+x.id+'.firstQuestion')
  for(const p of c.scenario?.parts||[])if(p.audience==='public')list.push('scenario.'+p.id)
  return list
}
export function parseRecap(c,data){
  playCheck(Object.keys(data||{}).every(k=>['recap','gmNext','checks'].includes(k)),'회고 형식 오류')
  const recap=playText(plainText(data.recap),1500,'회고'),gmNext=playText(data.gmNext,1500,'다음 준비')
  const checks=data.checks??[]
  const targets=recapTargets(c)
  playCheck(Array.isArray(checks)&&checks.length<=10,'확인 목록 오류')
  for(const x of checks){
    playCheck(targets.includes(x?.target),'확인할 대상이 없어요.')
    playText(x.why,300,'확인 이유')
  }
  return {recap,gmNext,checks:checks.map(x=>({target:x.target,why:x.why.trim()}))}
}
// Flags go on the drafts as 'check again', never as edits.
export function applyRecap(c,s,r){
  s.close.recap=r.recap
  s.close.gmNext=r.gmNext
  for(const x of r.checks){
    const holder=x.target.startsWith('session.')?sessionsOf(c).find(d=>d.id===x.target.split('.')[1]):c.scenario
    holder.checks=[...(holder.checks||[]).filter(k=>k.target!==x.target),{target:x.target,why:x.why,from:s.id}]
  }
}
// Saving a flagged field counts as checking it.
export function clearChecks(c,targets){
  for(const holder of [c.scenario,...sessionsOf(c)])if(holder?.checks){
    holder.checks=holder.checks.filter(k=>!targets.includes(k.target))
    if(!holder.checks.length)delete holder.checks
  }
}

// Closed sessions as the next preparation reads them. gmNext only for the GM.
export function previousSessions(c,before,gm){
  const list=sessionsOf(c)
  const end=before?list.findIndex(s=>s.id===before):list.length
  return list.slice(0,end<0?list.length:end).filter(s=>s.status==='closed').slice(-2).map(s=>({
    session:focusLabel(c,s.id),facts:s.play.facts.map(f=>f.text).slice(-20),...(s.close.recap?{recap:s.close.recap}:{}),
    ...(gm&&s.close.gmNext?{gmNext:s.close.gmNext}:{})}))
}

export function playStoryView(c){
  const v=storyView(c),stored=sessionsOf(c)
  v.sessions=v.sessions.map(x=>({...x,...playView(stored.find(s=>s.id===x.id))}))
  return v
}

// Public projection of a started session. started.gm and close.gmNext stay
// on the server.
export function playView(s){
  if(!s.play)return {}
  const {started,play}=s
  const a=play.action
  return {play:{rule:started.rule,pcs:started.pcs,opening:started.opening,materials:started.materials,
    feed:play.feed,facts:play.facts,xp:play.xp,wait:play.wait,pending:play.pending?{kind:play.pending.kind}:null,
    paused:!!play.paused,effects:(play.effects||[]).filter(e=>!e.used).map(({id,seat,text})=>({id,seat,text})),
    actions:play.actions.filter(x=>x.dice&&!x.void&&x.move!=='lastBreath').slice(-8).map(({id,label,statLabel,mod,dice,total,tier})=>({id,label,statLabel,mod,dice,total,tier})),
    endQuestions:sessionEndQuestions[familyOf(started.build)]||[],
    moves:movesFor({build:started.build}).map(({id,label})=>({id,label})),
    canRedo:redoOpen(play),
    // What was prepared shows only once the turn is over and it can no longer
    // sway a choice.
    ...(play.dice&&play.wait==='me'&&!actionOpen(a)?{dice:play.dice}:{}),
    foes:play.foes||[],state:stateOf(s,false),debilities:debilityList.map(({id,label,stat})=>({id,label,stat})),
    action:a?{id:a.id,label:a.label,who:a.who,statLabel:a.statLabel,...(a.target?{target:a.target}:{}),mod:a.mod,bonus:a.bonus,tier:a.tier,reason:a.reason,stage:a.stage,dice:a.dice,total:a.total,terms:a.terms,
      damage:a.damage,...(a.stage==='pick'?{prices:Object.entries(moveOf(s,a).price).filter(([k])=>k!=='less'||a.damage).map(([id,v])=>({id,...v}))}:{}),bands:(({strong,weak,miss,damage})=>({strong,weak,...(miss?{miss}:{}),...(damage?{damage:started.pcs.find(p=>p.seat===a.who)?.damage}:{})}))(movesFor({build:started.build}).find(m=>m.id===a.move)),
      asks:a.asks,asked:a.asked,questions:a.stage==='choose'?movesFor({build:started.build}).find(m=>m.id===a.move).questions:undefined}:null},
    ...(s.close?{close:{at:s.close.at,settle:s.close.settle,...(s.close.endQuestions?{endQuestions:s.close.endQuestions}:{}),
      ...(s.close.recap?{recap:s.close.recap}:{})}}:{})}
}

// rooms.js
// Each room owns its transcript and a summary. A conversation by itself never
// changes a PC or the campaign. One reflection reads the room's unreflected
// messages and may propose changes to every shared document at once:
//   sheet.<field>   a public sheet field          (string)
//   pick.<group>    a starting choice group       (array of option ids or texts)
//   plan.<key>      the public campaign document  (string)
//   option.<id>     a rule variant                (boolean)
//   scenario.*      a shared manuscript part      (string)
//   session.*       a selected session field      (string or linked IDs)
// The user picks which changes to keep and sees the result before saving.
export const roomBatch = 20
export const roomKeep = 200
export const planLabels={
  premise:'캠페인 줄거리',
  tone:'분위기',
  opening:'시작 상황',
  agreements:'합의한 하우스 룰 메모'
}
function roomCheck(ok,message){
  if(!ok)throw Error(message)
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const publicPlan=c=>Object.fromEntries(Object.keys(planLabels).map(k=>[k,c.plan?.[k]??'']))

export function roomOptions(c){
  const rooms=[{id:'gm',label:'GM · '+c.gm.name,speakers:['gm']}]
  if(c.player){
    rooms.unshift({id:'group',label:'전체방',speakers:['gm','friend']})
    rooms.push({id:'friend',label:'친구 · '+c.player.name,speakers:['friend']})
  }
  rooms.push({id:'helper',label:'AI 도우미',speakers:['helper']})
  return rooms
}

// Rooms saved before 0.7.0 kept separate sheet and campaign cursors and
// proposals. Keep the transcript and summaries; re-read anything either
// document had not yet consumed and drop proposals in the old format.
export function normalizeRoom(r){
  if(!r)return {messages:[],cursor:0,summary:''}
  if(r.plan){
    r.cursor=Math.min(r.cursor||0,r.plan.cursor||0)
    if(r.plan.summary)r.summary=[r.summary,'캠페인 정리 · '+r.plan.summary].filter(Boolean).join('\n')
  }
  for(const key of ['plan','accepted','taken','deferred','note'])delete r[key]
  if(r.proposal&&r.proposal.format!==2)delete r.proposal
  r.lastApplied=(r.lastApplied||[]).filter(e=>e.target||e.field).map(e=>e.target?e:
    {target:'sheet.'+e.field,label:e.field,value:null,reason:e.reason,at:e.at,version:e.version})
  r.cursor??=0
  r.summary??=''
  return r
}

// Replacing a blank sheet's rules is reversible. Once anything was written,
// submitted or shared, a new rule set would reinterpret the values.
export function blankForBuild(c){
  return c.status==='작성 중'&&c.version===1&&!c.friend&&!c.approved&&!c.history?.length&&!c.preparation&&
    !Object.values(c.draft).some(v=>typeof v==='string'?v:v&&Object.keys(v).length)&&!c.locks?.length&&
    !Object.values(c.rooms||{}).some(room=>room.proposal)
}
export function changeBlankBuild(c,p){
  roomCheck(blankForBuild(c),'시트가 비어 있고 고정한 칸이나 미처리 제안이 없을 때만 룰을 바꿀 수 있어요.')
  roomCheck(typeof p.ruleId==='string','사용할 룰을 선택해 주세요.')
  const next=buildSheet(p.ruleId,p.changes??[])
  if(same(c.build,next))return false
  c.build=next
  c.draft=Object.fromEntries(sheetKit(next).fields.map(f=>[f.key,'']))
  return true
}
// Variants change calculations, so they stay open only before the first
// submission and before a friend's PC exists.
export function canChangeRules(c){
  return !!c.build&&c.status==='작성 중'&&c.version===1&&!c.history?.length&&!c.approved&&!c.friend&&!c.preparation&&
    houseOptions.some(o=>o.base===c.build.ruleId)
}

function planValue(value,label,limit=1200,empty=false){
  roomCheck(typeof value==='string' && value.length<=limit && (empty||value.trim()),
    label+' 항목은 '+(empty?'': '한 글자 이상, ')+limit+'자 이내로 작성해 주세요.')
  return value.trim()
}
// Direct edit of the campaign document. Text is a public note; only known
// variant ids change calculations.
export function savePlan(c,fields,ids){
  roomCheck(fields&&typeof fields==='object'&&!Array.isArray(fields)&&Object.keys(fields).every(k=>Object.hasOwn(planLabels,k)),
    '캠페인 항목을 확인해 주세요.')
  const current=publicPlan(c),next={...current}
  for(const [k,v] of Object.entries(fields))next[k]=planValue(v,planLabels[k],1200,true)
  let changed=false
  if(ids!==undefined&&!same([...ids].sort(),[...c.build.options].sort())){
    roomCheck(canChangeRules(c),'첫 제출이나 친구 PC 작성 이후에는 변형을 바꿀 수 없어요.')
    c.build=buildSheet(c.build.ruleId,ids)
    changed=true
  }
  if(!same(next,current)){c.plan=next;changed=true}
  return changed
}

// ---- reflection targets -------------------------------------------------

function snapshot(c,kit,sheet,focus){
  return {sheet:kit.visible(sheet)||{},plan:publicPlan(c),options:[...c.build.options],
    ...(focus?{story:storyScope(c,focus).story}:{})}
}
function valueAt(state,target){
  if(storyTarget(target))return state.story?.[target]?.value??''
  const [kind,key]=splitTarget(target)
  if(kind==='sheet')return state.sheet[key]??''
  if(kind==='pick')return state.sheet.picks?.[key]??[]
  if(kind==='plan')return state.plan[key]??''
  return state.options.includes(key)
}
function splitTarget(target){
  const i=typeof target==='string'?target.indexOf('.'):-1
  return i>0?[target.slice(0,i),target.slice(i+1)]:['','']
}
function pickGroups(kit,sheet){
  return kit.start?kit.start.view(sheet).groups:[]
}

// What the editor may touch in this room, given locks and the table state.
// Groups the GM decides (a paladin's vows) are open only where the GM talks.
export function reflectionScope(c,kit,sheet,withGm=true,focus){
  const locks=c.locks||[]
  const scope={sheet:Object.fromEntries(Object.entries(kit.editable).filter(([k])=>!locks.includes(k))),
    picks:{},plan:planLabels,options:{}}
  for(const g of pickGroups(kit,sheet)){
    if(g.manual&&!withGm)continue
    scope.picks[g.key]={label:g.label,min:g.min,max:g.max,...(g.manual?{decidedBy:'gm'}:{}),
      options:g.text?'직접 입력':Object.fromEntries(g.options.map(o=>[o.id,o.label]))}
  }
  if(canChangeRules(c))for(const o of houseOptions.filter(o=>o.base===kit.rule.id))scope.options[o.id]=o.label
  if(focus)scope.story=storyScope(c,focus).editable
  return scope
}
function allowed(scope,target){
  if(storyTarget(target))return !!scope.story&&Object.hasOwn(scope.story,target)
  const [kind,key]=splitTarget(target)
  const map={sheet:scope.sheet,pick:scope.picks,plan:scope.plan,option:scope.options}[kind]
  return !!map&&Object.hasOwn(map,key)
}

export function targetLabel(kit,target){
  const [kind,key]=splitTarget(target)
  if(kind==='sheet')return kit.labels[key]||key
  if(kind==='plan')return planLabels[key]||key
  if(kind==='option')return houseOptions.find(o=>o.id===key)?.label||key
  if(kind==='pick'){
    const group=kit.start&&findGroup(kit,key)
    return group?.label||key
  }
  return target
}
// What a pick proposal assumed besides its own value: the job, race and the
// choices it depends on. A GM-decided group also depends on its siblings
// (a vow on the quest's purpose and target).
function pickContext(kit,sheet,key){
  const groups=pickGroups(kit,sheet)
  const g=groups.find(x=>x.key===key)||findGroup(kit,key)
  const keys=new Set([g?.when?.key,g?.countBy?.key,g?.excludeKey].filter(Boolean))
  if(g?.manual&&g.when?.key)for(const x of groups)if(x.when?.key===g.when.key&&x.key!==key)keys.add(x.key)
  const picks=sheet.picks||{}
  return {job:sheet.job||'',race:sheet.race||'',picks:Object.fromEntries([...keys].sort().map(k=>[k,picks[k]||[]]))}
}
function findGroup(kit,key){
  const data=kit.start?.data
  if(!data)return null
  for(const source of [data.moves,data.spells,data.gear])
    for(const job of Object.values(source||{}))for(const g of job?.groups||[])if(g.key===key)return g
  return null
}
export function describeValue(kit,sheet,target,value){
  const [kind,key]=splitTarget(target)
  if(kind==='option')return value?'사용':'사용 안 함'
  if(kind==='pick'){
    if(!value?.length)return '선택 없음'
    const group=pickGroups(kit,sheet).find(g=>g.key===key)||findGroup(kit,key)
    if(group?.text)return value.join(', ')
    return value.map(id=>group?.options?.find(o=>o.id===id)?.label||id).join(', ')
  }
  return value||'빈칸'
}

// Apply the given changes to a snapshot. Side effects follow the editor:
// a new job clears its old choices, a new race drops what no longer fits.
// Returns the next state; throws when the combination is not allowed.
export function project(c,kit,state,changes,focus){
  const sheet={...state.sheet,...(state.sheet.picks?{picks:{...state.sheet.picks}}:{})}
  const plan={...state.plan}
  let options=[...state.options]
  const effects=[]
  const picks=changes.filter(x=>splitTarget(x.target)[0]==='pick')
  for(const {target,value} of changes){
    const [kind,key]=splitTarget(target)
    if(kind==='sheet')sheet[key]=value
    if(kind==='plan')plan[key]=value
    if(kind==='option')options=value?[...new Set([...options,key])]:options.filter(id=>id!==key)
  }
  let nextKit=kit
  if(!same([...options].sort(),[...state.options].sort())){
    nextKit=sheetKit(buildSheet(c.build.ruleId,houseOptions.filter(o=>options.includes(o.id)).map(o=>o.id)))
  }
  if(kit.start){
    const jobChanged=sheet.job!==state.sheet.job
    if(jobChanged){
      roomCheck(!picks.length,'직업을 바꾸는 제안과 이전 직업의 선택 제안은 함께 반영할 수 없어요. 직업만 먼저 반영해 주세요.')
      if(Object.keys(sheet.picks||{}).length)effects.push('직업이 바뀌어 이전 직업의 선택과 장비를 비워요.')
      delete sheet.picks
    }else{
      for(const {target,value} of picks){
        const key=splitTarget(target)[1]
        sheet.picks??={}
        if(value.length)sheet.picks[key]=value
        else delete sheet.picks[key]
      }
      if(sheet.race!==state.sheet.race&&sheet.picks){
        const kept=kit.start.prune(sheet)
        if(JSON.stringify(kept)!==JSON.stringify(sheet.picks))effects.push('새 종족에 맞지 않는 선택을 해제해요.')
        sheet.picks=kept
      }
      if(sheet.picks&&!Object.keys(sheet.picks).length)delete sheet.picks
    }
    if(sheet.picks){
      const groups=pickGroups(kit,sheet)
      for(const key of Object.keys(sheet.picks)){
        const g=groups.find(x=>x.key===key)
        roomCheck(g&&!g.invalid,(g?.issue||targetLabel(kit,'pick.'+key)+' · 지금 시트에서 고를 수 없어요.')+
          ' 함께 바뀌어야 하는 항목도 체크해 주세요.')
      }
    }
  }
  for(const [key,value] of Object.entries(sheet)){
    if(key==='picks'||value===state.sheet[key])continue
    const options=nextKit.values(key,sheet)
    roomCheck(!options||!value||options.includes(value),nextKit.labels[key]+' · 허용되지 않은 값이에요.')
    roomCheck(!nextKit.rule.unique.includes(key)||!value||c.friend?.[key]!==value,
      nextKit.labels[key]+' · '+value+'은 다른 PC가 이미 골랐어요.')
  }
  const choice=nextKit.rule.choices
  if(choice&&sheet[choice.key]!==state.sheet[choice.key]&&
    choice.depends.some(k=>sheet[k]&&!nextKit.values(k,sheet).includes(sheet[k])))
    effects.push('새 '+nextKit.labels[choice.key]+'에서 고를 수 없는 '+choice.depends.map(k=>nextKit.labels[k]).join('·')+'은 시트에서 다시 골라야 해요.')
  const manuscript=changes.filter(x=>storyTarget(x.target))
  const updates=manuscript.length?assembleStory(c,focus,manuscript):null
  return {state:{sheet,plan,options},kit:nextKit,effects,updates}
}

// Shared by the review screen and the save path, so what the user sees is
// exactly what gets stored.
// What the user saw before pressing apply. If the server's preview differs
// (the sheet or campaign changed meanwhile), the apply stops and redraws.
export const previewKey=view=>JSON.stringify([view.error,view.changes,view.effects,view.stats])
export function previewReflection(c,kit,sheet,proposal,selected,confirmed=[]){
  const now=snapshot(c,kit,sheet)
  const chosen=proposal.changes.filter(x=>selected.includes(x.target))
  let fields={},storyError=''
  if(proposal.focus){
    try{
      fields=storyFields(c,proposal.focus)
      now.story=storyScope(c,proposal.focus).story
      for(const x of chosen)if(storyTarget(x.target)){
        const context=storyContext(c,proposal.focus,x.target,x.value)
        roomCheck(same(context,proposal.context?.[x.target]),'참고한 원고나 첫 장면이 바뀌었어요. 이 항목은 다시 제안받아 주세요.')
      }
    }catch(e){
      if(chosen.some(x=>storyTarget(x.target)))storyError=e.message
    }
  }
  const labelFor=t=>fields[t]?.label||targetLabel(kit,t)
  const display=(s,t,v)=>storyTarget(t)?storyDescription(fields,t,v):describeValue(kit,s,t,v)
  // GM-decided values need the GM's quoted words and a separate check by the
  // user. Proposals saved before quotes existed can't be confirmed at all.
  const byGm=chosen.filter(x=>splitTarget(x.target)[0]==='pick'&&findGroup(kit,splitTarget(x.target)[1])?.manual)
  const unsourced=byGm.filter(x=>!x.quote).map(x=>targetLabel(kit,x.target))
  const unconfirmed=byGm.filter(x=>x.quote&&!confirmed.includes(x.target)).map(x=>targetLabel(kit,x.target))
  const stale=chosen.filter(x=>!same(valueAt(now,x.target),proposal.base[x.target])).map(x=>labelFor(x.target))
  const moved=chosen.filter(x=>x.target.startsWith('pick.')&&proposal.context?.[x.target]&&
    !same(pickContext(kit,now.sheet,splitTarget(x.target)[1]),proposal.context[x.target])).map(x=>targetLabel(kit,x.target))
  const locked=chosen.filter(x=>{const [kind,key]=splitTarget(x.target);return kind==='sheet'&&c.locks?.includes(key)})
    .map(x=>targetLabel(kit,x.target))
  const closed=chosen.filter(x=>splitTarget(x.target)[0]==='option'&&!canChangeRules(c)).map(x=>targetLabel(kit,x.target))
  let error=storyError?storyError:unsourced.length?unsourced.join(', ')+' · GM이 정했다는 근거가 없는 이전 제안이에요. 체크를 풀거나 제안을 다시 받아 주세요.':
    unconfirmed.length?unconfirmed.join(', ')+' · GM이 정한 값이 맞는지 GM 발언을 보고 따로 확인해 주세요.':
    stale.length?stale.join(', ')+' · 제안 이후 바뀌었어요. 체크를 풀거나 제안을 다시 받아 주세요.':
    moved.length?moved.join(', ')+' · 제안 이후 직업이나 앞선 선택이 바뀌었어요. 이 항목은 체크를 풀거나 제안을 다시 받아 주세요.':
    locked.length?locked.join(', ')+' · 고정한 칸이에요.':
    closed.length?closed.join(', ')+' · 지금은 변형을 바꿀 수 없어요.':''
  let result=null
  if(!error){
    try{result=project(c,kit,now,chosen,proposal.focus)}catch(e){error=e.message}
  }
  const changes=chosen.map(x=>({target:x.target,label:labelFor(x.target),
    before:display(now.sheet,x.target,valueAt(now,x.target)),
    after:display(result?.state.sheet||now.sheet,x.target,x.value)}))
  const stats=[]
  if(result&&chosen.some(x=>['sheet','pick','option'].includes(splitTarget(x.target)[0]))){
    const before=kit.derived(now.sheet),after=result.kit.derived(result.state.sheet)
    for(const stat of after){
      const old=before.find(x=>x.label===stat.label)
      if(String(old?.value)!==String(stat.value))stats.push(stat.label+' · '+(old?.value??'–')+' → '+stat.value)
    }
  }
  return {now,result,changes,effects:result?.effects||[],stats,error}
}

// ---- model output ---------------------------------------------------------

function roomText(value,label,limit=1000){
  roomCheck(typeof value==='string' && value.trim() && value.length<=limit,
    label+' 내용을 1~'+limit+'자로 작성해 주세요.')
  return value.trim()
}
function roomShape(data,keys){
  roomCheck(data && typeof data==='object' && !Array.isArray(data) &&
    Object.keys(data).every(k=>keys.includes(k)) && keys.every(k=>Object.hasOwn(data,k)),
    '응답 형식이 맞지 않아요.')
}
// A value the GM decides needs the GM's own words from this batch. Without
// them the change is held back and named, not proposed.
function parseReflection(data,c,kit,state,scope,messages=[],focus){
  roomShape(data,['changes','summary'])
  roomCheck(Array.isArray(data.changes)&&data.changes.length<=40,'제안 목록을 확인해 주세요.')
  const seen=new Set(),held=[]
  const gmSaid=messages.filter(m=>m.role==='gm').map(m=>m.text)
  const changes=data.changes.map(item=>{
    const byGm=typeof item?.target==='string'&&splitTarget(item.target)[0]==='pick'&&
      scope.picks[splitTarget(item.target)[1]]?.decidedBy==='gm'
    roomShape(item,byGm&&Object.hasOwn(item,'quote')?['target','value','reason','quote']:['target','value','reason'])
    const {target}=item
    roomCheck(typeof target==='string'&&allowed(scope,target)&&!seen.has(target),
      '고정된 항목, 허용되지 않은 항목 또는 중복된 제안이 있어요.')
    seen.add(target)
    const [kind,key]=splitTarget(target)
    let value=item.value
    if(storyTarget(target))value=storyValue(target,value)
    else if(kind==='sheet'){
      if(kit.scores.keys.includes(key)&&Number.isInteger(value))value=String(value)
      roomCheck(typeof value==='string'&&value.length<=600,'시트 값은 600자 이내 문자열이에요.')
      value=value.trim()
    }else if(kind==='plan')value=planValue(value,planLabels[key])
    else if(kind==='option')roomCheck(typeof value==='boolean','변형은 true 또는 false로 제안해 주세요.')
    else{
      roomCheck(Array.isArray(value)&&value.length<=16&&value.every(v=>typeof v==='string'&&v.trim()&&v.length<=600),
        '선택은 ID 배열로 제안해 주세요.')
      value=[...new Set(value.map(v=>v.trim()))]
    }
    roomCheck(!same(value,valueAt(state,target)),'현재 값과 같은 제안이 있어요.')
    const change={target,value,reason:roomText(item.reason,'이유',600)}
    if(!byGm)return change
    const quote=typeof item.quote==='string'?item.quote.trim():''
    const said=quote.length>=2?gmSaid.filter(t=>t.includes(quote)):[]
    if(!said.length){
      held.push(target)
      return null
    }
    return {...change,quote,said:said.slice(-3),decidedBy:'gm'}
  }).filter(Boolean)
  // Every proposal must be adoptable as a whole. Users may still pick a part.
  project(c,kit,state,changes,focus)
  return {changes,summary:roomText(data.summary,'요약'),...(held.length?{held}:{})}
}

// ---- room actions ---------------------------------------------------------

function trimRoom(r){
  const drop=Math.min(r.messages.length-roomKeep,r.cursor)
  if(drop<=0)return
  r.messages.splice(0,drop)
  r.cursor-=drop
  r.trimmed=(r.trimmed||0)+drop
}

function memory(c,kit,r){
  const state=snapshot(c,kit,c.draft)
  const stories=new Map()
  return (r.lastApplied||[]).slice(-12).map(e=>{
    let current
    if(storyTarget(e.target)){
      if(!stories.has(e.focus)){
        const open=e.focus==='adventure'||c.sessions?.some(s=>s.id===e.focus&&s.status==='draft')
        stories.set(e.focus,open?storyFields(c,e.focus):{})
      }
      current=stories.get(e.focus)[e.target]?.value
    }else current=valueAt(state,e.target)
    const changed=e.value!==null&&!same(current,e.value)
    return {item:e.label,reason:e.reason,...(changed?{later:'이후 다른 곳에서 바뀜'}:{})}
  })
}
// Proposed but not adopted: held back for lack of the GM's words, or left
// unchecked. The summary may still read as if they were settled.
const notAdopted=r=>(r.notAdopted||[]).slice(-12).map(e=>({item:e.label,why:e.why}))

export async function roomAction(c,p,model,tools){
  const option=roomOptions(c).find(item=>item.id===p.room)
  roomCheck(option,'참여할 수 있는 방을 골라 주세요.')
  const r=normalizeRoom(c.rooms?.[option.id])
  if(p.type==='discardReflection'){
    roomCheck(r.proposal,'버릴 제안이 없어요.')
    delete r.proposal
    c.rooms[option.id]=r
    return
  }
  if(p.type==='applyReflection')return roomApply(c,p,r,option,tools)
  const again=p.type==='reflect'&&p.again===true
  roomCheck(!r.proposal||again,'이 방의 제안을 먼저 반영하거나 버려 주세요.')
  if(['deleteMessage','pickAnswer'].includes(p.type)){
    editMessages(r,p)
    c.rooms[option.id]=r
    return
  }
  const actors={gm:c.gm,friend:c.player,helper:null}
  const participants={me:c.me.name}
  for(const role of option.speakers)participants[role]=actors[role]?.name||'AI 도우미'
  // Who plays whom: people and their PCs are named apart. A friend's PC
  // that exists is shared in its public form.
  const mine=c.approved||c.draft
  const party=[{player:c.me.name,pc:mine?.name?{name:mine.name,...(mine.job?{job:mine.job}:{})}:null}]
  if(c.player)party.push({player:c.player.name,pc:c.friend?tools.visible(c.friend):null})
  const context={room:option.id,participants,party,summary:r.summary,applied:memory(c,tools,r),
    ...(r.notAdopted?.length?{notAdopted:notAdopted(r)}:{})}
  // A reflection covers the scenario its messages were about, whichever
  // document is open now: the latest still-open focus tagged in the batch,
  // else the scenario shown. A deleted session is no longer a focus.
  const open=f=>f&&openFocus(c,f)?f:undefined
  const batchFocus=()=>r.messages.slice(r.cursor,r.cursor+roomBatch).map(m=>m.focus).reverse().find(open)
  const focus=again?open(r.proposal?.focus):p.type==='regenerate'?open(r.messages.at(-1)?.focus):
    p.type==='reflect'?batchFocus()||open(p.focus):p.focus
  if(focus){
    const info=storyScope(c,focus)
    context.preparing=info.title
    if(p.type!=='reflect')context.story=info.story
    // What earlier sessions established, in public. Drafts must not contradict it.
    const previous=previousSessions(c,focus==='adventure'?undefined:focus,false)
    if(previous.length)context.previous=previous
  }
  if(p.type==='talk'||p.type==='regenerate'){
    const retry=p.type==='regenerate'
    const last=r.messages.at(-1)
    if(retry)roomCheck(r.messages.length>=2 && r.messages.at(-2).role==='me' && r.cursor<=r.messages.length-2,
      '이미 반영한 답변은 다시 받을 수 없어요.')
    const speaker=retry?last.role:p.speaker
    roomCheck(option.speakers.includes(speaker),'이 방에 있는 답변자를 골라 주세요.')
    // Resending an edited message replaces it and everything after it, but
    // only once the new answer has arrived: a failed request changes nothing.
    const from=p.replaceFrom
    if(from!==undefined){
      roomCheck(!retry&&Number.isInteger(from)&&from>=r.cursor&&from<r.messages.length&&
        r.messages[from].role==='me'&&r.messages[from].text===p.replaceText,
        '고치려던 메시지가 바뀌었거나 이미 반영됐어요. 다시 골라 주세요.')
    }
    const text=roomText(retry?r.messages.at(-2).text:p.text,'대화')
    const history=retry?r.messages.slice(0,-2):from!==undefined?r.messages.slice(0,from):r.messages
    const latest={...context,speaker,messages:history.slice(-roomBatch).map(plain),text}
    if(retry)latest.previousAnswer=last.text
    if(option.id==='gm')latest.sheetStatus=c.status
    const answer=await model('talk',actors[speaker],latest,data=>{
      roomShape(data,['text'])
      return roomText(data.text,'답변')
    })
    if(retry){
      last.alts=[last.text,...(last.alts||[])].slice(0,answerKeep-1)
      last.text=answer
    }else{
      if(from!==undefined)r.messages.splice(from)
      const scope=focus?{focus,preparing:focusLabel(c,focus)}:{}
      r.messages.push({role:'me',text,...scope},{role:speaker,text:answer,...scope})
      trimRoom(r)
    }
  }else{
    roomCheck(p.type==='reflect','지원하지 않는 대화 작업이에요.')
    const from=r.cursor,to=Math.min(r.messages.length,from+roomBatch)
    roomCheck(from<to,'아직 정리하지 않은 대화가 없어요.')
    const sheet=tools.read(p.sheet??c.draft)
    const state=snapshot(c,tools,sheet,focus)
    // GM-decided groups open only when the GM actually spoke in this batch.
    const scope=reflectionScope(c,tools,sheet,r.messages.slice(from,to).some(m=>m.role==='gm'),focus)
    const latest={...context,speaker:'helper',current:{...state,...(tools.start?{starting:tools.start.lines(state.sheet)}:{})},
      editable:scope,unavailable:Object.fromEntries(tools.rule.unique.map(k=>[k,c.friend?[c.friend[k]]:[]])),
      ...(c.legacy?.draft?{retiredNotes:Object.fromEntries(c.legacy.draft)}:{}),
      messages:r.messages.slice(from,to).map(plain)}
    const answer=await model('reflect',null,latest,data=>parseReflection(data,c,tools,state,scope,r.messages.slice(from,to),focus))
    const base={}
    const assumed={}
    for(const x of answer.changes){
      base[x.target]=valueAt(state,x.target)
      const [kind,key]=splitTarget(x.target)
      if(kind==='pick')assumed[x.target]=pickContext(tools,state.sheet,key)
      if(storyTarget(x.target))assumed[x.target]=storyContext(c,focus,x.target,x.value)
    }
    const labels=Object.fromEntries(answer.changes.filter(x=>storyTarget(x.target)).map(x=>[x.target,scope.story[x.target]]))
    r.proposal={format:2,...answer,from,to,base,context:assumed,...(focus?{focus,labels}:{})}
  }
  c.rooms??={}
  c.rooms[option.id]=r
}

export const answerKeep=5
// What a model sees of a message: who said it and the answer now shown.
// Answers set aside with 다시 받기 stay in storage only.
const plain=m=>({role:m.role,text:m.text,...(m.preparing?{preparing:m.preparing}:{})})
// Editing a room never touches what was already reflected: those messages
// only live on as the room's summary. Deleting one keeps the cursor aligned.
function editMessages(r,p){
  const i=p.index
  roomCheck(Number.isInteger(i)&&i>=0&&i<r.messages.length,'메시지를 찾지 못했어요.')
  if(p.type==='deleteMessage'){
    r.messages.splice(i,1)
    if(i<r.cursor)r.cursor--
    return
  }
  // Answers rotate: the shown one goes to the back, so repeated presses cycle.
  // A reflected answer is part of the room's summary and stays as it is.
  roomCheck(i>=r.cursor,'이미 반영한 답변은 바꿀 수 없어요.')
  const m=r.messages[i]
  roomCheck(i===r.messages.length-1&&m.role!=='me'&&m.alts?.length,'고를 수 있는 이전 답변이 없어요.')
  const [text,...rest]=m.alts
  m.alts=[...rest,m.text]
  m.text=text
}

async function roomApply(c,p,r,option,tools){
  const candidate=r.proposal
  roomCheck(candidate,'먼저 이 방의 대화를 정리해 주세요.')
  const fields=p.fields
  roomCheck(Array.isArray(fields)&&new Set(fields).size===fields.length&&
    fields.every(t=>candidate.changes.some(x=>x.target===t)),'제안에 있는 항목만 선택해 주세요.')
  const confirmed=p.confirmed??[]
  roomCheck(Array.isArray(confirmed)&&confirmed.every(t=>fields.includes(t)),'확인한 항목을 다시 골라 주세요.')
  const sheet=tools.read(p.sheet??c.draft)
  const view=previewReflection(c,tools,sheet,candidate,fields,confirmed)
  roomCheck(!view.error,view.error)
  roomCheck((p.seen===undefined&&!view.result.updates)||p.seen===previewKey(view),'미리보기 이후 바뀐 내용이 있어요. 새 미리보기를 확인한 뒤 다시 눌러 주세요.')
  const labelFor=t=>view.changes.find(x=>x.target===t)?.label||candidate.labels?.[t]||targetLabel(tools,t)
  const chosen=candidate.changes.filter(x=>fields.includes(x.target))
  if(chosen.length){
    const {state}=view.result
    const added=view.result.updates?saveStory(c,candidate.focus,view.result.updates):null
    if(added)clearChecks(c,chosen.map(x=>x.target))
    if(!same(state.options,c.build.options))c.build=buildSheet(c.build.ruleId,state.options)
    if(!same(state.plan,publicPlan(c)))c.plan=state.plan
    // The sheet is saved only when a sheet or pick change was chosen. A
    // campaign or variant change leaves the draft, status and version alone.
    if(chosen.some(x=>['sheet','pick'].includes(splitTarget(x.target)[0]))){
      const next={...sheet,...state.sheet}
      if(!state.sheet.picks)delete next.picks
      await tools.save(tools.read(next))
    }
    const at=Date.now()
    const entries=chosen.map(x=>{
      const id=x.target.startsWith('scenario.new.')&&added?.get(x.target.slice('scenario.'.length))
      const target=id?'scenario.'+id:x.target
      const value=x.target.endsWith('.materials')?x.value.map(ref=>added.get(ref)||ref):x.value
      return {target,label:labelFor(x.target),value,reason:x.reason,at,version:c.version,
        ...(storyTarget(x.target)?{focus:candidate.focus}:{})}
    })
    r.lastApplied=[...(r.lastApplied||[]),...entries].slice(-40)
    const labels=chosen.map(x=>labelFor(x.target)).join(', ')
    c.log.push({text:option.label+' · 대화 반영 · '+labels,kind:'contribution',at,version:c.version})
    const sheetHelp=chosen.filter(x=>/^(sheet|pick)\./.test(x.target))
    if(option.id==='friend'&&sheetHelp.length)c.lastHelp=sheetHelp.map(x=>labelFor(x.target)).join(', ')
  }
  const when=Date.now()
  const skipped=[...(candidate.held||[]).map(target=>({target,why:'GM이 정한 발언을 찾지 못해 제안에서 뺌'})),
    ...candidate.changes.filter(x=>!fields.includes(x.target)).map(x=>({target:x.target,why:'사용자가 반영하지 않음'}))]
  r.notAdopted=[...(r.notAdopted||[]).filter(e=>!chosen.some(x=>x.target===e.target)&&!skipped.some(x=>x.target===e.target)),
    ...skipped.map(x=>({...x,label:labelFor(x.target),at:when}))].slice(-20)
  if(!r.notAdopted.length)delete r.notAdopted
  r.summary=candidate.summary
  r.cursor=candidate.to
  delete r.proposal
  c.rooms[option.id]=r
  return chosen.length>0
}

export function updatePreparation(c,tools){
  if(!['제출','보완 요청','승인'].includes(c.status))return
  const sheet=tools.visible(c.draft)
  const lines=[c.me.name+'의 PC · '+sheet.name+(sheet.job?' ('+sheet.job+')':''),tools.rule.name+(tools.changes.length?' · '+tools.changes.join(' / '):'')]
  for(const [key,label] of Object.entries(tools.editable)){
    if(['name','job'].includes(key)||tools.scores.keys.includes(key))continue
    if(sheet[key])lines.push(label+' · '+sheet[key])
  }
  if(tools.scores.keys.length)lines.push(tools.scores.keys.map(k=>tools.labels[k]+' '+sheet[k]).join(' / '))
  const computed=tools.derived(sheet)
  if(computed.length)lines.push(computed.map(x=>x.label+' '+x.value).join(' / '))
  if(tools.start)for(const [key,value] of tools.start.lines(sheet))lines.push(key+' · '+value)
  c.preparation={session:1,version:c.version,status:c.status,summary:lines.join('\n')}
}

// versions.js
// Version history for the things the AI reads as settled material: my
// sheet, the campaign, the response guides and the friend's PC. Each
// successful request records the live value when it differs from every kept
// version. The version equal to the live value is the one in use; choosing
// another version makes it live, and editing from there starts a new one.
// Chat rooms keep their own messages and are not versioned.
export const versionKinds={sheet:{limit:20,label:'내 시트'},plan:{limit:20,label:'캠페인'},
  guides:{limit:10,label:'응답 지침'},friend:{limit:5,label:'친구 PC'}}
export const guideLabels={common:'공통 지침',talk:'준비방 대화 지침',reflect:'대화 반영 지침',
  friend:'친구 PC 작성 지침',gmPrep:'GM 진행 지침',review:'GM 검수 지침'}

const sameVersion=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const emptyVersion=v=>v===null||v===undefined||(typeof v==='string'?!v.trim():Array.isArray(v)?!v.length:
  typeof v==='object'?Object.values(v).every(emptyVersion):false)

export function liveValue(c,kind){
  const value=kind==='sheet'?c.draft:kind==='plan'?c.plan:
    kind==='guides'?{guides:c.guides||{},preset:c.preset||null}:c.friend?{pc:c.friend,reason:c.reason||''}:null
  return emptyVersion(value)?null:value
}

// Sheets and PCs only make sense under the rule they were written for.
// One with no recorded rule (early 0.8 work copies) is kept, never applied.
const ruled=kind=>kind==='sheet'||kind==='friend'
export function versionFits(c,kind,item){
  return !ruled(kind)||!!item.build&&item.build.ruleId===c.build.ruleId&&item.build.formId===c.build.formId
}

// `legacy` marks what a table made with a retired form held when first
// opened: restored as it was, without the checks of the current form.
export function trackVersions(c,source,at=Date.now(),legacy=false){
  c.versions??={}
  for(const [kind,{limit}] of Object.entries(versionKinds)){
    const value=liveValue(c,kind)
    const v=c.versions[kind]??={list:[],active:null,seq:0}
    if(value===null){v.active=null;continue}
    const hit=v.list.find(x=>versionFits(c,kind,x)&&sameVersion(x.value,value))
    if(hit){v.active=hit.id;continue}
    v.seq++
    v.list.push({id:v.seq,at,source,value:JSON.parse(JSON.stringify(value)),
      ...(ruled(kind)?{build:{ruleId:c.build.ruleId,formId:c.build.formId}}:{}),...(legacy&&ruled(kind)?{legacy:true}:{})})
    v.active=v.seq
    // Drop the oldest kept versions, never the one in use.
    while(v.list.length>limit)v.list.splice(v.list.findIndex(x=>x.id!==v.active),1)
  }
}

export function findVersion(c,kind,id){
  return c.versions?.[kind]?.list.find(x=>x.id===id)
}

const versionText=v=>{
  const text=typeof v==='string'?v:JSON.stringify(v)
  return !text?'빈칸':text.length>60?text.slice(0,60)+'…':text
}

// What would change if `next` became live, as "label · before → after".
export function ruleName(item){
  if(!item.build)return ''
  return ruleBooks.find(r=>r.id===item.build.ruleId)?.name||item.build.ruleId
}
export function versionDiff(kind,kit,now,next){
  const lines=[]
  const add=(label,a,b,show=versionText)=>{if(!sameVersion(a??'',b??''))lines.push(label+' · '+show(a)+' → '+show(b))}
  if(kind==='plan')for(const [k,label] of Object.entries(planLabels))add(label,now?.[k],next?.[k])
  if(kind==='guides'){
    for(const [k,label] of Object.entries(guideLabels))add(label,now?.guides?.[k],next?.guides?.[k])
    // The screen gets block names and a digest of the stored copy, never text.
    const blocks=p=>p?p.name+' · '+p.blocks.map(b=>b.name||b.id).join(', '):'사용 안 함'
    const ids=p=>p?[p.id,...p.blocks.map(b=>b.id)]:null
    if(!sameVersion(ids(now?.preset),ids(next?.preset))){
      // Blocks can share a display name: the change is still reported.
      if(blocks(now?.preset)===blocks(next?.preset))lines.push('프리셋 블록 · 이름은 같지만 고른 블록이나 순서가 달라요')
      else add('프리셋 블록',blocks(now?.preset),blocks(next?.preset),x=>x)
    }
    else if(now?.preset&&now.preset.digest!==next.preset.digest)lines.push('프리셋 블록 본문 · 같은 블록이지만 저장해 둔 복사본이 달라요')
  }
  if(kind==='sheet'||kind==='friend'){
    const a=(kind==='friend'?now?.pc:now)||{},b=(kind==='friend'?next?.pc:next)||{}
    for(const k of Object.keys(kit.labels))add(kit.labels[k],a[k],b[k])
    const groups=new Set([...Object.keys(a.picks||{}),...Object.keys(b.picks||{})])
    for(const g of groups){
      const t='pick.'+g
      if(!sameVersion(a.picks?.[g]??[],b.picks?.[g]??[]))
        lines.push(targetLabel(kit,t)+' · '+describeValue(kit,a,t,a.picks?.[g]??[])+' → '+describeValue(kit,b,t,b.picks?.[g]??[]))
    }
    if(kind==='friend')add('선택 이유',now?.reason,next?.reason)
  }
  return lines
}

// response.js
// Spindle quiet calls resolve credentials inside the host. Never persist a
// connection DTO or forward its endpoint, metadata or error body to the UI.
export const responseTasks=['talk','reflect','friend','review','gmPrep']
const responseCheck=(ok,message)=>{if(!ok)throw Error(message)}

function responseText(value,limit,field){
  if(value==null)return ''
  responseCheck(typeof value==='string' && value.length<=limit && !/[\u0000-\u001f\u007f]/.test(value),
    field+'은 줄바꿈 없이 '+limit+'자 이내로 입력해 주세요.')
  return value.trim()
}

function responseKeys(obj,allowed){
  responseCheck(obj && typeof obj==='object' && !Array.isArray(obj) &&
    Object.keys(obj).every(k=>allowed.includes(k)), '응답 설정 항목을 확인해 주세요.')
}

function responseProfile(raw={}){
  responseKeys(raw,['connectionId','model','maxTokens','temperature'])
  const connectionId=responseText(raw.connectionId,128,'연결 ID')
  const model=responseText(raw.model,256,'모델 ID')
  const number=(v,empty)=>v==null||v===''?empty:
    typeof v==='string' && /^\d+(?:\.\d+)?$/.test(v)?Number(v):v
  const maxTokens=number(raw.maxTokens,0)
  const temperature=number(raw.temperature,null)
  responseCheck(Number.isInteger(maxTokens)&&maxTokens>=0&&maxTokens<=65536,
    '최대 출력은 1~65,536 사이의 정수로 입력하거나 상속하려면 비우세요.')
  responseCheck(temperature===null||(Number.isFinite(temperature)&&temperature>=0&&temperature<=2),
    '온도는 0~2 사이로 입력하거나 상속하려면 비우세요.')
  return {connectionId,model,maxTokens,temperature}
}

// Saves before 0.7.0 may hold per-speaker or removed tasks. Reading keeps
// only current tasks; a save from the panel rejects unknown keys.
function responseSettings(raw,stored=false){
  responseKeys(raw,['default','tasks'])
  let tasks=raw.tasks===undefined?{}:raw.tasks
  if(stored)tasks=Object.fromEntries(Object.entries(tasks).filter(([k])=>responseTasks.includes(k)))
  responseKeys(tasks,responseTasks)
  return {default:responseProfile(raw.default),
    tasks:Object.fromEntries(Object.entries(tasks).map(([key,value])=>[key,responseProfile(value)]))}
}

export function responseResolve(settings,task){
  responseCheck(responseTasks.includes(task),'지원하지 않는 응답 작업이에요.')
  const result={...settings.default}
  const next=settings.tasks[task]
  if(next){
    // A model ID from a different connection may have no meaning here.
    if(next.connectionId && next.connectionId!==result.connectionId){
      result.connectionId=next.connectionId
      result.model=''
    }
    if(next.model)result.model=next.model
    if(next.maxTokens)result.maxTokens=next.maxTokens
    if(next.temperature!=null)result.temperature=next.temperature
  }
  return result
}

function responseModels(rows){
  const models=[]
  for(const row of rows){
    const id=typeof row==='string'?row:row?.id
    if(typeof id!=='string'||!id.trim()||id.length>256)continue
    const label=typeof row?.label==='string'&&row.label.trim()?row.label:id
    models.push({id,label})
  }
  return models
}

export async function listResponseConnections(api,user){
  let rows
  try{rows=await api.connections.list(user)}catch{}
  responseCheck(Array.isArray(rows),'연결 목록을 읽지 못했어요. 생성 권한과 연결 설정을 확인해 주세요.')
  return rows.filter(row=>typeof row?.id==='string'&&row.id).map(row=>({
    id:row.id,name:typeof row.name==='string'&&row.name?row.name:row.id,
    model:typeof row.model==='string'?row.model:'',
    provider:typeof row.provider==='string'?row.provider:'',
    isDefault:row.is_default===true,
    ...(Array.isArray(row.models)?{models:responseModels(row.models)}:{})
  }))
}

async function responseConnection(api,user,id){
  let row
  try{
    row=typeof api.connections?.get==='function'
      ? await api.connections.get(id,user)
      : (await listResponseConnections(api,user)).find(x=>x.id===id)
  }catch{
    throw Error('선택한 연결을 확인하지 못했어요. 생성 권한과 연결 설정을 확인해 주세요.')
  }
  responseCheck(row?.id===id,'선택한 연결이 없어요. 응답 설정에서 다시 선택해 주세요.')
  return row
}

// Only run on an explicit request. The host may query the provider here.
export async function listResponseModels(api,user,connectionId){
  const id=responseText(connectionId,128,'연결 ID')
  responseCheck(id,'모델을 불러올 연결을 먼저 골라 주세요.')
  const row=await responseConnection(api,user,id)
  responseCheck(row.provider!=='model_roulette','모델 룰렛은 각 연결에 지정된 모델을 사용해요.')
  if(typeof api.connections.getModels!=='function'){
    if(Array.isArray(row.models))return responseModels(row.models)
    throw Error('이 환경에서는 모델 목록을 지원하지 않아요. 모델 ID를 직접 입력해 주세요.')
  }
  let models
  try{models=await api.connections.getModels(id,user)}catch{}
  responseCheck(Array.isArray(models),'모델 목록을 불러오지 못했어요. 연결을 확인하거나 모델 ID를 직접 입력해 주세요.')
  return responseModels(models)
}

function responseValidateModel(row,model){
  responseCheck(!model||row.provider!=='model_roulette','모델 룰렛에서는 모델 ID를 비워 주세요.')
}

export async function configureResponses(api,user,c,p){
  const next=responseSettings(p.responses)
  const profiles=[next.default,...responseTasks.map(task=>responseResolve(next,task))]
  const checked=new Map()
  for(const {connectionId,model} of profiles){
    if(!connectionId)continue
    if(!checked.has(connectionId))checked.set(connectionId,await responseConnection(api,user,connectionId))
    responseValidateModel(checked.get(connectionId),model)
  }
  const configured=profile=>!!(profile.connectionId||profile.model||profile.maxTokens||profile.temperature!=null)
  for(const key of Object.keys(next.tasks))if(!configured(next.tasks[key]))delete next.tasks[key]
  if(!configured(next.default)&&!Object.keys(next.tasks).length)delete c.responses
  else c.responses=next
}

// Default output caps. A GM turn is long Korean prose plus JSON and engine
// requests, and some models spend output tokens on thinking first, so a
// tight cap cuts the reply before its closing brace.
export const responseCap=task=>task==='reflect'?6144:4096
export async function responseOptions(api,user,c,task){
  const {connectionId,model,maxTokens,temperature}=responseResolve(responseSettings(c.responses??{},true),task)
  if(connectionId)responseValidateModel(await responseConnection(api,user,connectionId),model)
  return {
    ...(connectionId?{connection_id:connectionId}:{}),
    parameters:{
      ...(model?{model}:{}),
      max_tokens:maxTokens||responseCap(task),
      temperature:temperature??(task==='reflect'?0.3:0.7)
    }
  }
}

// start-ui.js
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

// guide-ui.js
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

// sheet-ui.js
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

// One form per rule: the user picks a rule and, optionally, its variants.
export function buildPicker(parent,{el,field},current){
  const rule=field(parent,'사용할 룰',current?.ruleId||ruleBooks[0].id,ruleBooks.map(r=>[r.id,r.name]))
  rule.dataset.rule='book'
  const area=el('div')
  parent.append(area)
  let checks=[]
  const selected=()=>({ruleId:rule.value,changes:checks.filter(n=>n.checked).map(n=>n.value)})
  function show(){
    area.replaceChildren()
    const book=ruleBooks.find(b=>b.id===rule.value)
    area.append(el('small',book.description))
    const options=houseOptions.filter(o=>o.base===rule.value)
    if(options.length)area.append(el('small','이 모임에만 적용할 변형 · 선택'))
    const summary=el('small',null,'tt-rule-summary')
    function refresh(){
      const {ruleId,changes}=selected()
      const kit=sheetKit(buildSheet(ruleId,changes))
      summary.textContent=kit.summary+(kit.start?'\n룰북을 보며 시작 액션과 장비, 주문까지 고르고 GM 검수를 받아요.':'')+
        (current?'':'\n모임을 열면 이 조합이 저장돼요.')
    }
    checks=options.map(o=>{
      const row=el('label',null,'tt-check'),box=el('input')
      box.type='checkbox';box.value=o.id;box.onchange=refresh
      box.checked=!!current?.options.includes(o.id)
      row.append(box,el('span',o.label));area.append(row)
      return box
    })
    area.append(summary)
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
  if(kit.start)for(const [key,value] of kit.start.lines(s,true))parent.append(el('small',key),el('p',value))
}

const signed=n=>(n>0?'+':'')+n
export function sheetEditor(s,kit,source,other,changed,ui){
  const {el,field}=ui
  const {rule,fields,values,scores}=kit
  const {choices}=rule
  const inputs={},mods={},selected={}
  let previousJob=source.job
  let picks=source.picks||{},drawStart,startNode
  if(kit.start){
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
  let grid=section(),inStats=false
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
    if(f.placeholder)n.placeholder=f.placeholder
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
    if(kit.start){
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
    info.textContent=issue||'제출 조건을 충족했어요.'
    info.className=issue?'tt-warning':'tt-success'
    jump.hidden=!issue
  }
  // Opens the field behind the first warning, checked in the same order as
  // kit.issue: required, option, another PC's pick, scores, starting choices.
  function firstProblem(){
    const sheet=read(),keys=fields.map(f=>f.key)
    const field=keys.find(k=>kit.rule.required?.includes(k)&&!sheet[k])||
      keys.find(k=>{const o=values(k,sheet);return o&&sheet[k]&&!o.includes(sheet[k])})||
      kit.rule.unique.find(k=>sheet[k]&&other?.[k]===sheet[k])||
      (scores.issue(sheet)?scores.keys.find(k=>!sheet[k])||
        scores.keys.find(k=>scores.keys.some(x=>x!==k&&sheet[x]===sheet[k]))||scores.keys[0]:null)
    let node=field&&inputs[field]
    if(!node&&kit.start){
      const v=kit.start.view(sheet)
      const g=v.groups.find(x=>x.issue)||(v.issue&&v.groups.find(x=>x.key==='spellPrepared'))
      node=g&&s.querySelector('[data-pick="'+g.key+'"]')
    }
    if(!node)return
    for(let d=node.closest('details');d;d=d.parentElement?.closest('details'))d.open=true
    node.focus()
    node.scrollIntoView?.({block:'center'})
  }
  const jump=ui.button(s,'문제 칸으로 이동',firstProblem)
  jump.classList.add('tt-jump')
  s.append(info)
  info.after(jump)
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

// version-ui.js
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

// scenario-ui.js
export const scenarioCss=`
.tt-table .tt-choose-doc{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px}
.tt-table .tt-choose-doc button{margin:0;flex:1 0 auto}
.tt-table .tt-story-head{display:flex;align-items:end;gap:8px}
.tt-table .tt-story-head label{flex:1;margin:0}
.tt-table .tt-story .tt-line{border-top:1px solid #41574e;margin-top:13px;padding-top:9px}
.tt-table .tt-story .tt-caption{display:flex;justify-content:space-between;align-items:center;gap:6px}
.tt-table .tt-caption .tt-check{background:transparent;padding:2px;margin:0}
.tt-table .tt-story .tt-caption strong{color:#f4ce89;font-size:14px}
.tt-table .tt-story textarea{min-height:72px}
.tt-table .tt-story textarea:read-only{border-style:dashed;color:#bdccbf}
.tt-table .tt-story .tt-lead{font-size:14px;padding:9px 12px;border-left:2px solid #8fba99;background:#162e26;margin:10px 0}
.tt-table .tt-story .tt-gm{padding:12px;border:1px solid #796545;border-radius:9px;background:#242d24}
.tt-table .tt-story .tt-gm textarea{min-height:145px}
.tt-table .tt-story .tt-fallen{margin:10px 0;padding:10px 12px;border:1px solid #8a5a4e;border-radius:9px;background:#2d2624}
.tt-table .tt-story .tt-fallen h4{margin:0 0 4px;color:#f39a8a}
.tt-table .tt-story .tt-fallen small{display:block}
`

// Public inputs keep just the changed fields across page/room renders. The
// separate GM editor is never collected by a public save or reflection.
export function storyDocument(c,state,side,{el,field,button,send,render,confirm,openPage}){
  const {sessions,scenario}=c.sessions?c:storyView(c)
  // A deleted or started session falls back to the first draft.
  if(state.focus!=='adventure'&&!sessions.some(s=>s.id===state.focus&&s.status==='draft'))state.focus=firstFocus(c)
  const focus=state.focus
  const session=sessions.find(s=>s.id===focus)
  const fields=storyFields(c,focus)
  const box=el('section',null,'tt-story')
  side.append(box)
  const head=el('div',null,'tt-story-head')
  box.append(head)
  const select=field(head,'준비할 범위',focus,[['adventure','모험 전체'],...sessions.filter(s=>s.status==='draft').map(s=>[s.id,s.number+'회차 초안'])])
  select.dataset.focus='story'
  select.onchange=()=>{state.focus=select.value;render()}
  const add=button(head,'회차 추가',()=>send('addSession'))
  const title=focusLabel(c,focus)
  if(c.plan?.premise||c.plan?.opening){
    const lead=el('div',null,'tt-lead')
    lead.append(el('small','캠페인 · 모임 전체 공개'),el('p',c.plan.premise||c.plan.opening))
    box.append(lead)
  }else box.append(el('small','모임 전체에 공개돼요. 첫 장면이나 질문부터 적어 보세요.'))
  // What the last finished session left: its public recap and facts.
  const played=sessions.filter(s=>s.status==='closed')
  const last=played.at(-1)
  if(last){
    const past=el('details',null,'tt-lead')
    past.open=focus!=='adventure'&&!!session
    past.append(el('summary','지난 회차 · '+last.number+'회차'))
    if(last.close?.recap)past.append(el('p',last.close.recap))
    else button(past,'회고 다시 받기',()=>send('recap',{session:last.id})).title='확정한 사실은 이미 남아 있어요. 회고만 다시 정리해요.'
    if(last.play?.facts.length)past.append(el('small','확정된 사실'),el('p',last.play.facts.map(f=>'· '+f.text).join('\n')))
    box.append(past)
  }
  const edits=new Map((state.storyDraft?.changes||[]).map(x=>[x.target,x]))
  const blank=Object.keys(fields).find(t=>t.startsWith('scenario.new.')&&edits.has(t))
  const local={},removers=[]
  let generate,regenerate,starter,waiting=()=>false
  function update(target,value,locked,force=false){
    const f=fields[target],old=edits.get(target)
    const base=old?.base??f.value,wasLocked=old?.wasLocked??f.locked
    if(!force&&JSON.stringify(value)===JSON.stringify(base)&&locked===wasLocked)edits.delete(target)
    else edits.set(target,{target,value,locked,base,wasLocked})
    track()
  }
  function track(){
    if(edits.size)state.storyDraft={focus,changes:[...edits.values()]}
    else delete state.storyDraft
    sync()
  }
  function checkRow(parent,name,checked){
    const row=el('label',null,'tt-check'),check=el('input')
    check.type='checkbox';check.checked=checked
    row.append(check,el('span',name))
    parent.append(row)
    return check
  }
  function input(parent,target,label,hint,remove){
    const f=fields[target],edit=edits.get(target)
    const line=el('div',null,'tt-line'),bar=el('div',null,'tt-caption')
    bar.append(el('strong',label))
    const locked=checkRow(bar,'고정',edit?.locked??f.locked)
    locked.setAttribute('aria-label',label+' 고정')
    const n=el('textarea')
    n.setAttribute('aria-label',label)
    n.value=edit?.value??f.value
    n.dataset.story=target
    n.placeholder=hint;n.maxLength=1200;n.rows=2
    n.readOnly=f.locked
    const change=()=>update(target,n.value,locked.checked)
    n.oninput=change;locked.onchange=change
    line.append(bar,n)
    if(f.locked)line.append(el('small','먼저 고정을 풀고 저장하면 수정할 수 있어요.'))
    if(f.check)line.append(el('small','다시 확인 · '+f.check+' 고쳐 저장하면 표시가 사라져요.','tt-warning'))
    if(remove)removers.push(confirm(line,'지우기','연결한 회차에서도 빠져요. 되돌릴 수 없어요.',remove))
    parent.append(line)
  }

  if(session){
    const prefix='session.'+focus+'.'
    input(box,prefix+'opening','첫 장면',c.plan?.opening||'지금 PC들 눈앞에 무엇이 보이나요?')
    input(box,prefix+'firstQuestion','첫 질문','이 자리에서 누구에게 무엇을 물어볼까요?')
    const material=el('div',null,'tt-line')
    box.append(material)
    material.append(el('h4','챙겨 갈 재료'))
    if(!scenario.parts.length){
      material.append(el('small','모험 전체에서 인물이나 단서를 적어 두면 여기서 골라 쓸 수 있어요.'))
    }else{
      // Linked material is read as it is now; play start (stage 2) keeps the
      // text a session actually used.
      const t=prefix+'materials',f=fields[t],edit=edits.get(t)
      const list=edit?.value??f.value
      const checks=[]
      for(const part of scenario.parts){
        const n=checkRow(material,partKinds[part.kind]+' · '+part.text,list.includes(part.id))
        n.value=part.id;n.disabled=f.locked
        checks.push(n)
      }
      const change=()=>update(t,checks.filter(n=>n.checked).map(n=>n.value),f.locked)
      for(const n of checks)n.onchange=change
    }
    box.append(el('small',c.approved?'내 PC · '+c.approved.name:'시트 승인 전에도 회차를 준비할 수 있어요.'))
    // Starting freezes today's sheets, rule and manuscript for this session.
    const live=sessions.find(s=>s.status==='live')
    // Who joins is decided now, at the start, for this session only.
    let join
    if(c.player&&c.friend){
      const row=el('label',null,'tt-check');join=el('input');join.type='checkbox';join.checked=true;join.dataset.seat='friend'
      row.append(join,el('span',c.player.name+'의 PC '+c.friend.name+'도 이번 회차에 참여'));box.append(row)
    }
    // A fallen PC in this session needs a choice first; the server checks too.
    const fell=live?[]:fallenPcs(c)
    const cards=fell.map(x=>{
      const card=el('div',null,'tt-fallen')
      card.dataset.seat=x.seat
      card.append(el('h4',x.name+' · 지난 회차에 쓰러졌어요'),el('small','다음 회차를 어떻게 시작할지 골라 주세요. 시작하기 전까지 바꿀 수 있어요.'))
      const row=el('div',null,'tt-row')
      card.append(row)
      for(const [after,label] of [['rescue','구조됨'],['new','새 PC로 교체']]){
        const on=x.after===after
        const b=button(row,(on?'✓ ':'')+label,()=>{if(!on)send('afterFall',{seat:x.seat,after})})
        b.classList.toggle('on',on)
        b.setAttribute('aria-pressed',String(on))
      }
      if(x.after==='rescue')card.append(el('small','같은 PC가 HP 1로 시작해요. 레벨·경험치·소지품은 그대로예요. 구조된 이야기는 '+c.gm.name+'가 첫 장면에 넣어요.'))
      if(x.after==='new'){
        const mine=x.seat==='me'
        card.append(el('small',(mine?'내 시트를 새로 써서 GM 승인을 받으면':'친구 PC를 다시 받거나 보관한 판을 고르면')+' 레벨 1, 새 HP와 소지품으로 시작해요. 이름과 직업이 같아도 새 PC예요. 그때 '+x.name+'의 레벨과 수치는 사라져요.'))
        button(card,mine?'내 시트 열기':'친구 PC 열기',()=>openPage(mine?'내 시트':'친구 PC'),true)
      }
      box.append(card)
      return [x,card]
    })
    const joins=x=>x.seat==='me'||!!join?.checked
    waiting=()=>cards.some(([x])=>joins(x)&&x.after!=='rescue')
    if(join)join.onchange=()=>{for(const [x,card] of cards)card.hidden=!joins(x);sync()}
    starter=confirm(box,session.number+'회차 시작','지금의 승인 시트·룰·원고로 이 회차를 고정하고 플레이를 시작해요.',()=>send('startSession',{focus,friend:join?join.checked:false}))
    starter.classList.add('on')
    const recheck=Object.values(fields).filter(f=>f.check).length
    if(recheck)box.append(el('small','다시 확인할 곳이 '+recheck+'개 남아 있어요. 그대로 시작할 수도 있어요.','tt-warning'))
    if(!c.approved||live)box.append(el('small',live?focusLabel(c,live.id)+'이 진행 중이에요. 마친 뒤 시작할 수 있어요.':'GM 승인을 받은 내 시트가 있어야 시작할 수 있어요.'))
    if(sessions.indexOf(session)>0)removers.push(confirm(box,'이 회차 지우기','첫 장면·첫 질문·GM 원고가 함께 지워져요. 되돌릴 수 없어요.',()=>send('deleteSession',{focus})))
  }else{
    box.append(el('small','공개 원고를 부분별로 작성해요. 열린 질문은 답을 정하지 않고 남겨 두세요.'))
    for(const p of scenario.parts)input(box,'scenario.'+p.id,fields['scenario.'+p.id].label,'모험에 쓸 공개 재료',
      p.locked?null:()=>send('deletePart',{part:p.id}))
    const entry=el('div',null,'tt-line')
    box.append(entry)
    const kind=field(entry,'새 재료',blank?.slice('scenario.new.'.length)||'intro',Object.entries(partKinds))
    kind.dataset.kind='part'
    const target=()=> 'scenario.new.'+kind.value
    const text=field(entry,'내용',edits.get(target())?.value||'',null,true)
    text.placeholder='같은 막배가 두 번 나루에 닿았다.'
    text.maxLength=1200;text.dataset.part='new'
    let key=target()
    const change=()=>{
      edits.delete(key);key=target()
      update(key,text.value,false)
    }
    kind.onchange=text.oninput=change
  }
  const status=el('small',null,'tt-review-note')
  const actions=el('div',null,'tt-actions')
  box.append(status,actions)
  const save=button(actions,'원고 저장',()=>send('editStory',state.storyDraft),true)
  const discard=button(actions,'원고 편집 취소',()=>{delete state.storyDraft;render()})

  const drawer=el('div',null,'tt-line tt-gm')
  const ready=session?session.gmReady:scenario.gmReady
  drawer.append(el('h4','GM 원고 · '+(ready?'준비됨':'비공개')))
  box.append(drawer)
  const notes=state.notes??=new Map()
  const note=notes.get(focus)
  if(note){
    const n=field(drawer,title+' · 편집자만 열람',note.text,null,true)
    n.maxLength=3000;n.dataset.gm='note'
    n.placeholder='숨은 이유, 상황이 달라질 조건과 가능한 반응'
    const write=button(drawer,'GM 원고 저장',()=>send('saveGmNote',{focus,noteRev:note.rev,text:n.value}),true)
    n.oninput=()=>{note.text=n.value;write.disabled=!n.value.trim()}
    n.oninput()
    const close=()=>{notes.delete(focus);render()}
    confirm(drawer,'원고 닫기','저장하지 않은 비공개 편집은 사라져요.',close)
  }else{
    drawer.append(el('small','내용을 열면 반전을 알 수 있어요. PC와 준비방 대화에는 공개되지 않아요.'))
    if(ready){
      button(drawer,'내용 보기',()=>send('readGmNote',{focus}))
      regenerate=confirm(drawer,'다시 맡기기','지금 GM 원고를 보지 않고 새 원고로 바꿔요. 이전 원고는 남지 않아요.',()=>send('gmPrep',{focus,again:true}))
    }else{
      generate=button(drawer,'GM에게 빈칸 맡기기',()=>send('gmPrep',{focus}))
      button(drawer,'직접 쓰기',()=>{notes.set(focus,{rev:0,text:''});render()})
      drawer.append(el('small','저장한 자료와 모험 전체의 GM 원고를 참고해요. 최대 2회 호출.'))
    }
  }
  function sync(){
    const dirty=!!state.storyDraft
    select.disabled=add.disabled=dirty
    save.disabled=!dirty;discard.hidden=!dirty
    status.textContent=dirty?'다른 회차로 가거나 대화를 반영하기 전에 원고를 저장하거나 취소해 주세요.':''
    for(const n of [generate,regenerate,...removers])if(n)n.disabled=dirty||!!state.planDraft
    if(starter)starter.disabled=dirty||!c.approved||waiting()||sessions.some(s=>s.status==='live')
    local.update?.()
  }
  sync()
  return local
}

// play-ui.js
export const playCss=`
.tt-table .tt-play-table p{background:transparent;border:1px dashed #6f8f80;color:#cfe0d4;font-size:14px}
.tt-table .tt-play-roll p{background:#3a3424;border-left:3px solid #efce8e;color:#f7e6bf;font-variant-numeric:tabular-nums}
.tt-table .tt-play-note{display:block;margin-top:4px;padding:3px 8px;border:1px dashed #6f8f80;border-radius:6px;color:#cfe0d4}
.tt-table .tt-play-state{display:flex;flex-direction:column;gap:6px}
.tt-table .tt-play-state .tt-play-wait{color:#f4ce89;font-weight:600}
.tt-table .tt-questions{display:flex;flex-direction:column;gap:4px}
.tt-table .tt-questions button{text-align:left;margin:0}
.tt-table .tt-facts li{margin:2px 0}
.tt-table .tt-play-change p{background:#2a3430;border-left:3px solid #8fc7a6;color:#d8efe0}
.tt-table .tt-pc-card{padding:8px 10px;border:1px solid #4f6d60;border-radius:10px;background:#1f302a;display:flex;flex-direction:column;gap:4px}
.tt-table .tt-pc-card h4{margin:0;color:#f4ce89}
.tt-table .tt-foe-card{border-color:#7d5a4a;background:#2b2826}
.tt-table .tt-foe-card h4{color:#f0b59e;overflow-wrap:anywhere}
.tt-table .tt-hp{height:8px;border-radius:4px;background:#3b2a2a;overflow:hidden}
.tt-table .tt-hp span{display:block;height:100%;background:#d9785f}
.tt-table .tt-hp.ok span{background:#7fbf8f}
.tt-table .tt-pc-card .tt-chips{display:flex;flex-wrap:wrap;gap:4px}
.tt-table .tt-pc-card .tt-chip{padding:1px 6px;border-radius:8px;background:#5b3434;color:#f3d6d0;font-size:12px}
.tt-table .tt-pc-card .tt-down{color:#f39a8a;font-weight:600}
.tt-table .tt-fall-note{margin:0 0 8px;padding:8px 10px;border-left:3px solid #f39a8a;background:#2d2624;border-radius:6px}
.tt-table .tt-pc-card ul{margin:0;padding-left:16px;font-size:13px}
.tt-table .tt-roll{margin:6px 0;padding:10px 12px;border:1px solid #947244;border-radius:12px;background:radial-gradient(ellipse at top,#2c4a3f,#18302a 85%);color:#ffefce;text-align:center;font-variant-numeric:tabular-nums}
.tt-table .tt-roll>small{display:block;letter-spacing:1px;color:#e8c681}
.tt-table .tt-dice{display:flex;justify-content:center;gap:12px;margin:8px 0}
.tt-table .tt-die{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:9px;background:#fff6e2;color:#2b2112;font-size:22px;font-weight:700;box-shadow:inset 0 -3px 0 #d8c39a,0 2px 4px #0006}
.tt-table .tt-die.rolling{animation:tt-tumble .36s linear infinite alternate}
.tt-table .tt-die.small{width:28px;height:28px;font-size:15px;border-radius:6px}
.tt-table .tt-roll-sum{margin:2px 0;font-size:15px}
.tt-table .tt-roll-tier{display:inline-block;margin-top:4px;padding:2px 12px;border-radius:999px;font-weight:700}
.tt-table .tt-roll.strong .tt-roll-tier{background:#2f6b4a;color:#e6ffe9}
.tt-table .tt-roll.weak .tt-roll-tier{background:#7a5a1f;color:#fff0cc}
.tt-table .tt-roll.miss .tt-roll-tier{background:#6b2f2f;color:#ffe3e3}
.tt-table .tt-roll .tt-hidden{visibility:hidden}
.tt-table .tt-roll.compact{display:flex;align-items:center;gap:8px;flex-wrap:wrap;text-align:left;padding:6px 10px}
.tt-table .tt-roll.compact .tt-dice{margin:0;gap:4px}
.tt-table .tt-roll.compact>small{letter-spacing:0}
.tt-table .tt-judge{padding:10px 12px;border:1px solid #947244;border-radius:12px;background:#22362e}
.tt-table .tt-judge h4{margin:0 0 4px;color:#f4ce89}
.tt-table .tt-judge .tt-terms{margin:6px 0;padding:6px 10px;border-left:3px solid #efce8e;white-space:pre-wrap}
.tt-table .tt-play-dice ol{margin:4px 0;padding-left:22px;font-size:13px;font-variant-numeric:tabular-nums}
.tt-table .tt-play-dice .tt-unused{opacity:.6}
.tt-table .tt-judge ul{margin:6px 0;padding-left:18px}
.tt-table .tt-judge li{margin:2px 0}
@keyframes tt-tumble{0%{transform:rotate(-14deg) translateY(0)}50%{transform:rotate(9deg) translateY(-6px)}100%{transform:rotate(16deg) translateY(0)}}
@media(prefers-reduced-motion:reduce){.tt-table .tt-die.rolling{animation:none}}
`

// An engine roll is shown in steps before anything after it: the dice
// tumble (2.4s), land, add up, then the result stays on screen for 2s.
// Only then does the GM's reaction appear, even if it arrived during the
// show. Reduced motion keeps the same pace: the faces change without
// shaking.
const rollSteps=[2400,3300,4300,6300]
const rollFx=new Map()
function rollShow(s,state,render){
  const rolls=s.play.feed.filter(m=>m.roll)
  let fx=rollFx.get(s.id)
  if(!fx){fx={seen:new Set(rolls.map(m=>m.id)),now:null};rollFx.set(s.id,fx)}
  const fresh=rolls.find(m=>!fx.seen.has(m.id))
  if(fresh&&!fx.now){
    fx.seen.add(fresh.id)
    const steps=rollSteps
    fx.now={id:fresh.id,step:0}
    const shuffle=setInterval(()=>{
      for(const n of globalThis.document?.querySelectorAll?.('.tt-roll .tt-die.rolling')||[])n.textContent=String(1+Math.floor(Math.random()*6))
    },110)
    steps.forEach((ms,i)=>setTimeout(()=>{
      if(fx.now?.id!==fresh.id)return
      if(i===0)clearInterval(shuffle)
      if(i===steps.length-1)fx.now=null
      else fx.now.step=i+1
      render()
    },ms))
  }
  return fx.now
}
const rollSigned=n=>n<0?' − '+(-n):' + '+n
function rollCard(el,r,step,compact){
  const box=el('div',null,'tt-roll '+(step>=3||compact?r.tier:'')+(compact?' compact':''))
  box.append(el('small',(compact?'':'엔진 판정 · ')+(r.pc?r.pc+' · ':'')+r.label+' · '+r.statLabel+(r.mod<0?' '+r.mod:' +'+r.mod)+(r.bonus?' · 보너스 +'+r.bonus:'')))
  const dice=el('div',null,'tt-dice')
  for(const d of r.dice)dice.append(el('span',step>=1||compact?String(d):'?','tt-die'+(compact?' small':step<1?' rolling':'')))
  box.append(dice)
  const sum=el('span',r.dice.join(' + ')+rollSigned(r.mod)+(r.bonus?' + '+r.bonus:'')+' = '+r.total,'tt-roll-sum'+(step<2&&!compact?' tt-hidden':''))
  const tier=el('strong',r.result,'tt-roll-tier'+(step<3&&!compact?' tt-hidden':''))
  if(compact)box.append(sum,tier)
  else box.append(el('div',null),sum,el('div',null),tier)
  if(r.damage){
    const dmg=el(compact?'span':'p','피해 '+r.damage.die+' → '+r.damage.roll,step<3&&!compact?'tt-hidden':'')
    box.append(dmg)
  }
  return box
}

// The session table: the same room layout, with the play record in the
// middle and what the table waits for on the right.
export function playDesk(c,kit,s,state,cols,main,side,{el,button,field,send,render,confirm,busy=()=>false}){
  const {play}=s
  const title=focusLabel(c,s.id)
  const pcs=Object.fromEntries(play.pcs.map(p=>[p.seat,p]))
  const down=seat=>!!play.state?.[seat]?.down
  const names={gm:c.gm.name,me:(pcs.me?.sheet.name||c.me.name),friend:pcs.friend?.sheet.name||c.player?.name,table:'테이블'}
  const rail=el('div',null,'tt-rail'),tabs=el('div',null,'tt-mobile-tabs')
  cols.classList.add('tt-desk')
  cols.prepend(rail)
  function pane(doc){
    state.playSide=doc
    cols.classList.toggle('tt-document',!!doc)
    for(const [i,b] of [...tabs.children].entries())b.classList.toggle('on',!!i===!!doc)
  }
  rail.append(el('strong',title+' 진행 중'),el('small',play.rule))
  button(rail,'준비 대화 보기',()=>{state.prep=true;render()}).title='진행 위치는 그대로예요. 다음 회차 원고를 고칠 수 있어요.'
  button(tabs,'진행',()=>pane(false))
  button(tabs,play.action?'판정':'상황·시트',()=>pane(true))
  pane(state.playSide)
  rail.append(tabs)

  const show=rollShow(s,state,render)
  const chat=el('section',null,'tt-chat'),head=el('div',null,'tt-room-head')
  head.append(el('span',title,'tt-badge'),el('h3','플레이'),el('small',[names.gm+' · GM',names.me,...(pcs.friend?[names.friend]:[])].join(' · ')))
  const feed=el('div',null,'tt-feed')
  feed.setAttribute('role','log')
  for(const m of play.feed){
    const table=m.role==='table'
    const line=el('div',null,'tt-message'+(m.role==='me'?' tt-mine':'')+(m.table?' tt-play-table':'')+(table&&!m.roll?' tt-play-roll':''))
    if(m.change)line.classList.add('tt-play-change')
    line.append(el('small',table?(m.action?'테이블 · 판정':m.change?'테이블 · 엔진':'테이블'):names[m.role]+(m.table?' · 테이블 이야기':'')))
    if(m.roll)line.append(rollCard(el,m.roll,show?.id===m.id?show.step:3,show?.id!==m.id))
    else line.append(el('p',m.text))
    if(m.note)line.append(el('small','테이블 메모 · '+m.note,'tt-play-note'))
    feed.append(line)
    // Nothing after a roll shows until its result is on the table.
    if(show?.id===m.id)break
  }
  // While the GM's answer is on its way, say so in the record.
  if(!show&&busy()&&play.wait==='gm'){
    const line=el('div',null,'tt-pending')
    line.append(el('span',null,'tt-spin'),el('span',names.gm+' · 진행 중'))
    feed.append(line)
  }
  if(play.canRedo&&!show){
    const tools=el('div',null,'tt-message-tools')
    button(tools,'다시 받기',()=>send('playGm',{session:s.id,again:true})).title='마지막 GM 말만 새로 받아요. 굴린 주사위와 고른 질문은 그대로예요.'
    feed.lastElementChild?.append(tools)
  }
  const compose=el('div',null,'tt-compose')
  const local=state.playText??=''
  const a=play.action
  if(show){
    compose.append(el('small','테이블 엔진이 주사위를 굴리는 중이에요. 결과가 나오면 '+names.gm+'가 이어서 답해요.'))
  }else if(play.paused){
    compose.append(el('small','잠시 중단한 회차예요. 차례와 남은 선택은 그대로 저장돼 있어요.'))
    button(compose,'이어서 하기',()=>send('resumeSession',{session:s.id}),true)
  }else if(play.wait==='gm'&&busy()){
    compose.append(el('small',names.gm+'가 이어서 답하는 중이에요.'))
  }else if(play.wait==='gm'){
    compose.append(el('small',names.gm+'의 응답을 기다리고 있어요. 실패했다면 다시 받을 수 있어요.'))
    button(compose,'GM 응답 받기',()=>send('playGm',{session:s.id}),true)
  }else if(a&&['roll','pick','choose','deal'].includes(a.stage)){
    // The judgment card: what the GM asked for and what each band means.
    const card=el('div',null,'tt-judge')
    const sign=a.mod<0?String(a.mod):'+'+a.mod
    const forFriend=a.who==='friend'
    card.append(el('h4','판정 요청 · '+(forFriend?names.friend+' · ':'')+a.label+' · '+a.statLabel+' '+sign),el('small',names.gm+' · '+a.reason))
    const aim=a.target&&(play.foes||[]).find(f=>f.id===a.target.id)
    if(aim)card.append(el('p','대상 · '+aim.name+' · HP '+aim.hp+' / '+aim.maxHp+' · 장갑 '+aim.armor,'tt-aim'))
    // The friend's PC rolls with its own sheet; the table presses the button and picks with them.
    if(forFriend)card.append(el('p',names.friend+'의 판정이에요. '+(a.stage==='roll'?names.friend+'의 능력치로 테이블이 굴려요.':a.stage==='deal'?'거래에는 '+names.friend+'가 직접 답해요.':'남은 질문은 '+names.friend+'와 함께 골라요.')))
    if(a.stage==='roll'){
      const bands=el('ul')
      bands.append(el('li','10+ · '+(a.bands?.strong||'완전한 성공')),el('li','7~9 · '+(a.bands?.weak||'부분 성공')),
        el('li','6 이하 · '+(a.bands?.miss||names.gm+'가 상황을 움직여요')+' · 경험치 1'))
      if(a.bands?.damage)bands.append(el('li','맞히면 피해 '+a.bands.damage+'도 테이블이 굴려'+(aim?' 적의 HP에서 빼요.':'요.')))
      card.append(bands)
      const forward=play.effects.find(e=>e.seat===a.who)
      let use
      if(forward){
        const row=el('label',null,'tt-check');use=el('input');use.type='checkbox'
        row.append(use,el('span','보너스 +1 쓰기 · '+forward.text));card.append(row)
      }
      button(card,'2d6 굴리기',()=>send('playRoll',{session:s.id,forward:!!use?.checked}),true).title='테이블 엔진이 서버에서 한 번만 굴려 저장해요.'
    }else if(a.stage==='pick'){
      card.append(el('p',a.dice.join(' + ')+rollSigned(a.mod)+(a.bonus?' + '+a.bonus:'')+' = '+a.total+' · 부분 성공'+(a.damage?' · 피해 '+a.damage.die+' → '+a.damage.roll:'')),
        el('small','명중했어요. 치를 대가를 하나 고르면 테이블이 피해를 계산하고 '+names.gm+'가 묘사해요.'))
      const list=el('div',null,'tt-questions')
      for(const x of a.prices)button(list,x.label+' · '+x.text,()=>send('playPick',{session:s.id,price:x.id}))
      card.append(list)
    }else if(a.stage==='deal'){
      // Death's terms stay on the card while the table talks them over.
      card.append(el('p',a.terms,'tt-terms'),el('small','받아들이면 HP 1로 버티고, 거절하면 쓰러져요. 답하기 전까지는 HP 0이에요.'))
      if(forFriend)button(card,names.friend+'에게 물어보기',()=>send('playFriend',{session:s.id}),true).title=c.player.name+'가 받아들일지 거절할지 정해요. 최대 2회 호출.'
      else{
        confirm(card,'거래 받아들이기','조건을 치르고 HP 1로 돌아와요. 되돌릴 수 없어요.',()=>send('playDeal',{session:s.id,accept:true}))
        confirm(card,'거래 거절하기','조건을 물리치고 쓰러져요. 되돌릴 수 없어요.',()=>send('playDeal',{session:s.id,accept:false}))
      }
    }else{
      card.append(el('p',a.dice.join(' + ')+rollSigned(a.mod)+(a.bonus?' + '+a.bonus:'')+' = '+a.total+' · 질문 '+(a.asks-a.asked.length)+'개 남음'))
      const list=el('div',null,'tt-questions')
      for(const [i,q] of a.questions.entries())if(!a.asked.includes(i))button(list,q,()=>send('playChoose',{session:s.id,question:i}))
      card.append(list)
      confirm(card,'질문 그만하기','남은 질문을 쓰지 않고 판정을 끝내요.',()=>send('playChoose',{session:s.id,question:null}))
    }
    compose.append(card)
    const foot=el('div',null,'tt-reflect')
    const table=el('textarea',null,'tt-text')
    table.rows=1;table.maxLength=1000;table.value=local
    table.placeholder='판정 중 테이블 이야기 (플레이 밖 질문이나 이의)'
    const send2=button(foot,'테이블 이야기',()=>{if(table.value.trim())send('playSay',{session:s.id,text:table.value,table:true})})
    table.oninput=()=>{state.playText=table.value;send2.disabled=!table.value.trim()}
    table.oninput()
    foot.prepend(table)
    button(foot,'잠시 중단',()=>send('pauseSession',{session:s.id})).title='차례와 남은 선택을 저장해 둬요. 준비방은 계속 쓸 수 있어요.'
    compose.append(foot)
  }else{
    // A fallen PC neither speaks nor acts; its player still talks at the table.
    const alone=down('me')&&(!pcs.friend||down('friend'))
    if(down('me'))compose.append(el('p',alone?(pcs.friend?'두 PC가 모두 쓰러졌어요.':names.me+' · 쓰러졌어요.')+' 회차를 마치면, 다음 회차를 시작할 때 구조와 새 PC 중에서 고를 수 있어요.':
      names.me+' · 쓰러져서 말하거나 행동할 수 없어요. '+names.friend+'에게 차례를 넘겨 이어 가거나 회차를 마칠 수 있어요.','tt-fall-note'))
    const input=el('textarea',null,'tt-text')
    input.rows=2;input.maxLength=1000;input.value=local
    input.setAttribute('aria-label','내 PC의 말과 행동')
    input.placeholder=down('me')?'테이블 이야기 (플레이 밖 질문이나 이의)':names.me+'의 말이나 행동   ·   Shift + Enter로 줄바꿈'
    const actions=el('div',null,'tt-chat-actions')
    const say=button(actions,'말하기',()=>{if(input.value.trim())send('playSay',{session:s.id,text:input.value})},true)
    const table=button(actions,'테이블 이야기',()=>{if(input.value.trim())send('playSay',{session:s.id,text:input.value,table:true})})
    table.title='플레이 밖의 질문이나 이의예요. 판정이나 질문을 쓰지 않아요.'
    input.oninput=()=>{state.playText=input.value;say.disabled=down('me')||!input.value.trim();table.disabled=!input.value.trim()}
    input.oninput()
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();(down('me')?table:say).click()}}
    actions.prepend(input)
    compose.append(actions)
    const foot=el('div',null,'tt-reflect')
    if(pcs.friend&&!a&&!down('friend')){
      button(foot,names.friend+'에게 차례 넘기기',()=>send('playFriend',{session:s.id}),down('me')).title=c.player.name+'가 자기 PC의 행동 하나를 정해요. 최대 2회 호출.'
    }
    button(foot,'잠시 중단',()=>send('pauseSession',{session:s.id})).title='차례와 남은 선택을 저장해 둬요. 준비방은 계속 쓸 수 있어요.'
    if(!a){
      // End-of-session questions: each yes is 1 XP for my PC.
      const end=el('details',null,'tt-play-end')
      end.append(el('summary','회차 마치기'))
      end.open=alone
      // 0 HP by hand is not 마지막 숨 lost, but the session cannot end standing.
      const zero=['me','friend'].filter(seat=>play.state?.[seat]?.hp===0&&!down(seat)).map(seat=>names[seat])
      if(zero.length)end.append(el('small',zero.join(', ')+' · HP가 0이에요. 이대로 마치면 쓰러진 것으로 남아, 다음 회차 전에 구조와 새 PC 중에서 골라야 해요. 계속 쓰려면 먼저 HP를 올려 주세요.','tt-warning'))
      const checks=play.endQuestions.map(q=>{
        const row=el('label',null,'tt-check'),box=el('input')
        box.type='checkbox';row.append(box,el('span',q));end.append(row)
        return box
      })
      if(checks.length)end.append(el('small','‘예’마다 경험치 1. 친구 PC는 이 회차의 기록에만 남아요.'))
      confirm(end,'이 회차 마치기','확정한 사실과 경험치를 남기고 이 회차를 끝내요. 다시 열 수 없어요.',
        ()=>send('closeSession',{session:s.id,endQuestions:checks.map(b=>b.checked)}))
      foot.append(end)
    }
    compose.append(foot)
  }
  chat.append(head,feed,compose)
  main.append(chat)
  feed.scrollTop=feed.scrollHeight

  // A friend's roll arrives with all that came of it. The numbers beside the
  // record stay as they were until the dice have landed.
  if(!show)state.settled={id:s.id,state:play.state,xp:play.xp,facts:play.facts,effects:play.effects,foes:play.foes}
  const seen=show&&state.settled?.id===s.id?{...play,...state.settled}:play
  const box=el('section',null,'tt-play-state')
  side.append(box)
  box.append(el('h3','지금 테이블'))
  const waiting=show?'테이블 · 판정 굴림':play.wait==='gm'?names.gm+' · 응답 차례':a?.stage==='roll'?names.me+' · 판정 굴림 차례':a?.stage==='pick'?names.me+' · 대가를 고를 차례':a?.stage==='choose'?names.me+' · 질문을 고를 차례':a?.stage==='deal'?names[a.who]+' · 거래에 답할 차례':!down('me')?names.me+' · 말하거나 행동할 차례':pcs.friend&&!down('friend')?names.friend+'에게 차례를 넘길 차례':'회차를 마칠 차례'
  box.append(el('p',waiting,'tt-play-wait'))
  if(a){
    const sign=a.mod<0?String(a.mod):'+'+a.mod
    box.append(el('h4',a.label+' · '+a.statLabel+' '+sign),el('small','발동 이유 · '+a.reason))
    const tier={strong:'완전한 성공',weak:'부분 성공',miss:'실패 · 경험치 1'}[a.tier]
    if(a.dice&&!show)box.append(el('p',a.dice.join(' + ')+rollSigned(a.mod)+(a.bonus?' + '+a.bonus:'')+' = '+a.total+' · '+
      (a.asks?'질문 '+(a.asks-a.asked.length)+'개 남음':tier)+(a.damage?' · 피해 '+a.damage.die+' → '+a.damage.roll:'')))
    if(['roll','pick','choose','deal'].includes(a.stage))box.append(el('small','판정 카드는 진행 칸 아래에 있어요.'))
  }
  if(seen.facts.length){
    box.append(el('h4','확정된 사실'))
    const ul=el('ul',null,'tt-facts')
    for(const f of seen.facts)ul.append(el('li',f.text))
    box.append(ul)
  }
  if(seen.effects.length&&!a)box.append(el('small','남은 보너스 · '+seen.effects.map(e=>names[e.seat]+' '+e.text).join(', ')))
  // Corrections keep the dice: fix a modifier or void a move, with a reason.
  const fixable=[...play.actions,...(a?.stage==='choose'?[a]:[])]
  if(fixable.length&&play.wait==='me'&&!play.paused&&!show){
    const d=el('details',null,'tt-play-fix')
    d.open=!!state.fixing
    d.ontoggle=()=>{state.fixing=d.open}
    d.append(el('summary','판정 정정'))
    const pick=field(d,'정정할 판정',fixable.at(-1).id,fixable.slice().reverse().map(x=>[x.id,x.label+' · '+x.total+(x.statLabel?' ('+x.statLabel+' '+(x.mod<0?x.mod:'+'+x.mod)+')':'')]))
    const kind=field(d,'정정 내용','mod',[['mod','수정치 고치기 · 주사위는 그대로'],['void','판정 취소 · 없던 일로']])
    const mod=field(d,'고친 수정치',String(fixable.at(-1).mod),[-3,-2,-1,0,1,2,3,4].map(v=>[String(v),v<0?String(v):'+'+v]))
    const why=field(d,'이유',state.fixWhy||'',null,true)
    why.maxLength=300
    why.oninput=()=>{state.fixWhy=why.value}
    kind.onchange=()=>{mod.disabled=kind.value==='void'}
    button(d,'정정 남기기',()=>send('playCorrect',{session:s.id,action:pick.value,kind:kind.value,mod:Number(mod.value),reason:why.value}))
    d.append(el('small','결과는 테이블 기록에 이유와 함께 남고 GM에게도 전해져요. 다시 굴리지 않아요.'))
    box.append(d)
  }
  if(!show)diceNote(play,box,el)
  const xp=Object.entries(seen.xp||{})
  if(xp.length)box.append(el('small','경험치 · '+xp.map(([seat,n])=>names[seat]+' '+n).join(', ')))
  pcStatePanel(seen,names,box,{el,field,button,send,state,s,open:play.wait==='me'&&!play.paused&&!(a&&['roll','pick','choose','deal','answer','result','miss'].includes(a.stage))&&!show})
  for(const pc of play.pcs){
    const d=el('details')
    d.append(el('summary',(pc.sheet.name||'PC')+' · '+pc.player+(pc.growth?' · 레벨 '+pc.growth.level:'')))
    for(const adv of pc.growth?.advances||[])d.append(el('small','레벨 '+adv.level+' · '+kit.labels[adv.stat]+' +1 · '+adv.move))
    for(const f of kit.shared)if(pc.sheet[f.key])d.append(el('small',f.label),el('p',pc.sheet[f.key]))
    const mods=Object.entries(pc.mods||{}).filter(([,v])=>v!=null)
    if(mods.length)d.append(el('small','수정치'),el('p',mods.map(([k,v])=>kit.labels[k]+' '+(v<0?v:'+'+v)).join(' · ')))
    box.append(d)
  }
  box.append(el('small','시작할 때의 시트예요. 그 뒤 고친 시트는 다음 회차에 쓰여요.'))
}

// The dice prepared for the last reply, spent or not, so the table can see
// that a roll was neither skipped nor swapped. Shown after the turn only.
function diceNote(play,box,el){
  if(!play.dice?.rows.length)return
  const d=el('details',null,'tt-play-dice'),{rows,log}=play.dice
  d.append(el('summary','미리 굴린 주사위 · '+rows.length+'칸 중 '+new Set(log.map(x=>x.slot)).size+'칸 씀'))
  const list=el('ol')
  for(const [i,row] of rows.entries()){
    const used=log.filter(x=>x.slot===i),face=k=>k==='2d6'?row[k].join(' + '):row[k]
    list.append(el('li',used.length?used.map(x=>x.formula+' → '+face(x.formula)+' · '+x.label).join(' / '):'쓰지 않음 · '+Object.keys(row).map(k=>k+' '+face(k)).join(', '),used.length?'':'tt-unused'))
  }
  d.append(list,el('small','친구 PC의 판정과 PC가 받는 피해에 앞 칸부터 써요. 내 판정은 여기서 쓰지 않아요. 다음 행동 때 새로 굴려요.'))
  box.append(d)
}

// The sheet values the engine keeps, always in view: HP, armor, damage,
// coin, load, consumables and debilities. Changing one by hand is logged.
function pcStatePanel(play,names,box,{el,field,button,send,state,s,open}){
  const st=play.state||{}
  const seats=play.pcs.map(p=>p.seat).filter(seat=>st[seat])
  if(!seats.length)return
  for(const seat of seats){
    const x=st[seat],pc=play.pcs.find(p=>p.seat===seat)
    const card=el('div',null,'tt-pc-card')
    card.append(el('h4',names[seat]+' · '+pc.player))
    const bar=el('div',null,'tt-hp'+(x.hp*2>x.maxHp?' ok':'')),fill=el('span')
    fill.style.width=Math.round(100*x.hp/Math.max(1,x.maxHp))+'%'
    bar.append(fill)
    bar.setAttribute('role','meter');bar.setAttribute('aria-label','HP '+x.hp+' / '+x.maxHp)
    card.append(el('strong','HP '+x.hp+' / '+x.maxHp),bar)
    if(x.down)card.append(el('small','마지막 숨에 실패해 쓰러졌어요.','tt-down'))
    card.append(el('small','장갑 '+x.armor+(pc.damage?' · 피해 '+pc.damage:'')+' · 소지금 '+x.coin+'닢 · 짐 '+x.weight+' / '+x.load))
    if(x.debilities.length){
      const chips=el('div',null,'tt-chips')
      for(const id of x.debilities){const d=play.debilities.find(d=>d.id===id);if(d)chips.append(el('span',d.label+' −1','tt-chip'))}
      card.append(chips)
    }
    if(x.items.length){
      const ul=el('ul')
      for(const i of x.items)ul.append(el('li',i.name+' '+i.left+' / '+i.max+i.unit))
      card.append(ul)
    }
    box.append(card)
  }
  foePanel(play,box,el)
  if(!open)return
  // By hand: a purchase, a rest or a fix. The engine logs it as such.
  const d=el('details',null,'tt-play-fix')
  d.open=!!state.adjusting
  d.ontoggle=()=>{state.adjusting=d.open}
  d.append(el('summary','수치 직접 조정'))
  const targets=[...seats.map(seat=>[seat,names[seat]]),...(play.foes||[]).map(f=>[f.id,'적 · '+f.name])]
  const who=field(d,'대상',targets.some(([id])=>id===state.adjustSeat)?state.adjustSeat:seats[0],targets)
  const kind=field(d,'항목',state.adjustKind||'hp',[['hp','HP'],['coin','소지금'],['item','소모품'],['debility','약화']])
  const amount=field(d,'바꿀 양 (예: -3, 5)',state.adjustAmount||'')
  const item=field(d,'소모품','',[])
  // The consumables follow the chosen PC.
  const fillItems=()=>{
    item.replaceChildren()
    for(const i of st[who.value]?.items||[]){const o=el('option',i.name+' '+i.left+'/'+i.max+i.unit);o.value=i.id;item.append(o)}
  }
  fillItems()
  const deb=field(d,'약화',play.debilities[0].id,play.debilities.map(x=>[x.id,x.label]))
  const on=field(d,'약화를','on',[['on','생기게'],['off','풀기']])
  const why=field(d,'이유',state.adjustWhy||'',null,true)
  why.maxLength=200
  const sync=()=>{
    // A foe has only HP to change.
    kind.disabled=!st[who.value]
    if(kind.disabled)kind.value='hp'
    state.adjustSeat=who.value;state.adjustKind=kind.value;state.adjustAmount=amount.value;state.adjustWhy=why.value
    amount.disabled=kind.value==='debility';item.disabled=kind.value!=='item';deb.disabled=on.disabled=kind.value!=='debility'
  }
  who.addEventListener('change',fillItems)
  for(const f of [who,kind,amount,why])f.oninput=f.onchange=sync
  sync()
  button(d,'조정 남기기',()=>send('playAdjust',{session:s.id,seat:who.value,kind:kind.value,
    ...(kind.value==='debility'?{debility:deb.value,on:on.value==='on'}:{amount:Math.trunc(Number(amount.value))}),
    ...(kind.value==='item'?{item:item.value}:{}),reason:why.value}))
  d.append(el('small','기록에 ‘직접 조정’으로 남아요. 주사위는 굴리지 않고 마지막 숨도 열지 않아요.'))
  box.append(d)
}

// Foes the GM named, with the numbers the engine keeps. Those out of the
// fight stay as one short line.
function foePanel(play,box,el){
  const foes=play.foes||[],standing=foes.filter(foeStands),rest=foes.filter(f=>!foeStands(f))
  if(!foes.length)return
  box.append(el('h4','적'))
  for(const f of standing){
    const card=el('div',null,'tt-pc-card tt-foe-card'),bar=el('div',null,'tt-hp'),fill=el('span')
    fill.style.width=Math.round(100*f.hp/f.maxHp)+'%'
    bar.append(fill)
    bar.setAttribute('role','meter');bar.setAttribute('aria-label',f.name+' HP '+f.hp+' / '+f.maxHp)
    card.append(el('h4',f.name),el('strong','HP '+f.hp+' / '+f.maxHp+' · 장갑 '+f.armor),bar)
    box.append(card)
  }
  if(rest.length)box.append(el('small',rest.map(f=>f.name+(f.hp?' · 빠짐':' · 쓰러짐')).join(', '),'tt-foes-out'))
}

// Growth between sessions for my PC: XP from closed sessions and level ups.
// The level-1 sheet stays as approved; each level adds one step here.
export function growthPanel(c,kit,parent,{el,button,field,send,confirm}){
  const g=c.progress&&c.approved&&c.progress.pc===[c.approved.name,c.approved.job].join('|')?c.progress:null
  if(kit.rule.family!=='dw'||!g)return
  const box=el('section',null,'tt-growth')
  parent.append(box)
  const need=levelNeed(g.level)
  box.append(el('h3','성장 · 레벨 '+g.level),el('p','경험치 '+g.xp+' / '+need))
  for(const adv of g.advances)box.append(el('small','레벨 '+adv.level+' · '+kit.labels[adv.stat]+' +1 · '+adv.move))
  if(g.xp<need){box.append(el('small','회차를 마칠 때 실패한 판정과 마무리 질문으로 경험치를 얻어요.'));return}
  if(c.sessions?.some(s=>s.status==='live')){box.append(el('small','진행 중인 회차를 마친 뒤 레벨을 올릴 수 있어요.'));return}
  const stats=kit.scores.keys.filter(k=>Number(c.approved[k])+g.advances.filter(a=>a.stat===k).length<18)
  const stat=field(box,'올릴 능력치',stats[0],stats.map(k=>[k,kit.labels[k]+' '+(Number(c.approved[k])+g.advances.filter(a=>a.stat===k).length)]))
  const move=field(box,'새 고급 액션 (룰북의 2~5레벨 목록에서 골라 적기)','',null,true)
  move.maxLength=300
  confirm(box,'레벨 '+(g.level+1)+'로 올리기','경험치 '+need+'을 쓰고 능력치 +1과 고급 액션을 기록해요. 다음 회차부터 반영돼요.',
    ()=>send('levelUp',{stat:stat.value,move:move.value}))
}

// room-ui.js
// The room sits beside one document view. One
// reflection covers both; the review shows every change and its result.
export function roomDesk(c,kit,state,cols,main,side,read,ui){
  const {el,button,field,send,render,confirm}=ui
  const rooms=roomOptions(c)
  const room=rooms.find(x=>x.id===state.room)||rooms[0]
  const id=state.room=room.id
  const r=c.rooms?.[id]||{messages:[],cursor:0}
  const showPlan=state.doc==='plan',showStory=state.doc==='story'
  if(showStory&&!openFocus(c,state.focus))state.focus=firstFocus(c)
  const focus=showStory?state.focus:undefined
  const pending=r.messages.length-r.cursor
  const pick=r.proposal
  const offset=r.trimmed||0
  const controls=el('div',null,'tt-choose-doc')
  function switchDoc(value){state.doc=value;state.document=true;render()}
  button(controls,'내 시트',()=>switchDoc('sheet'),!showPlan&&!showStory)
  button(controls,'캠페인·룰',()=>switchDoc('plan'),showPlan)
  button(controls,'시나리오',()=>switchDoc('story'),showStory)
  const planState=showStory?storyDocument(c,state,side,ui):showPlan?planDocument(c,kit,state,side,!!pick,ui):null
  side.prepend(controls)
  const names={me:c.me.name,gm:c.gm.name,friend:c.player?.name,helper:'AI 도우미'}
  const local=state.forms[id]??={speaker:room.speakers[0],text:''}
  // Editing a sent message happens only on screen until 보내기 succeeds.
  const editing=local.editing
  if(editing&&(r.messages[editing.index]?.text!==editing.text||editing.index<r.cursor)){
    local.text=editing.saved;delete local.editing
  }
  const rail=el('div',null,'tt-rail'),tabs=el('div',null,'tt-mobile-tabs')
  cols.classList.add('tt-desk')
  cols.prepend(rail)
  function pane(doc){
    state.document=doc
    cols.classList.toggle('tt-document',!!doc)
    for(const [i,b] of [...tabs.children].entries())b.classList.toggle('on',!!i===!!doc)
  }
  rail.append(el('strong','준비 대화'))
  const live=c.sessions?.find(s=>s.status==='live')
  if(live)button(rail,focusLabel(c,live.id)+' 진행으로 돌아가기',()=>{delete state.prep;render()},true)
  const choices=el('div',null,'tt-rooms')
  for(const item of rooms){
    const row=c.rooms?.[item.id]
    const b=button(choices,item.label,()=>{
      state.room=item.id;state.document=false;render()
    },item.id===id)
    if(row?.proposal)b.dataset.hint='검토'
    else if(row?.messages.length>(row?.cursor||0))b.dataset.hint=String(row.messages.length-row.cursor)
  }
  button(tabs,'대화',()=>pane(false))
  button(tabs,pick?'반영 검토':showStory?focusLabel(c,focus)+' 원고':showPlan?'캠페인·룰':'내 시트 · '+c.status,()=>pane(true))
  pane(state.document)
  const meta=el('div',null,'tt-meta')
  meta.append(el('small','연결된 자료'),el('strong','내 시트 v'+c.version+' · 캠페인'),el('p',kit.rule.name))
  if(kit.changes.length)meta.append(el('small','모임 변형'),el('p',kit.changes.join('\n')))
  if(c.rules)meta.append(el('small','제작 조건'),el('p',c.rules))
  if(c.preparation)meta.append(el('small','1회차 준비 기억'),el('p','시트 v'+c.preparation.version+' · '+c.preparation.status))
  rail.append(choices,tabs,meta)
  const chat=el('section',null,'tt-chat'),head=el('div',null,'tt-room-head')
  if(focus)head.append(el('span',focusLabel(c,focus)+' 준비','tt-badge'))
  head.append(el('h3',room.label),el('small',[names.me,...room.speakers.map(role=>names[role])].join(' · ')))
  const feed=el('div',null,'tt-feed')
  feed.setAttribute('role','log')
  feed.setAttribute('aria-label',room.label+' 대화')
  if(r.summary||r.lastApplied?.length){
    const memory=el('details',null,'tt-memory')
    memory.append(el('summary','이 방의 기억 · '+(offset+r.cursor)+'개 반영'))
    if(r.summary)memory.append(el('p',r.summary))
    for(const item of (r.lastApplied||[]).slice(-8))memory.append(el('small','v'+item.version+' · '+item.label),el('p',item.reason))
    feed.append(memory)
  }
  if(offset)feed.append(el('small','오래전에 반영한 대화 '+offset+'개는 기억 요약으로만 남아 있어요.','tt-divider'))
  if(!r.messages.length){
    const empty=el('div',null,'tt-empty')
    empty.append(el('strong','어떤 모험을 해 볼까요?'),
      el('p',id==='helper'?'배경이나 인연, 룰 변형을 의논해 보세요.\n도우미는 캐릭터를 연기하지 않아요.':
        '“이번엔 어떤 캠페인을 해 볼까?”\n이야기 소재, 룰, 내 캐릭터까지 한꺼번에 의논해도 좋아요.'),
      el('small','대화는 이 방에만 남아요. 반영할 때 시트와 캠페인에 어떻게 바뀌는지 먼저 보여 드려요.'))
    feed.append(empty)
  }
  for(const [i,m] of r.messages.entries()){
    if(r.cursor&&i===r.cursor)feed.append(el('small','여기부터 미반영 대화','tt-divider'))
    const line=el('div',null,'tt-message'+(m.role==='me'?' tt-mine':'')+(local.editing&&i>=local.editing.index?' tt-replacing':''))
    line.append(el('small',names[m.role]+(m.preparing?' · '+m.preparing:'')),el('p',m.text))
    feed.append(line)
    if(pick)continue
    const tools=el('div',null,'tt-message-tools')
    line.append(tools)
    const last=i===r.messages.length-1
    if(last&&m.role!=='me'&&i>=r.cursor&&r.messages[i-1]?.role==='me')
      button(tools,'다시 받기',()=>send('regenerate',{room:id,focus})).title='새 답변에 성공하면 바꿔요. 이전 답변은 남아요. 최대 2회 호출.'
    if(last&&i>=r.cursor&&m.alts?.length)button(tools,'다른 답변 '+(m.alts.length+1)+'개 중 넘기기',()=>send('pickAnswer',{room:id,index:i}))
    if(m.role==='me'&&i>=r.cursor&&!local.editing)button(tools,'고쳐 보내기',()=>{
      local.editing={index:i,text:m.text,saved:local.text}
      local.text=m.text
      render()
    }).title='입력창에서 고친 뒤 보내면 이 메시지부터 뒤의 대화를 새 대화로 바꿔요.'
    confirm(tools,'지우기',i<r.cursor?'이미 반영한 내용은 시트와 기억 요약에 그대로 남아요.':'이 메시지만 지워요.',
      ()=>send('deleteMessage',{room:id,index:i}))
  }
  const compose=el('div',null,'tt-compose')
  if(pick){
    compose.append(el('small','반영할 내용을 고르거나 버린 뒤 대화를 이어 갈 수 있어요.'))
    button(compose,'반영 검토하기',()=>{pane(true);side.scrollTop=0},true)
  }else{
    const row=el('div',null,'tt-recipient')
    if(room.speakers.length>1){
      const select=field(row,'답할 사람',local.speaker,room.speakers.map(role=>[role,names[role]+(role==='gm'?' · GM':'')]))
      select.onchange=()=>{local.speaker=select.value}
    }else row.append(el('small',names[local.speaker]+'와 대화'))
    row.append(el('small','최근 '+roomBatch+'개와 이 방의 기억 참고 · 최대 2회 호출'))
    const input=el('textarea',null,'tt-text')
    input.rows=2;input.maxLength=1000
    input.setAttribute('aria-label','보낼 메시지')
    input.placeholder='메시지 쓰기   ·   Shift + Enter로 줄바꿈'
    input.value=local.text
    input.oninput=()=>{local.text=input.value;submit.disabled=!input.value.trim()}
    const actions=el('div',null,'tt-chat-actions')
    const edit=local.editing
    const post=()=>{if(input.value.trim())send('talk',{room:id,focus,speaker:local.speaker,text:input.value,
      ...(edit?{replaceFrom:edit.index,replaceText:edit.text}:{})})}
    const submit=button(actions,'보내기',post,true)
    input.oninput()
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();post()}
    }
    actions.prepend(input)
    if(edit){
      const banner=el('div',null,'tt-editing')
      banner.append(el('small','고쳐 보내는 중 · 이 메시지부터 대화 '+(r.messages.length-edit.index)+'개를 새 대화로 바꿔요. 보내서 답을 받기 전에는 아무것도 지워지지 않아요.'))
      button(banner,'고치기 취소',()=>{local.text=edit.saved;delete local.editing;render()})
      compose.append(banner)
    }
    compose.append(row,actions)
    const foot=el('div',null,'tt-reflect')
    foot.append(el('small','미반영 대화 '+pending+'개'+(pending>roomBatch?' · 앞에서 '+roomBatch+'개씩':'')))
    const trigger=button(foot,'지금까지 대화 반영',()=>send('reflect',{room:id,focus,sheet:kit.visible(read())}))
    // An unsaved campaign edit blocks reflection whichever document is shown.
    const hint=el('small')
    const refresh=()=>{
      trigger.disabled=!pending||!!state.planDraft||!!state.storyDraft
      hint.textContent=state.planDraft?'저장하지 않은 캠페인 편집이 있어요. 캠페인·룰에서 저장하거나 취소해 주세요.':
        state.storyDraft?'시나리오에서 공개 원고를 저장하거나 취소해 주세요.':
        focus?focusLabel(c,focus)+' 공개 원고와 시트·캠페인을 함께 정리해요. 최대 2회 호출.':
        '시트·직업 선택·캠페인·룰 변형을 한 번에 정리해요. 공개 칸만 보내요. 최대 2회 호출.'
    }
    if(planState)planState.update=refresh
    refresh()
    compose.append(foot,hint)
  }
  chat.append(head,feed,compose)
  main.append(chat)
  feed.scrollTop=feed.scrollHeight
  if(pick){
    const review=reflectionReview(c,kit,r,pick,id,read,ui,state)
    controls.after(review)
    if(planState){const before=planState.update;planState.update=()=>{before?.();review.refresh()}}
  }
}

function reflectionReview(c,kit,r,pick,room,read,{el,button,send,watchSheet},state){
  const review=el('section',null,'tt-reflection')
  const offset=r.trimmed||0
  review.append(el('h3','대화 반영 · '+(offset+pick.from+1)+'~'+(offset+pick.to)+'번째'),el('p',pick.summary))
  if(!pick.changes.length)review.append(el('p','바꿀 내용은 없었어요. 반영하면 이 구간의 요약만 남겨요.'))
  if(pick.held?.length)review.append(el('small','GM이 정한 발언을 찾지 못해 제안에서 뺐어요 · '+pick.held.map(t=>targetLabel(kit,t)).join(', '),'tt-warning'))
  const boxes=[],sure=[]
  const sheet=read()
  const first=previewReflection(c,kit,sheet,pick,pick.changes.map(x=>x.target))
  for(const item of pick.changes){
    const box=el('input'),label=el('label',null,'tt-check')
    const row=first.changes.find(x=>x.target===item.target)
    box.type='checkbox';box.value=item.target;box.checked=true
    label.append(box,el('strong',row.label))
    const diff=el('div',null,'tt-proposal')
    if(storyTarget(item.target))label.append(el('small','모임 공개'))
    diff.append(label,el('small','지금'),el('p',row.before),el('small','바꿀 내용'),el('p',row.after),el('small',item.reason))
    // GM-decided values: show the GM's words and ask for a check of its own.
    if(item.decidedBy==='gm'){
      const check=el('input'),line=el('label',null,'tt-check')
      check.type='checkbox';check.value=item.target
      line.append(check,el('span','GM이 이 값으로 정한 게 맞아요'))
      // The whole message, with the quoted part marked: a cut quote can read
      // as approval when the GM went on to refuse or postpone.
      diff.append(el('small',item.said?.length?'GM 발언 전체 · 인용한 부분 표시':'GM 발언 · 인용'))
      for(const text of item.said||['“'+item.quote+'”']){
        const p=el('p'),parts=text.split(item.quote)
        parts.forEach((part,i)=>{
          p.append(part)
          if(i<parts.length-1)p.append(el('mark',item.quote))
        })
        diff.append(p)
      }
      diff.append(line)
      sure.push(check)
    }
    review.append(diff)
    boxes.push(box)
  }
  const confirmed=()=>sure.filter(n=>n.checked).map(n=>n.value)
  const result=el('div',null,'tt-preview')
  result.setAttribute('aria-live','polite')
  review.append(result)
  let seen=''
  const apply=button(review,'선택 반영 후 저장',()=>{
    const fields=boxes.filter(n=>n.checked).map(n=>n.value)
    send('applyReflection',{room,sheet:read(),fields,confirmed:confirmed().filter(t=>fields.includes(t)),seen})
  },true)
  // Redrawn on every check and every sheet edit on this screen, so what is
  // shown is what will be saved.
  function update(){
    const fields=boxes.filter(n=>n.checked).map(n=>n.value)
    const view=previewReflection(c,kit,read(),pick,fields,confirmed())
    seen=previewKey(view)
    // A campaign draft holds the whole variant list: applying a plan or
    // variant change now would be undone when that draft is saved.
    const blocked=state.planDraft&&fields.some(t=>/^(plan|option)\./.test(t))
    if(state.storyDraft&&fields.some(storyTarget)&&!view.error)view.error='시나리오에서 편집 중인 원고를 먼저 저장하거나 취소해 주세요.'
    if(blocked&&!view.error)view.error='저장하지 않은 캠페인·룰 편집이 있어요. 캠페인·룰에서 저장하거나 취소한 뒤 반영하거나, 캠페인·룰 항목의 체크를 풀어 주세요.'
    result.replaceChildren(el('strong',fields.length?'반영하면 이렇게 바뀌어요':'요약만 반영해요'))
    if(view.error){
      result.append(el('p',view.error,'tt-warning'))
    }else{
      const groups={sheet:[],plan:[],story:[]}
      for(const x of view.changes)(storyTarget(x.target)?groups.story:x.target.startsWith('plan.')||x.target.startsWith('option.')?groups.plan:groups.sheet)
        .push(x.label+' · '+x.before+' → '+x.after)
      if(groups.sheet.length)result.append(el('small','내 시트 · 초안으로 저장'),el('p',groups.sheet.join('\n')))
      if(groups.plan.length)result.append(el('small','캠페인·룰 · 모임 전체에 공개'),el('p',groups.plan.join('\n')))
      if(groups.story.length)result.append(el('small','시나리오 · 모임 전체에 공개'),el('p',groups.story.join('\n')))
      if(view.stats.length)result.append(el('small','다시 계산되는 값'),el('p',view.stats.join('\n')))
      for(const effect of view.effects)result.append(el('p',effect,'tt-warning'))
      if(groups.sheet.length){
        // The sheet is saved as shown on screen, so name the other edits too.
        const local=read(),saved=kit.read(c.draft||{})
        const changed=new Set(view.changes.map(x=>x.target.split('.')[1]))
        const other=Object.keys(kit.labels).filter(k=>!changed.has(k)&&(local[k]??'')!==(saved[k]??'')).map(k=>kit.labels[k])
        if(!fields.some(t=>t.startsWith('pick.'))&&JSON.stringify(local.picks||{})!==JSON.stringify(saved.picks||{}))other.push('직업 선택')
        if(other.length)result.append(el('small','화면에서 고친 다른 칸도 함께 저장해요 · '+other.join(', ')))
        if(c.status!=='작성 중')result.append(el('small','제출·승인된 시트는 새 판 초안이 되고, 다시 제출해 검수받아야 해요.'))
      }else if(fields.length)result.append(el('small','내 시트는 바뀌지 않아요. 저장하지 않은 시트 편집도 화면에 그대로 남아요.'))
    }
    apply.disabled=!!view.error
    apply.textContent=fields.length?'선택 반영 후 저장':'요약만 반영'
  }
  for(const box of [...boxes,...sure])box.onchange=update
  update()
  review.refresh=update
  watchSheet?.(update)
  button(review,'제안 다시 받기',()=>send('reflect',{room,again:true,sheet:kit.visible(read())})).title=
    '새 제안이 검사를 통과한 뒤에만 바꿔요. 최대 2회 호출.'
  button(review,'제안 버리기',()=>send('discardReflection',{room}))
  if(pick.to<r.messages.length)review.append(el('small','다음에 정리할 대화 '+(r.messages.length-pick.to)+'개'))
  return review
}

function planDocument(c,kit,state,side,pending,ui){
  const {el,field,button,send,render,hasLocalSheet}=ui
  const draft=state.planDraft
  const local={dirty:!!draft}
  const s=el('section',null,'tt-plan')
  side.append(s)
  s.append(el('h3','캠페인·룰 · 모임 전체 공개'),el('strong',kit.rule.name),el('small',kit.summary))
  s.append(el('p','직접 고치거나, 대화한 뒤 「지금까지 대화 반영」으로 시트와 함께 정리할 수 있어요.'))
  let swap
  if(blankForBuild(c)&&!hasLocalSheet()){
    const menu=el('details')
    menu.append(el('summary','기준 룰 다시 선택'),el('small','대화와 캠페인 메모는 유지해요. 적용하면 새 룰의 빈 시트가 열려요.'))
    const selected=buildPicker(menu,{el,field},c.build)
    swap=button(menu,'이 룰로 변경',()=>send('chooseBuild',selected()))
    s.append(menu)
  }
  const ruleControls=[],inputs={}
  const mutable=canChangeRules(c)
  const options=draft?.changes||c.build.options
  for(const o of houseOptions.filter(o=>o.base===kit.rule.id)){
    const line=el('label',null,'tt-check')
    const box=el('input')
    box.type='checkbox';box.value=o.id;box.checked=options.includes(o.id)
    box.disabled=!mutable||pending;box.onchange=change
    ruleControls.push(box)
    line.append(box,el('span',o.label));s.append(line)
  }
  if(ruleControls.length)s.append(el('small',mutable?'첫 제출이나 친구 PC 작성 전까지 바꿀 수 있어요.':'제출한 시트를 보호하기 위해 변형은 고정돼요.'))
  for(const [k,label] of Object.entries(planLabels)){
    const input=field(s,label,draft?.plan?.[k]??c.plan?.[k]??'',null,true)
    input.dataset.plan=k
    input.maxLength=1200
    input.disabled=pending
    input.oninput=change
    inputs[k]=input
  }
  s.append(el('small','메모에 쓴 룰은 GM과 직접 확인해요. 체크한 변형만 자동 계산에 반영돼요.'))
  const status=el('small',null,'tt-review-note')
  s.append(status)
  // The draft keeps only the fields edited here, with the value each had
  // then. Saved values that changed meanwhile (a reflection) stay unless
  // the same field was edited; that clash is shown before saving.
  const clashes=Object.keys(draft?.plan||{}).filter(k=>(draft.base?.[k]??'')!==(c.plan?.[k]??''))
  if(clashes.length)s.append(el('p','편집하는 동안 저장된 값도 바뀐 칸 · '+clashes.map(k=>planLabels[k]).join(', ')+
    '\n저장하면 지금 입력한 내용으로 덮어써요. 저장된 값을 보려면 편집 취소를 누르세요.','tt-warning'))
  const save=button(s,'캠페인 저장',()=>send('editPlan',{plan:state.planDraft.plan,
    ...(state.planDraft.changes?{changes:state.planDraft.changes}:{})}),true)
  const discard=button(s,'편집 취소',()=>{delete state.planDraft;render()})
  versionPanel(s,c,'plan',kit,ui,{warning:'저장하지 않은 캠페인 편집은 사라져요.',
    blocked:pending?'검토 중인 반영 제안을 먼저 처리해 주세요.':''})
  function sync(){
    status.textContent=pending?'검토 중인 반영 제안을 먼저 처리해 주세요.':local.dirty?'편집 중 · 대화를 반영하기 전에 저장해 주세요.':''
    save.disabled=pending||!local.dirty
    if(swap)swap.disabled=local.dirty
    discard.hidden=!local.dirty
    local.update?.()
  }
  function change(){
    const base={...(state.planDraft?.base||{})},plan={}
    for(const [k,n] of Object.entries(inputs)){
      const was=k in base?base[k]:c.plan?.[k]??''
      if(n.value!==was||k in (state.planDraft?.plan||{})){plan[k]=n.value;base[k]=was}
    }
    const changes=ruleControls.filter(n=>n.checked).map(n=>n.value)
    const optionsChanged=mutable&&JSON.stringify([...changes].sort())!==JSON.stringify([...c.build.options].sort())
    if(!Object.keys(plan).length&&!optionsChanged)delete state.planDraft
    else state.planDraft={plan,base,...(optionsChanged?{changes}:{})}
    local.dirty=!!state.planDraft
    sync()
  }
  sync()
  return local
}

// response-ui.js
export const responseCss=`
.tt-table .tt-progress,.tt-table .tt-failure{display:flex;align-items:center;gap:12px;padding:10px 14px;background:#294c3b;border:1px solid #6f977b;border-radius:9px;margin:3px 0}
.tt-table .tt-failure{background:#412d26;border-color:#ba836a;flex-wrap:wrap;gap:5px}
.tt-table .tt-progress>div,.tt-table .tt-failure>div{flex:1;min-width:140px}
.tt-table .tt-progress button{flex:none;background:#203a30}
.tt-table .tt-progress strong{color:#fff1bf}
.tt-table .tt-progress small,.tt-table .tt-failure small{color:#f3e8cd}
.tt-table .tt-spin{display:inline-block;flex:none;width:20px;height:20px;border:3px solid #dfcc8f5e;border-top-color:#ffedac;border-radius:50%;animation:tt-spin 1s linear infinite}
@keyframes tt-spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.tt-table .tt-spin{animation:none}}
.tt-table .tt-resolved{padding:10px 12px;border-radius:7px;background:#14291f;color:#f6d79b;margin-top:10px}
.tt-table .tt-small-btn{font-size:12px;padding:3px 8px}
.tt-table .tt-resolved small{margin:0}
.tt-table .tt-task-list{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.tt-table .tt-task-list button{margin:0;text-align:left;font-size:12px}
.tt-table .tt-task-list small{font-size:11px;font-weight:400;opacity:.9;color:inherit}
.tt-table .tt-choose-doc{display:flex;gap:4px;margin:0 0 8px}
.tt-table .tt-choose-doc button{flex:1;margin:0;font-size:13px}
.tt-table .tt-plan small{white-space:pre-line}
.tt-table .tt-plan textarea{min-height:74px}
.tt-table .tt-pending{color:#ffe1a1;font-weight:600;display:flex;align-items:center;gap:8px;padding:6px 0}
.tt-table .tt-feed .tt-small-btn{margin:0 0 8px}
.tt-table .tt-chat:has(.tt-pending) .tt-compose,.tt-table .tt-feed:has(.tt-pending) .tt-message-tools{display:none}
.tt-table .tt-message-tools{display:flex;flex-wrap:wrap;gap:4px;opacity:.55}
.tt-table .tt-message:hover .tt-message-tools,.tt-table .tt-message-tools:focus-within,.tt-table .tt-message:last-child .tt-message-tools{opacity:1}
.tt-table .tt-message-tools button{margin:0;font-size:12px;padding:2px 8px;background:transparent}
.tt-table .tt-message-tools small{flex-basis:100%;margin:0}
.tt-table .tt-mine .tt-message-tools{align-self:flex-end;justify-content:flex-end}
.tt-table button.tt-danger{border-color:#e39a7c;color:#ffd3c0;background:#4a2b22}
.tt-table .tt-replacing p{opacity:.45;text-decoration:line-through}
.tt-table .tt-editing{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 10px;margin-bottom:6px;border:1px dashed #d6b57d;border-radius:8px}
.tt-table .tt-editing small{flex:1;min-width:180px;margin:0;color:#ffe1a1}
.tt-table .tt-editing button{margin:0}
.tt-table .tt-legacy{margin:8px 0;padding:8px 12px;border:1px solid #6f977b;border-radius:9px}
.tt-table .tt-versions{margin:10px 0;padding:8px 12px;border:1px solid #50695d;border-radius:9px;background:#1a3028}
.tt-table .tt-versions>summary{cursor:pointer;color:#f4ce89;font-weight:600}
.tt-table .tt-version{padding:8px 0;border-top:1px solid #375245}
.tt-table .tt-version.on strong{color:#ffe2a9}
.tt-table .tt-version .tt-row small{flex:1;margin:0}
.tt-table .tt-version button{margin:0;font-size:12px;padding:3px 9px}
.tt-table .tt-version-diff{font-size:13px;color:#d3e4da;margin:4px 0 0}
.tt-table .tt-badge{font-size:12px;padding:2px 8px;border-radius:10px;background:#ebd2a0;color:#203328}
.tt-table .tt-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.tt-table .tt-feed:has(.tt-pending) .tt-empty{display:none}
.tt-table .tt-review-note{margin-top:4px;color:#f7d693}
.tt-table .tt-preview{border:1px solid #6f977b;border-radius:9px;padding:10px 12px;margin:10px 0;background:#14291f}
.tt-table .tt-preview p{white-space:pre-line;margin:4px 0 8px}
`

const responseScopes=[
  ['default','모임 기본','모임에서 공통으로 지킬 설정과 표현을 적으세요.'],
  ['talk','준비방 대화','GM·친구·도우미의 대화 길이와 질문 방식을 적어요.'],
  ['reflect','대화 반영','합의한 내용과 미결을 구분하고 시트·캠페인 변경 이유를 적어요.'],
  ['friend','친구 PC 작성','자기 취향으로 인물을 고르고 선택 이유를 말해요.'],
  ['gmPrep','GM 진행','GM이 비공개 원고를 준비할 때 지킬 원칙을 적어요.'],
  ['review','GM 검수','제작 조건과 이전 설명을 대조하고 판단 근거를 남겨요.']
]
const scopeKeys=responseScopes.map(([k])=>k)

export function responsePanel(c,form,panel,side,{el,field,button,send,render}){
  if(!form.responses){
    const saved=JSON.parse(JSON.stringify(c.responses||{default:{},tasks:{}}))
    saved.tasks=Object.fromEntries(Object.entries(saved.tasks||{}).filter(([k])=>scopeKeys.includes(k)))
    form.responses=saved
  }
  if(!scopeKeys.includes(form.scope))form.scope='default'
  const scope=form.scope,all=form.responses,connections=form.connections||[]
  const [_,title,hint]=responseScopes.find(row=>row[0]===scope)
  const global=scope==='default',guideKey=global?'common':scope
  const current=global?all.default:(all.tasks[scope]??={})
  const resolved=k=>k==='default'?all.default:responseResolve(all,k)
  const connectionFor=k=>{
    const id=resolved(k).connectionId
    return connections.find(row=>id?row.id===id:row.isDefault)
  }
  const go=k=>{form.scope=k;render()}
  const editor=panel('응답 설정 · '+title)
  editor.classList.add('tt-guide')
  const task=field(editor,'설정할 작업',scope,responseScopes.map(([k,v])=>[k,v]))
  task.onchange=()=>go(task.value)
  editor.append(el('small',global?'모든 작업의 기본값이에요. 공통 지침에는 모두에게 보여도 되는 내용만 적으세요.':
    '비워 둔 설정은 모임 기본값을 사용해요.'))
  const controls=el('div')
  editor.append(controls)
  const choices=[['',global?'Lumiverse 기본 연결':'상위 연결 사용'],...connections.map(row=>[row.id,row.name+(row.isDefault?' · 기본':'')])]
  if(current.connectionId&&!connections.some(row=>row.id===current.connectionId)){
    choices.push([current.connectionId,(form.connections?'목록에 없음 · ':'저장된 연결 · ')+current.connectionId])
  }
  const profile=field(controls,'연결',current.connectionId||'',choices)
  profile.onchange=()=>{
    if(current.connectionId!==profile.value)current.model=''
    current.connectionId=profile.value
    render()
  }
  button(controls,form.connections?'연결 목록 새로고침':'연결 목록 불러오기',()=>send('connectionList'))
  if(form.connections&&!connections.length)controls.append(el('small','연결이 없어요. Lumiverse에서 먼저 추가해 주세요.'))
  const row=connectionFor(scope)
  const model=field(controls,'모델 ID',current.model||'')
  model.maxLength=256
  model.placeholder=global?'비워 두면 연결 설정 사용':'상속 또는 해당 연결의 기본 모델'
  model.oninput=()=>{current.model=model.value.trim();refresh()}
  if(row){
    controls.append(el('small',[row.provider,row.model?'프로필 모델 '+row.model:''].filter(Boolean).join(' · ')))
    if(row.provider!=='model_roulette'){
      button(controls,'모델 목록 불러오기',()=>send('modelList',{connectionId:row.id}))
      const models=form.models?.get(row.id)
      if(models?.length){
        const pick=field(controls,'모델 선택','',[['','목록에서 선택'],...models.map(m=>[m.id,m.label])])
        pick.onchange=()=>{if(pick.value){model.value=pick.value;model.oninput()}}
      }else if(models)controls.append(el('small','조회한 모델이 없어요. 모델 ID를 직접 입력할 수 있어요.'))
    }else controls.append(el('small','모델 룰렛은 모델 ID를 비워 두세요.'))
  }
  controls.append(el('small','모델 목록을 요청하면 해당 공급자에 접속할 수 있어요. 연결을 바꾸면 이 작업의 모델 ID를 비워요.'))
  const grid=el('div',null,'tt-fields')
  editor.append(grid)
  for(const [key,label,min,max,step] of [['maxTokens','최대 출력 토큰',1,65536,1],['temperature','온도',0,2,0.01]]){
    const n=field(grid,label,current[key]??'')
    n.type='number';n.min=min;n.max=max;n.step=step
    if(key==='maxTokens'&&current[key]===0)n.value=''
    n.placeholder='상속'
    n.oninput=()=>{current[key]=n.value===''?null:Number(n.value);refresh()}
  }
  const info=el('div',null,'tt-resolved')
  editor.append(info)
  const guide=field(editor,global?'모임 공통 지침':title+' 추가 지침',form.guides[guideKey]||'',null,true)
  guide.maxLength=global?4000:2000
  guide.placeholder=hint
  guide.oninput=()=>{form.guides[guideKey]=guide.value}
  if(!global)button(editor,'이 작업의 연결·모델·수치 초기화',()=>{delete all.tasks[scope];render()})
  const overview=panel('작업별 응답 설정',side)
  const list=el('div',null,'tt-task-list')
  overview.append(list)
  const summaries=responseScopes.map(([key,label])=>{
    const b=button(list,label,()=>go(key),scope===key)
    const small=el('small')
    b.append(small)
    return [key,small]
  })
  function refresh(){
    const value=resolved(scope)
    const temperature=value.temperature??(scope==='reflect'?0.3:0.7)
    const cap=value.maxTokens||responseCap(scope)
    info.replaceChildren(el('strong',(connectionFor(scope)?.name||value.connectionId||'기본 연결')+' · '+(value.model||'연결 설정 사용')),
      el('small',global?'모임 기본 · 최대 '+cap+' 토큰 · 온도 '+temperature+' / 시트 반영 · 최대 '+(value.maxTokens||responseCap('reflect'))+' 토큰 · 온도 '+(value.temperature??0.3):
        '적용 예정 · 최대 '+cap+' 토큰 · 온도 '+temperature))
    for(const [key,small] of summaries){
      const r=resolved(key)
      small.textContent=(connectionFor(key)?.name||r.connectionId||'기본 연결')+' · '+(r.model||'자동')
    }
  }
  refresh()
  return overview
}

export function generationNotice(c,type,data,note,body,cancel,{el,button}){
  const previous=c.rooms?.[data.room]?.messages?.at(-1)
  const speaker=type==='regenerate'?previous?.role:data.speaker
  const name=speaker==='gm'?c.gm.name:speaker==='friend'?c.player?.name:'AI 도우미'
  const label={talk:name+' · 답장 작성 중',regenerate:name+' · 새 답장 작성 중',reflect:'시트와 캠페인 변경안 정리 중',
    gmPrep:c.gm.name+' · 비공개 원고 준비 중',playGm:c.gm.name+' · 진행 중',playFriend:c.player?.name+' · 차례',recap:c.gm.name+' · 회고 정리 중',review:c.gm.name+' · 시트 검수 중',friend:c.player?.name+' · PC 작성 중'}[type]
  const box=el('div',null,'tt-progress'),details=el('div'),stage=el('small')
  details.append(el('strong',label),stage)
  box.append(el('span',null,'tt-spin'),details)
  const stop=button(box,'중단',()=>{stop.disabled=true;stop.textContent='중단 요청 중';cancel()})
  note.replaceChildren(box)
  const feed=body.querySelector('.tt-feed')
  if(feed&&speaker){
    if(type==='talk'){
      const line=el('div',null,'tt-message tt-mine tt-temp')
      line.append(el('small',c.me.name),el('p',data.text))
      feed.append(line)
    }
    const pending=el('div',null,'tt-pending tt-temp')
    pending.append(el('span',null,'tt-spin'),el('span',label))
    feed.append(pending)
    feed.scrollTop=feed.scrollHeight
  }
  const start=Date.now()
  let status='요청 준비 중'
  const tick=()=>{stage.textContent=status+' · '+Math.floor((Date.now()-start)/1000)+'초'}
  const timer=setInterval(tick,1000)
  tick()
  return {
    progress(p){
      status={prepare:'연결과 지침 확인 중',generate:p.attempt===2?'형식 오류 · 자동 재요청 2/2':'모델 응답 대기 중 · 1/2',
        check:'응답 형식 확인 중',save:'결과 저장 중'}[p.stage]||'처리 중'
      if(p.model)status+=' · '+p.model
      if(p.stage==='save')stop.disabled=true
      tick()
    },
    clear(){
      clearInterval(timer)
      for(const n of body.querySelectorAll('.tt-temp'))n.remove()
    }
  }
}

// frontend.js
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
