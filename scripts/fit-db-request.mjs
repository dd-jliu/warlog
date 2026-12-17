// Fitter-only PostgREST boundary. No URL, header values, payload, or raw
// provider error/exception text reaches the diagnostic.
import { setTimeout as pause } from 'node:timers/promises'

const OPERATIONS=Object.freeze({
  'read-reports':'GET',
  'read-reports-manifest':'GET',
  'read-reports-page':'GET',
  'read-active-model':'GET',
  'write-active-candidate':'POST',
  'retire-other-models':'PATCH'
})
const HTTP_RETRY=new Set([408,429,500,502,503,504])
const NETWORK_RETRY=new Set([
  'EPIPE','ECONNRESET','ECONNABORTED','ETIMEDOUT','EAI_AGAIN',
  'UND_ERR_CONNECT_TIMEOUT','UND_ERR_HEADERS_TIMEOUT','UND_ERR_BODY_TIMEOUT','UND_ERR_SOCKET'
])
const GET_ATTEMPTS=3
const ATTEMPT_MS=30000
const TOTAL_MS=95000
const ERROR_BYTES=4096
const seconds=value=>/^\d{1,10}$/.test(value)?Number(value)*1000:NaN
const uuid=/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i
const edge=/^[a-f\d]{16,32}-[A-Z]{3,5}$/
const provider=/^(?:PGRST\d{3}|[A-Z\d]{5})$/
const delay=(ms,signal)=>pause(ms,undefined,signal?{signal}:undefined)
const transport=e=>[e?.code,e?.cause?.code].find(x=>NETWORK_RETRY.has(x))
const requestId=headers=>[headers.get('sb-request-id'),headers.get('x-request-id')].find(x=>uuid.test(x??''))
const edgeId=headers=>{const value=headers.get('cf-ray');return edge.test(value??'')?value:undefined}
const permanent=code=>!!code&&/^(?:22|23|28|42)/.test(code)
const compact=data=>Object.fromEntries(Object.entries(data).filter(([,v])=>v!==undefined))

function retryAfter(headers,instant) {
  const raw=headers?.get('retry-after')?.trim()
  if(!raw)return 0
  const n=seconds(raw)
  if(Number.isFinite(n))return n
  // HTTP-date format only, not permissive parsing of non-date fields.
  if(!/^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(raw))return 0
  const date=Date.parse(raw)
  return Number.isFinite(date)?Math.max(0,date-instant):0
}

async function providerCode(response) {
  if(!response.body)return
  const reader=response.body.getReader()
  const result=new Uint8Array(ERROR_BYTES)
  let length=0,done=false
  try {
    while(true) {
      const next=await reader.read()
      if(next.done){done=true;break}
      if(!(next.value instanceof Uint8Array)||length+next.value.length>ERROR_BYTES)return
      result.set(next.value,length);length+=next.value.length
    }
    const code=JSON.parse(new TextDecoder().decode(result.subarray(0,length)))?.code
    if(typeof code==='string'&&provider.test(code))return code
  }catch{}finally{
    if(!done)void reader.cancel().catch(()=>{})
    reader.releaseLock()
  }
}

// Only the fitter's new manifest/page reads own these budgets. Old reads and
// every mutation retain the existing transport behavior.
const COHORT_BODY_LIMITS=Object.freeze({
  'read-reports-manifest':1024**2,
  'read-reports-page':16*1024**2
})
const BODY_LIMIT=Symbol('bounded fit response')
const COHORT_LIMIT=Symbol('bounded fit cohort')

async function boundedJSON(response,budget,limit) {
  if (!response.body) return null
  const reader=response.body.getReader(), decoder=new TextDecoder('utf-8',{fatal:true}), parts=[]
  let size=0,done=false
  try {
    while (true) {
      const part=await reader.read()
      if (part.done) {done=true;break}
      if (!(part.value instanceof Uint8Array)) throw Error('Invalid bounded Fit response stream')
      size+=part.value.byteLength
      budget.used+=part.value.byteLength
      if (budget.used>budget.limit) throw COHORT_LIMIT
      if (size>limit) throw BODY_LIMIT
      parts.push(decoder.decode(part.value,{stream:true}))
    }
    parts.push(decoder.decode())
    return JSON.parse(parts.join(''))
  } finally {
    if (!done) void reader.cancel().catch(()=>{})
    reader.releaseLock()
  }
}

export class FitDbError extends Error {
  constructor(info) {
    super(info.operation+' failed ('+(info.status?'HTTP '+info.status:info.kind)+')')
    this.name='FitDbError'
    this.info=info
  }
}

/** Only the fitter passes this boundary into pool.js; public pool readers keep
 * their old semantics. No mutation is ever retried. Its auth role is not
 * inferred from the caller's credentials. */
export function createFitDbRequest({
  allowWrites=false, fetchWith=(...args)=>fetch(...args), now=()=>performance.now(),
  instant=()=>Date.now(), jitter=()=>Math.random(), sleep=delay, record=()=>{}
}={}) {
  return async function request(operation,url,options,asJson,budget) {
    const method=options.method??'GET'
    if(!Object.hasOwn(OPERATIONS,operation)||OPERATIONS[operation]!==method||asJson!==(method==='GET')){
      throw Error('Invalid Fit DB operation')
    }
    const cohort=Object.hasOwn(COHORT_BODY_LIMITS,operation)
    if(cohort&&(!budget||!Number.isSafeInteger(budget.used)||budget.used<0||!Number.isSafeInteger(budget.limit)||budget.limit<1)){
      throw Error('Missing bounded Fit cohort budget')
    }
    if(allowWrites!==true&&method!=='GET'){
      const info={operation,method,kind:'blocked-evaluate-only',attempt:0}
      record(info)
      throw new FitDbError(info)
    }
    const started=now(), caller=options.signal
    for(let attempt=1;attempt<=(method==='GET'?GET_ATTEMPTS:1);attempt++){
      const elapsed=()=>Math.max(0,Math.round(now()-started))
      const remaining=TOTAL_MS-(now()-started)
      const timeout=AbortSignal.timeout(Math.max(1,Math.ceil(Math.min(ATTEMPT_MS,remaining))))
      const signal=caller?AbortSignal.any([caller,timeout]):timeout
      let response,code,kind,networkCode
      try{
        if(caller?.aborted)throw Error('caller aborted')
        response=await fetchWith(url,{...options,signal,redirect:'error'})
        if(response.ok){
          if(!asJson)return
          const body=cohort?await boundedJSON(response,budget,COHORT_BODY_LIMITS[operation]):await response.json()
          if(Array.isArray(body))return operation==='read-reports-manifest'
            ? {rows:body,contentRange:response.headers.get('content-range')} : body
          kind='invalid-success-body'
        }else{
          kind='http'
          code=await providerCode(response)
        }
      }catch(e){
        networkCode=transport(e)
        kind=caller?.aborted?'caller-abort':e===BODY_LIMIT?'response-byte-limit':e===COHORT_LIMIT?'cohort-byte-limit':
          timeout.aborted?'deadline':networkCode?'transport':response?.ok?'invalid-success-body':'transport-unknown'
      }
      if(caller?.aborted)kind='caller-abort'
      if(kind==='deadline')networkCode='ETIMEDOUT'
      const retryable=method==='GET'&&!caller?.aborted&&(
        kind==='deadline'||(kind==='transport'&&NETWORK_RETRY.has(networkCode))||
        (kind==='http'&&HTTP_RETRY.has(response.status)&&!permanent(code))
      )
      const backoff=250*2**(attempt-1)+Math.floor(250*jitter())
      const wait=Math.max(backoff,retryAfter(response?.headers,instant()))
      const retry=retryable&&attempt<GET_ATTEMPTS&&wait<TOTAL_MS-(now()-started)
      const info=compact({operation,method,kind,attempt,elapsedMs:elapsed(),status:response?.status,
        providerCode:code,requestId:response?requestId(response.headers):undefined,
        edgeId:response?edgeId(response.headers):undefined,networkCode,
        retryDelayMs:retry?wait:undefined,
        writeOutcome:method!=='GET'&&(kind!=='http'||response.status>=500)?'unknown':undefined
      })
      record(info)
      if(!retry)throw new FitDbError(info)
      // The bounded cohort shares one deadline across all page retries.
      // Keep other callers' original bounded backoff.
      if (cohort && caller) {
        try { await sleep(wait,caller) } catch (e) { if (!caller.aborted) throw e }
      } else await sleep(wait)
    }
  }
}
