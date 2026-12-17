import { afterEach,beforeEach,describe,expect,it,vi } from 'vitest'

const scenario=vi.hoisted(()=>({wins:true,permitWrites:false,breakLaterPage:false,fit:vi.fn(),score:vi.fn()}))
vi.mock('../scripts/fit-pool.mjs',()=>({createPool:()=>null}))
vi.mock('../src/fit.js',()=>({
  split:reports=>({train:reports.slice(0,8),test:reports.slice(8),by:'synthetic'}),
  fit:(reports,options)=>{scenario.fit(reports,options);return {model:{id:'mock-candidate',cap:180,version:4}}},
  canStartFrom:()=>true
}))
vi.mock('../src/evaluate.js',()=>({
  evaluate:(list,model,runs)=>{
    scenario.score(list,model,runs)
    const candidate=model.id==='mock-candidate'
    const brier=candidate?(scenario.wins?0.1:0.4):.2
    return {reports:list.length,decided:list.length,accuracy:.7,brier,damageMape:.3,durationMae:2}
  }
}))
vi.mock('../src/sim.js',()=>({isV3:m=>m?.version===3,builtinModel:{id:'builtin-v3',version:3},simulate:()=>{}}))
vi.mock('../src/sim4.js',()=>({isV4:m=>m?.version===4,builtinModel4:{id:'builtin-v4',version:4},simulate4:()=>{}}))

describe('actual fit entry with synthetic fit/evaluation and no network',()=>{
  let mock,log
  const methods=()=>mock.mock.calls.map(([,x])=>x.method??'GET')
  const allReads=()=>Array(7).fill('GET') // manifest + 2 batches twice + manifest + active
  beforeEach(()=>{
    vi.resetModules()
    scenario.wins=true;scenario.permitWrites=false;scenario.breakLaterPage=false;scenario.fit.mockClear();scenario.score.mockClear()
    vi.stubEnv('SUPABASE_URL','https://mock-privileged.invalid')
    vi.stubEnv('SUPABASE_KEY','MOCK-SERVICE-PRIVILEGED')
    vi.stubEnv('SUPABASE_SERVICE_KEY',undefined)
    vi.stubEnv('SUPABASE_FIT_READ_KEY',undefined)
    vi.stubEnv('WARLOG_FIT_ACTIVATE',undefined)
    vi.stubEnv('WARLOG_FIT_FROM','builtin')
    vi.stubEnv('WARLOG_FIT_VERSION',undefined)
    log=vi.spyOn(console,'log').mockImplementation(()=>{})
    mock=vi.fn(async(url,options)=>{
      const u=new URL(url),method=options.method??'GET'
      if(u.hostname!=='mock-privileged.invalid')throw Error('real network forbidden')
      if(options.headers.Authorization!=='Bearer MOCK-SERVICE-PRIVILEGED')throw Error('mock credential provenance')
      if(method!=='GET'){
        if(!scenario.permitWrites)throw Error('mutating methods burned by test')
        return new Response(null,{status:204})
      }
      if(u.pathname==='/rest/v1/reports'){
        const rows=Array.from({length:12},(_,i)=>{
          const id=String(1000000000000000001n+BigInt(i))
          return {id,version:8,created_at:'2026-12-17T21:17:'+String(i).padStart(2,'0')+'Z',
            payload:JSON.stringify({id,version:8,sides:[{},{}]})}
        })
        if(u.searchParams.get('select')==='id,version,created_at'){
          return Response.json(rows.map(({id,version,created_at})=>({id,version,created_at})),
            {headers:{'content-range':'0-11/12'}})
        }
        const filter=u.searchParams.get('id')??''
        if(!/^in\.\([0-9,]+\)$/.test(filter))throw Error('missing per-page ID scope')
        const wanted=new Set(filter.slice(4,-1).split(','))
        const picked=rows.filter(r=>wanted.has(r.id))
        if(scenario.breakLaterPage&&picked.length===4)return Response.json(picked.slice(1))
        return Response.json(picked)
      }
      if(u.pathname==='/rest/v1/models')return Response.json([{
        id:'mock-active',payload:JSON.stringify({version:4,id:'mock-active',cap:180}),metrics:'{}'
      }])
      throw Error('unexpected request')
    })
    vi.stubGlobal('fetch',mock)
  })
  afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();vi.unstubAllEnvs()})

  it.each([undefined,'never'])('mode %s evaluates a winning candidate but sends only GETs',async mode=>{
    vi.stubEnv('WARLOG_FIT_ACTIVATE',mode)
    await import('../scripts/fit.mjs')
    expect(scenario.fit).toHaveBeenCalledTimes(1)
    expect(scenario.score).toHaveBeenCalledTimes(2)
    expect(methods()).toEqual(allReads())
    expect(log).toHaveBeenCalledWith('evaluate-only',expect.stringContaining('"wouldActivate":true'))
  })
  it.each(['dry','Never','','unexpected'])('rejects unknown activation value %j before any DB request',async mode=>{
    vi.stubEnv('WARLOG_FIT_ACTIVATE',mode)
    await expect(import('../scripts/fit.mjs')).rejects.toThrow('Invalid WARLOG_FIT_ACTIVATE')
    expect(mock).not.toHaveBeenCalled()
    expect(scenario.fit).not.toHaveBeenCalled()
  })
  it('a missing manual reader credential does not fall back to a supplied service key',async()=>{
    vi.stubEnv('WARLOG_FIT_ACTIVATE','never')
    vi.stubEnv('SUPABASE_KEY',undefined)
    vi.stubEnv('SUPABASE_SERVICE_KEY','MOCK-SERVICE-PRIVILEGED')
    await expect(import('../scripts/fit.mjs')).rejects.toThrow('Evaluate-only requires')
    expect(mock).not.toHaveBeenCalled()
  })
  it('uses an explicitly supplied fit reader instead of other local key variables',async()=>{
    vi.stubEnv('WARLOG_FIT_ACTIVATE','never')
    vi.stubEnv('SUPABASE_FIT_READ_KEY','MOCK-SERVICE-PRIVILEGED')
    vi.stubEnv('SUPABASE_KEY','MOCK-IGNORED-LOCAL-KEY')
    vi.stubEnv('SUPABASE_SERVICE_KEY','MOCK-IGNORED-SERVICE-KEY')
    await import('../scripts/fit.mjs')
    expect(methods()).toEqual(allReads())
  })
  it('never reaches the model lookup or fitting after a partial later report page',async()=>{
    scenario.breakLaterPage=true
    await expect(import('../scripts/fit.mjs')).rejects.toMatchObject({name:'FitCohortError',kind:'incomplete-payload-page'})
    expect(scenario.fit).not.toHaveBeenCalled();expect(scenario.score).not.toHaveBeenCalled()
    expect(methods()).toEqual(['GET','GET','GET'])
    expect(mock.mock.calls.every(([url])=>new URL(url).pathname==='/rest/v1/reports')).toBe(true)
  })
  it('gate retains old behavior: a better fit makes one mocked POST and one mocked PATCH',async()=>{
    vi.stubEnv('WARLOG_FIT_ACTIVATE','gate')
    scenario.permitWrites=true
    await import('../scripts/fit.mjs')
    expect(methods()).toEqual([...allReads(),'POST','PATCH'])
  })
  it('gate retains the active model on a lower-quality synthetic fit',async()=>{
    vi.stubEnv('WARLOG_FIT_ACTIVATE','gate')
    scenario.wins=false
    await import('../scripts/fit.mjs')
    expect(methods()).toEqual(allReads())
    expect(log).toHaveBeenCalledWith(expect.stringContaining('keeping mock-active'))
  })
  it('always still makes the explicit forced writes in mock and records forced:true',async()=>{
    vi.stubEnv('WARLOG_FIT_ACTIVATE','always')
    scenario.wins=false;scenario.permitWrites=true
    await import('../scripts/fit.mjs')
    expect(methods()).toEqual([...allReads(),'POST','PATCH'])
    const [row]=JSON.parse(mock.mock.calls.find(([,init])=>init.method==='POST')[1].body)
    expect(JSON.parse(row.metrics).forced).toBe(true)
  })
})
