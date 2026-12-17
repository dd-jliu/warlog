import { beforeEach,afterEach,describe,expect,it,vi } from 'vitest'
import { createFitDbRequest } from '../scripts/fit-db-request.mjs'
import { readReports, activeModel, saveModel } from '../src/pool.js'

const env={SUPABASE_URL:'https://mock-fit.invalid',SUPABASE_KEY:'PRIVATE-CREDENTIAL-IN-TEST'}
const id='aabbccdd-1234-5678-9abc-0123456789ab'
const cfg=(fetchWith,more={})=>{
  const record=vi.fn(),sleep=vi.fn(async()=>{})
  return {record,sleep,fetchWith,request:createFitDbRequest({fetchWith,record,sleep,now:()=>100,instant:()=>1000,jitter:()=>0,...more})}
}
const http=(status,code='PGRST000',more={})=>Response.json({code,message:'SENTINEL PRIVACY',details:'SECRET SQL',hint:'PRIVATE PAYLOAD'},
  {status,headers:{'sb-request-id':id,'cf-ray':'0123456789abcdef-CPH',...more}})
const transport=()=>new TypeError('DO NOT LOG', {cause:{code:'EPIPE', secret:'SENTINEL PRIVACY'}})
const page=()=>Response.json([{payload:JSON.stringify({sides:[{},{}]})}])
const method=args=>args[1].method??'GET'

describe('Fit-only DB policy (every fetch is mocked)',()=>{
  beforeEach(()=>vi.stubGlobal('fetch',vi.fn(()=>{throw Error('real network forbidden')})))
  afterEach(()=>vi.unstubAllGlobals())

  it('retries a 500 GET, redacts body and keeps safe request identifiers',async()=>{
    const t=cfg(vi.fn().mockResolvedValueOnce(http(500)).mockResolvedValueOnce(page()))
    expect(await readReports(env,t.request)).toHaveLength(1)
    expect(t.fetchWith.mock.calls.map(method)).toEqual(['GET','GET'])
    expect(t.sleep.mock.calls).toEqual([[250]])
    expect(t.record).toHaveBeenCalledWith({operation:'read-reports',method:'GET',kind:'http',attempt:1,elapsedMs:0,
      status:500,providerCode:'PGRST000',requestId:id,edgeId:'0123456789abcdef-CPH',retryDelayMs:250})
    expect(JSON.stringify(t.record.mock.calls)).not.toMatch(/SENTINEL|SECRET|PRIVATE|mock-fit/)
  })
  it('bounds network failures at three GET attempts and waits only twice',async()=>{
    const t=cfg(vi.fn().mockImplementation(()=>{throw transport()}))
    await expect(readReports(env,t.request)).rejects.toMatchObject({name:'FitDbError',info:{
      method:'GET',kind:'transport',operation:'read-reports',attempt:3,networkCode:'EPIPE'
    }})
    expect(t.sleep.mock.calls).toEqual([[250],[500]])
    expect(t.fetchWith.mock.calls.map(method)).toEqual(['GET','GET','GET'])
    expect(JSON.stringify(t.record.mock.calls)).not.toMatch(/DO NOT LOG|SENTINEL|PRIVATE/)
  })
  it('honors bounded Retry-After and abstains if it would exceed the total budget',async()=>{
    const a=cfg(vi.fn().mockResolvedValueOnce(http(429,'PGRST000',{'retry-after':'2'})).mockResolvedValueOnce(Response.json([])))
    expect(await activeModel(env,a.request)).toBeNull()
    expect(a.sleep.mock.calls).toEqual([[2000]])
    const b=cfg(vi.fn().mockResolvedValueOnce(http(503,'PGRST000',{'retry-after':'96'})))
    await expect(activeModel(env,b.request)).rejects.toMatchObject({info:{attempt:1,status:503}})
    expect(b.sleep).not.toHaveBeenCalled()
  })
  it.each([[401,'PGRST301'],[403,'42501'],[500,'42501']])('does not retry permanent HTTP %s (%s)',async(status,code)=>{
    const t=cfg(vi.fn().mockResolvedValueOnce(http(status,code)))
    await expect(readReports(env,t.request)).rejects.toMatchObject({info:{status,providerCode:code,attempt:1}})
    expect(t.fetchWith).toHaveBeenCalledTimes(1)
    expect(t.sleep).not.toHaveBeenCalled()
  })
  it('retries a verified transport failure while decoding a successful GET body',async()=>{
    const stream=new ReadableStream({start(controller){controller.error(transport())}})
    const t=cfg(vi.fn().mockResolvedValueOnce(new Response(stream)).mockResolvedValueOnce(page()))
    expect(await readReports(env,t.request)).toHaveLength(1)
    expect(t.fetchWith.mock.calls.map(method)).toEqual(['GET','GET'])
    expect(t.record.mock.calls[0][0]).toMatchObject({status:200,networkCode:'EPIPE',kind:'transport',retryDelayMs:250})
  })
  it('does not retry or start a transport after caller cancellation',async()=>{
    const t=cfg(vi.fn()), controller=new AbortController()
    controller.abort(Error('SECRET cancel reason'))
    await expect(t.request('read-reports','https://mock.invalid',{signal:controller.signal},true))
      .rejects.toMatchObject({info:{attempt:1,kind:'caller-abort'}})
    expect(t.fetchWith).not.toHaveBeenCalled()
    expect(t.sleep).not.toHaveBeenCalled()
    expect(JSON.stringify(t.record.mock.calls)).not.toMatch(/SECRET/)
  })
  it('leaves non-fit pool reads at one request and the pre-existing error text',async()=>{
    const mock=vi.fn().mockResolvedValueOnce(http(500))
    vi.stubGlobal('fetch',mock)
    await expect(readReports(env)).rejects.toThrow('database read failed with 500')
    expect(mock).toHaveBeenCalledTimes(1)
  })
  it('never leaks unbounded/nonvalidated response text or accepts invalid success data',async()=>{
    const t=cfg(vi.fn().mockResolvedValueOnce(new Response('SECRET'.repeat(2000),{
      status:500,headers:{'sb-request-id':'unvalidated SECRET','cf-ray':'invalid SECRET','retry-after':'96'}
    })))
    await expect(readReports(env,t.request)).rejects.toMatchObject({info:{attempt:1,status:500}})
    expect(JSON.stringify(t.record.mock.calls)).not.toMatch(/SECRET|requestId|edgeId/)
    const b=cfg(vi.fn().mockResolvedValueOnce(Response.json({wrong:'SECRET'})))
    await expect(readReports(env,b.request)).rejects.toMatchObject({info:{attempt:1,kind:'invalid-success-body'}})
    expect(b.fetchWith).toHaveBeenCalledTimes(1)
  })
  it('blocks even an explicit write attempt with mock privileged credential in evaluate-only mode',async()=>{
    const t=cfg(vi.fn())
    await expect(saveModel(env,{id:'candidate'}, {},t.request)).rejects.toMatchObject({info:{
      kind:'blocked-evaluate-only',method:'POST',attempt:0
    }})
    expect(t.fetchWith).not.toHaveBeenCalled()
  })
  it('classifies a failed first POST separately and does not retry it or patch before it succeeds',async()=>{
    const t=cfg(vi.fn().mockImplementation(()=>{throw transport()}),{allowWrites:true})
    await expect(saveModel(env,{id:'candidate'}, {},t.request)).rejects.toMatchObject({info:{
      operation:'write-active-candidate',method:'POST',networkCode:'EPIPE',writeOutcome:'unknown'
    }})
    expect(t.fetchWith.mock.calls.map(method)).toEqual(['POST'])
    expect(t.sleep).not.toHaveBeenCalled()
  })
  it('distinguishes PATCH failure after POST success, reports unknown and never retries',async()=>{
    const t=cfg(vi.fn().mockResolvedValueOnce(new Response(null,{status:201})).mockImplementationOnce(()=>{throw transport()}),{allowWrites:true})
    await expect(saveModel(env,{id:'candidate'}, {},t.request)).rejects.toMatchObject({info:{
      operation:'retire-other-models',method:'PATCH',networkCode:'EPIPE',writeOutcome:'unknown'
    }})
    expect(t.fetchWith.mock.calls.map(method)).toEqual(['POST','PATCH'])
  })
})
