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
