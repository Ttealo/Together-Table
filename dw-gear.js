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
