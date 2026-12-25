import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {setup} from '../dist/frontend.js'
import {start} from '../dist/backend.js'
const {JSDOM}=createRequire(import.meta.url)('jsdom')

// 간편 룰 모임을 화면에서 열고, 모델 응답은 answers 순서로 돌려준다.
async function playScreen(t){
  const dom=new JSDOM('<body></body>')
  globalThis.document=dom.window.document
  const root=document.body
  const cards=[{id:'gm',name:'태오'},{id:'friend',name:'서리'}]
  const calls=[],answers=[]
  let listener,receive,db
  const off=start({
    userStorage:{exists:()=>!!db,getJson:()=>structuredClone(db),setJson:(_,v)=>{db=structuredClone(v)}},
    chats:{get:()=>({character_id:'gm',metadata:{}})},personas:{getActive:()=>({id:'me',name:'하늘'})},
    characters:{get:id=>cards.find(x=>x.id===id),list:()=>cards},
    generate:{quiet:args=>{calls.push(args);return JSON.stringify(answers.shift())}},
    registerInterceptor:()=>{},onFrontendMessage:f=>{listener=f},sendToFrontend:r=>receive(structuredClone(r))
  })
  const stop=setup({ui:{registerDrawerTab:()=>({root})},events:{on:()=>{}},getActiveChat:()=>({chatId:'test'}),
    onBackendMessage:f=>{receive=f},sendToBackend:p=>listener(structuredClone(p),'u','tab')})
  t.after(()=>{stop();off();dom.window.close();delete globalThis.document})
  const tick=async()=>{for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r))}
  const get=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)]
  const button=label=>all('button').find(n=>n.textContent===label)
  const click=async label=>{
    const b=button(label)
    assert.ok(b&&!b.disabled,label+' '+get('[role=status]')?.textContent)
    b.click();await tick()
  }
  const fill=(n,value)=>{n.value=value;for(const k of ['input','change'])n.dispatchEvent(new dom.window.Event(k,{bubbles:true}))}
  await tick()
  fill(get('input'),'막배')
  fill(all('select')[1],'friend')
  fill(all('select')[2],'simple@1')
  await click('모임 열기')
  return {get,all,click,fill,button,calls,answers,tick,get c(){return db.list[0]}}
}

test('J 화면 · 시나리오에서 회차를 시작해 첫 발언을 받고, 마친 뒤 회고와 다시 확인할 원고가 시나리오에 보인다',async t=>{
  const f=await playScreen(t)
  const {get,all,click,fill,button,answers}=f
  await click('내 시트')
  for(const [k,v] of Object.entries({name:'리안',job:'기록관',intro:'나루에서 기다린다',observe:'4',talk:'3',act:'2'}))fill(get('[data-sheet='+k+']'),v)
  await click('제출하기')
  answers.push({approve:true,comment:'좋아'})
  await click('GM 검수 요청')
  await click('준비방')
  await click('시나리오')
  fill(get('[data-story$=".firstQuestion"]'),'오늘 누구를 마중 나왔어?')
  await click('원고 저장')
  await click('회차 추가')
  fill(get('[data-story$=".opening"]'),'언니를 구하러 검표소로 간다.')
  await click('원고 저장')
  fill(get('[data-focus=story]'),'s01')

  answers.push({say:'막배가 닿는다. 오늘 누구를 마중 나왔어?',facts:['막배가 두 번 닿았다.']})
  assert.ok(!get('[data-seat=friend]'))
  await click('1회차 시작')
  await click('한 번 더 눌러 1회차 시작')
  assert.match(get('.tt-feed').textContent,/오늘 누구를 마중 나왔어\?/)
  assert.match(get('.tt-play-state').textContent,/말하거나 행동할 차례/)
  assert.match(JSON.parse(f.calls.at(-1).messages.at(-1).content).firstQuestion,/마중/)

  // 실패하면 GM 응답 받기 버튼이 남고, 보낸 말은 저장돼 있다.
  answers.push({say:''},{say:''})
  fill(get('.tt-text'),'처음 보는 아이를 마중 나왔어.')
  await click('말하기')
  assert.ok(button('GM 응답 받기'))
  assert.match(get('.tt-feed').textContent,/처음 보는 아이/)
  answers.push({say:'아이가 표를 쥐고 있어.',facts:['낯선 아이가 표를 쥐고 있다.']})
  await click('GM 응답 받기')
  assert.ok(button('다시 받기'))

  // 잠시 중단하면 입력 대신 이어서 하기만 보인다.
  await click('잠시 중단')
  assert.ok(!get('.tt-text'))
  await click('이어서 하기')
  assert.ok(get('.tt-text'))

  // 준비 대화를 보다가 진행으로 돌아갈 수 있다.
  await click('준비 대화 보기')
  await click('1회차 진행으로 돌아가기')
  assert.ok(get('.tt-play-state'))

  answers.push({recap:'리안은 낯선 아이를 만났다.',gmNext:'비밀메모_8',checks:[{target:'session.s02.opening',why:'언니 대신 아이를 만났어요.'}]})
  await click('이 회차 마치기')
  await click('한 번 더 눌러 이 회차 마치기')
  assert.equal(f.c.sessions[0].status,'closed')
  assert.ok(!get('.tt-play-state'))
  assert.equal(get('[data-focus=story]').value,'s02')
  assert.match(get('.tt-story').textContent,/리안은 낯선 아이를 만났다/)
  assert.match(get('.tt-story').textContent,/다시 확인 · 언니 대신 아이를 만났어요/)
  assert.doesNotMatch(document.body.textContent,/비밀메모_8/)
  assert.ok(!all('option').some(o=>o.value==='s01'))
})

test('J 화면 · 경험치가 차면 성장 칸에서 능력치와 고급 액션을 골라 레벨 업을 요청한다',async t=>{
  const {growthPanel,sheetKit,buildSheet}=await import('../dist/frontend.js')
  const dom=new JSDOM('<body></body>')
  globalThis.document=dom.window.document
  t.after(()=>{dom.window.close();delete globalThis.document})
  const kit=sheetKit(buildSheet('dw.kr@1'))
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n}
  const sent=[]
  const button=(p,label,click)=>{const n=el('button',label);n.onclick=click;p.append(n);return n}
  const field=(p,label,value,options,long)=>{const n=el(options?'select':long?'textarea':'input');for(const [v,l] of options||[]){const o=el('option',l);o.value=v;n.append(o)};n.value=value;p.append(el('label',label),n);return n}
  const ui={el,button,field,send:(type,data)=>sent.push([type,data]),confirm:(p,label,_,action)=>button(p,label,action)}
  const c={approved:{name:'리안',job:'도적',str:'16',dex:'15',con:'13',int:'12',wis:'9',cha:'8'},
    progress:{pc:'리안|도적',level:1,xp:9,advances:[]},sessions:[]}
  growthPanel(c,kit,document.body,ui)
  assert.match(document.body.textContent,/경험치 9 \/ 8/)
  const [stat]=document.querySelectorAll('select')
  assert.equal([...stat.options].find(o=>o.value==='dex').textContent,'민첩성 15')
  stat.value='dex'
  document.querySelector('textarea').value='뒷거래'
  ;[...document.querySelectorAll('button')].find(b=>b.textContent==='레벨 2로 올리기').click()
  assert.deepEqual(sent,[['levelUp',{stat:'dex',move:'뒷거래'}]])
  document.body.replaceChildren()
  growthPanel({...c,approved:{...c.approved,name:'새 PC'}},kit,document.body,ui)
  assert.equal(document.body.textContent,'')
})

test('J 화면 · 마지막 숨 거래는 내 PC면 받아들이기·거절하기, 친구 PC면 친구에게 물어보기만 보인다',async t=>{
  const {playDesk,sheetKit,buildSheet}=await import('../dist/frontend.js')
  const dom=new JSDOM('<body></body>')
  globalThis.document=dom.window.document
  t.after(()=>{dom.window.close();delete globalThis.document})
  const kit=sheetKit(buildSheet('dw.kr@1'))
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
  const button=(p,label,click)=>{const n=el('button',label);n.onclick=click;p.append(n);return n}
  const field=(p,label)=>{const n=el('select');p.append(el('label',label),n);return n}
  const pc=(seat,name)=>({seat,player:seat,sheet:{name},mods:{}})
  const st={hp:0,maxHp:19,armor:0,coin:0,weight:0,load:9,items:[],debilities:[],down:false}
  const show=who=>{
    document.body.replaceChildren()
    const sent=[],cols=el('div'),main=el('div'),side=el('div')
    cols.append(main,side);document.body.append(cols)
    const s={id:'s01',number:1,status:'live',play:{rule:'던전월드',pcs:[pc('me','리안'),pc('friend','서리PC')],feed:[],facts:[],xp:{},
      wait:'me',effects:[],actions:[],endQuestions:[],moves:[],state:{me:st,friend:st},debilities:[],
      action:{id:'a1',label:'마지막 숨',who,statLabel:'능력치 없음',mod:0,tier:'weak',reason:'HP가 0이 됐어요.',stage:'deal',dice:[4,4],total:8,asks:0,asked:[],terms:'이름을 두고 갈래?'}}}
    playDesk({gm:{name:'태오'},me:{name:'하늘'},player:{name:'서리'},sessions:[s]},kit,s,{},cols,main,side,
      {el,button,field,send:(type,data)=>sent.push([type,data]),render:()=>{},confirm:(p,label,_,action)=>button(p,label,action)})
    const buttons=[...document.querySelectorAll('.tt-judge button')]
    assert.match(document.querySelector('.tt-judge').textContent,/이름을 두고 갈래\?/)
    assert.ok(!document.querySelector('.tt-play-fix')&&!document.querySelector('.tt-play-end'))
    for(const b of buttons)b.click()
    return [buttons.map(b=>b.textContent),sent]
  }
  assert.deepEqual(show('me'),[['거래 받아들이기','거래 거절하기'],[['playDeal',{session:'s01',accept:true}],['playDeal',{session:'s01',accept:false}]]])
  assert.deepEqual(show('friend'),[['서리PC에게 물어보기'],[['playFriend',{session:'s01'}]]])
})

test('J 화면 · 쓰러진 PC는 말할 수 없고, 다음 회차 칸에서 구조와 새 PC 중 하나를 골라야 시작 단추가 열린다',async t=>{
  const {playDesk,storyDocument,sheetKit,buildSheet}=await import('../dist/frontend.js')
  const dom=new JSDOM('<body></body>')
  globalThis.document=dom.window.document
  t.after(()=>{dom.window.close();delete globalThis.document})
  const kit=sheetKit(buildSheet('dw.kr@1'))
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
  const button=(p,label,click)=>{const n=el('button',label);n.onclick=click;p.append(n);return n}
  const field=(p,label,value,options,area)=>{const n=el(area?'textarea':options?'select':'input');p.append(el('label',label),n);return n}
  const confirm=(p,label,_,action)=>button(p,label,action)
  const find=label=>[...document.querySelectorAll('button')].find(b=>b.textContent===label)
  const st=(down,hp=down?0:9)=>({hp,maxHp:19,armor:0,coin:0,weight:0,load:9,items:[],debilities:[],down})
  const pc=(seat,name)=>({seat,player:seat,sheet:{name},mods:{}})
  const table=(me,friend,hp)=>{
    document.body.replaceChildren()
    const cols=el('div'),main=el('div'),side=el('div')
    cols.append(main,side);document.body.append(cols)
    const s={id:'s01',number:1,status:'live',play:{rule:'던전월드',pcs:[pc('me','리안'),pc('friend','서리PC')],feed:[],facts:[],xp:{},
      wait:'me',effects:[],actions:[],endQuestions:[],moves:[],state:{me:st(me,hp),friend:st(friend)},debilities:[{id:'weak',label:'약함'}],action:null}}
    playDesk({gm:{name:'태오'},me:{name:'하늘'},player:{name:'서리'},sessions:[s]},kit,s,{playText:'일어난다'},cols,main,side,{el,button,field,send:()=>{},render:()=>{},confirm})
    return [find('말하기').disabled,find('테이블 이야기').disabled,!!find('서리PC에게 차례 넘기기'),document.querySelector('.tt-play-end').open,document.querySelector('.tt-play-wait').textContent]
  }
  assert.deepEqual(table(false,false),[false,false,true,false,'리안 · 말하거나 행동할 차례'])
  assert.deepEqual(table(true,false),[true,false,true,false,'서리PC에게 차례를 넘길 차례'])
  assert.deepEqual(table(false,true),[false,false,false,false,'리안 · 말하거나 행동할 차례'])
  assert.deepEqual(table(true,true),[true,false,false,true,'회차를 마칠 차례'])
  // 직접 조정으로 HP 0이면 아직 말할 수 있지만, 마치기 전에 알려 준다.
  const warned=()=>document.querySelector('.tt-play-end .tt-warning')?.textContent||''
  assert.equal(warned(),'')
  assert.deepEqual(table(false,false,0),[false,false,true,false,'리안 · 말하거나 행동할 차례'])
  assert.match(warned(),/^리안 · HP가 0이에요/)

  const start=(mine,theirs)=>{
    document.body.replaceChildren()
    const sent=[],pages=[],side=el('div');document.body.append(side)
    const c={gm:{name:'태오'},me:{name:'하늘'},player:{name:'서리'},approved:{name:'리안',job:'도적'},friend:{name:'서리PC',job:'전사'},
      progress:{pc:'리안|도적',level:1,xp:0,advances:[],state:st(true),after:mine},friendState:{pc:'서리PC|전사',state:st(true),after:theirs},
      scenario:{parts:[],locks:[]},sessions:[{id:'s02',number:2,status:'draft',opening:'',firstQuestion:'',links:[],locks:[]}]}
    storyDocument(c,{focus:'s02'},side,{el,button,field,send:(type,data)=>sent.push([type,data]),render:()=>{},confirm,openPage:p=>pages.push(p)})
    return {sent,pages,go:()=>!find('2회차 시작').disabled}
  }
  let v=start()
  assert.equal(document.querySelectorAll('.tt-fallen').length,2)
  assert.equal(v.go(),false)
  find('구조됨').click()
  assert.deepEqual(v.sent,[['afterFall',{seat:'me',after:'rescue'}]])
  assert.equal(start('rescue','rescue').go(),true)
  v=start('rescue','new')
  assert.equal(v.go(),false)
  find('친구 PC 열기').click()
  assert.deepEqual(v.pages,['친구 PC'])
  // 친구가 이번 회차를 쉬면 친구 몫은 고르지 않아도 된다.
  const join=document.querySelector('[data-seat=friend]')
  join.checked=false;join.onchange()
  assert.equal(v.go(),true)
  assert.equal(document.querySelector('.tt-fallen[data-seat=friend]').hidden,true)
})

test('J 화면 · 적의 HP와 공격 대상이 보이고, 쓰러지거나 빠진 적은 한 줄로 남으며, 적은 HP만 조정한다',async t=>{
  const {playDesk,sheetKit,buildSheet}=await import('../dist/frontend.js')
  const dom=new JSDOM('<body></body>')
  globalThis.document=dom.window.document
  t.after(()=>{dom.window.close();delete globalThis.document})
  const kit=sheetKit(buildSheet('dw.kr@1')),sent=[]
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
  const button=(p,label,click)=>{const n=el('button',label);n.onclick=click;p.append(n);return n}
  const field=(p,label,value,options,area)=>{
    const n=el(area?'textarea':options?'select':'input')
    for(const [v,text] of options||[]){const o=el('option',text);o.value=v;n.append(o)}
    n.value=value;n.dataset.label=label;p.append(n);return n
  }
  const foes=[{id:'n1',name:'괴한 1',hp:2,maxHp:6,armor:1},{id:'n2',name:'괴한 2',hp:0,maxHp:6,armor:1},{id:'n3',name:'늑대',hp:5,maxHp:6,armor:0,out:true}]
  const draw=action=>{
    document.body.replaceChildren()
    const cols=el('div'),main=el('div'),side=el('div');cols.append(main,side);document.body.append(cols)
    const me={hp:9,maxHp:19,armor:0,coin:0,weight:0,load:9,items:[],debilities:[],down:false}
    const s={id:'s01',number:1,status:'live',play:{rule:'던전월드',pcs:[{seat:'me',player:'하늘',sheet:{name:'리안'},mods:{}}],feed:[],facts:[],xp:{},
      wait:'me',effects:[],actions:[],endQuestions:[],moves:[],state:{me},foes,debilities:[{id:'weak',label:'약함'}],action}}
    playDesk({gm:{name:'태오'},me:{name:'하늘'},sessions:[s]},kit,s,{},cols,main,side,{el,button,field,send:(type,data)=>sent.push([type,data]),render:()=>{},confirm:(p,label,_,go)=>button(p,label,go)})
  }
  draw(null)
  assert.deepEqual([...document.querySelectorAll('.tt-foe-card strong')].map(x=>x.textContent),['HP 2 / 6 · 장갑 1'])
  assert.equal(document.querySelector('.tt-foes-out').textContent,'괴한 2 · 쓰러짐, 늑대 · 빠짐')
  const f=label=>document.querySelector('[data-label="'+label+'"]')
  f('대상').value='n1';f('대상').onchange()
  assert.deepEqual([f('항목').disabled,f('항목').value],[true,'hp'])
  f('바꿀 양 (예: -3, 5)').value='-2'
  ;[...document.querySelectorAll('button')].find(b=>b.textContent==='조정 남기기').click()
  assert.deepEqual([sent[0][1].seat,sent[0][1].kind,sent[0][1].amount],['n1','hp',-2])
  draw({id:'a1',label:'대결',who:'me',statLabel:'근력',mod:1,stage:'roll',reason:'벤다',target:{id:'n1',name:'괴한 1'},bands:{damage:'d8'}})
  assert.equal(document.querySelector('.tt-aim').textContent,'대상 · 괴한 1 · HP 2 / 6 · 장갑 1')
})

test('J 화면 · 사격 7~9에서는 대가를 고르는 단추가 나오고, 고르기 전에는 말할 수 없다',async t=>{
  const {playDesk,sheetKit,buildSheet}=await import('../dist/frontend.js')
  const dom=new JSDOM('<body></body>')
  globalThis.document=dom.window.document
  t.after(()=>{dom.window.close();delete globalThis.document})
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
  const button=(p,label,click)=>{const n=el('button',label);n.onclick=click;p.append(n);return n}
  const field=(p,label)=>{const n=el('select');p.append(el('label',label),n);return n}
  const sent=[],cols=el('div'),main=el('div'),side=el('div');cols.append(main,side);document.body.append(cols)
  const s={id:'s01',number:1,status:'live',play:{rule:'던전월드',pcs:[{seat:'me',player:'하늘',sheet:{name:'리안'},mods:{}}],feed:[],facts:[],xp:{},
    wait:'me',effects:[],actions:[],endQuestions:[],moves:[],state:{},foes:[{id:'n1',name:'경비',hp:6,maxHp:6,armor:1}],debilities:[],
    action:{id:'a1',label:'사격',who:'me',statLabel:'민첩성',mod:2,tier:'weak',reason:'던진다',stage:'pick',dice:[3,3],total:8,asks:0,asked:[],target:{id:'n1',name:'경비'},
      damage:{die:'d8',roll:5},prices:[{id:'ammo',label:'탄약 소모',text:'하나 더 잃는다'},{id:'less',label:'피해 감소',text:'1d6 줄어든다'}]}}}
  playDesk({gm:{name:'태오'},me:{name:'하늘'},sessions:[s]},sheetKit(buildSheet('dw.kr@1')),s,{},cols,main,side,{el,button,field,send:(type,data)=>sent.push([type,data]),render:()=>{},confirm:(p,label,_,go)=>button(p,label,go)})
  const list=[...document.querySelectorAll('.tt-questions button')]
  assert.deepEqual(list.map(b=>b.textContent),['탄약 소모 · 하나 더 잃는다','피해 감소 · 1d6 줄어든다'])
  list[1].click()
  assert.deepEqual(sent,[['playPick',{session:'s01',price:'less'}]])
  assert.match(document.querySelector('.tt-play-wait').textContent,/대가를 고를 차례/)
  assert.ok(!document.querySelector('[aria-label="내 PC의 말과 행동"]'))
})
