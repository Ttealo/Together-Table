import test from 'node:test'
import assert from 'node:assert/strict'
import {
  listResponseConnections, listResponseModels, configureResponses, responseOptions
} from '../response.js'

function host(){
  const privateData={api_url:'private-endpoint',metadata:{value:'private-info'},api_key:'private-key'}
  const rows=[
    {id:'a',name:'기본',provider:'one',model:'base',is_default:true,...privateData},
    {id:'b',name:'별도',provider:'two',model:'other',...privateData},
    {id:'r',provider:'model_roulette'}
  ]
  let fetches=0
  const api={connections:{
    list:user=>user==='u'?rows:[],
    get:(id,user)=>user==='u'?rows.find(item=>item.id===id):null,
    getModels:(id,user)=>{
      fetches++
      assert.deepEqual([id,user],['a','u'])
      return [{id:'first',label:'첫째',...privateData},'second']
    }
  }}
  return {api,rows,fetches:()=>fetches}
}

test('연결과 모델은 표시용 필드만 전달하고 저장·생성 중에는 공급자 목록을 찾지 않는다',async()=>{
  const {api,fetches}=host()
  const list=await listResponseConnections(api,'u')
  assert.deepEqual(list[0],{id:'a',name:'기본',provider:'one',model:'base',isDefault:true})
  assert.doesNotMatch(JSON.stringify(list),/private-/)
  const c={}
  await configureResponses(api,'u',c,{responses:{default:{connectionId:'a'}}})
  await responseOptions(api,'u',c,'friend')
  assert.equal(fetches(),0)
  assert.deepEqual(await listResponseModels(api,'u','a'),[
    {id:'first',label:'첫째'},{id:'second',label:'second'}
  ])
  assert.equal(fetches(),1)
})

test('기존 모임과 연결 미지정 시 호스트 연결 API 없이 기존 기본값 사용',async()=>{
  const c={}
  const normal={parameters:{max_tokens:4096,temperature:0.7}}
  assert.deepEqual(await responseOptions({},'u',c,'talk'),normal)
  await configureResponses({},'u',c,{responses:{default:{},tasks:{reflect:{maxTokens:0,temperature:null}}}})
  assert.deepEqual(await responseOptions({},'u',c,'reflect'),{parameters:{max_tokens:6144,temperature:0.3}})
  for(const task of ['friend','review'])assert.deepEqual(await responseOptions({},'u',c,task),normal)
  for(const task of ['assist','partner','plan','gmTalk'])await assert.rejects(responseOptions({},'u',c,task))
})

test('작업별 값은 모임 기본을 상속하고 다른 연결로 바뀔 때만 모델을 초기화한다',async()=>{
  const {api}=host(),c={}
  await configureResponses(api,'u',c,{responses:{
    default:{connectionId:'a',model:'first',maxTokens:1200,temperature:1.2},
    tasks:{talk:{maxTokens:1900,temperature:0},reflect:{connectionId:'b',maxTokens:3800},friend:{model:'second'}}
  }})
  const check=async(task,id,parameters)=>assert.deepEqual(await responseOptions(api,'u',c,task),{connection_id:id,parameters})
  await check('talk','a',{max_tokens:1900,temperature:0,model:'first'})
  await check('reflect','b',{max_tokens:3800,temperature:1.2})
  await check('friend','a',{max_tokens:1200,temperature:1.2,model:'second'})
  await check('review','a',{max_tokens:1200,temperature:1.2,model:'first'})
})

test('0.6.0 모임에 남은 화자별·삭제된 작업 설정은 읽을 때 무시하고 저장 화면에서는 거절한다',async()=>{
  const {api}=host()
  const c={responses:{default:{connectionId:'a',model:'first',maxTokens:0,temperature:null},
    tasks:{gmTalk:{connectionId:'b',model:'old',maxTokens:0,temperature:null},plan:{connectionId:'b',model:'',maxTokens:0,temperature:null}}}}
  assert.deepEqual(await responseOptions(api,'u',c,'talk'),{connection_id:'a',parameters:{model:'first',max_tokens:4096,temperature:0.7}})
  await assert.rejects(configureResponses(api,'u',c,{responses:c.responses}))
})

test('다른 사용자, 삭제된 연결 및 잘못된 설정은 이전 설정을 보존하고 기본 연결로 후퇴하지 않는다',async()=>{
  const {api,rows}=host(),c={}
  await configureResponses(api,'u',c,{responses:{default:{connectionId:'a'}}})
  const saved=structuredClone(c.responses)
  const save=responses=>configureResponses(api,'u',c,{responses})
  for(const value of [{connectionId:'gone'},{temperature:-1},{temperature:2.1},{temperature:NaN},
    {maxTokens:1.5},{maxTokens:65537},{model:'wrong\nmodel'},{model:'x'.repeat(257)},
    {connectionId:'r',model:'x'},{api_key:'bad'}]){
    await assert.rejects(save({tasks:{talk:value}}))
    assert.deepEqual(c.responses,saved)
  }
  await assert.rejects(save({tasks:{wrong:{}}}))
  await assert.rejects(responseOptions(api,'v',c,'reflect'),/연결/)
  rows.shift()
  await assert.rejects(responseOptions(api,'u',c,'review'),/연결/)
  await assert.rejects(listResponseModels(api,'u','a'),/연결/)
})

test('목록 읽기 대체 경로와 오류에 원본 연결 정보가 노출되지 않는다',async()=>{
  const {api}=host(),c={}
  delete api.connections.get
  await configureResponses(api,'u',c,{responses:{default:{connectionId:'b'}}})
  assert.equal((await responseOptions(api,'u',c,'reflect')).connection_id,'b')
  const fail=()=>{throw Error('private-token')}
  api.connections.getModels=fail
  await assert.rejects(listResponseModels(api,'u','b'),e=>!/private-token/.test(e.message))
  api.connections.list=fail
  await assert.rejects(listResponseConnections(api,'u'),e=>!/private-token/.test(e.message))
  await assert.rejects(responseOptions(api,'u',c,'talk'),e=>!/private-token/.test(e.message))
})
