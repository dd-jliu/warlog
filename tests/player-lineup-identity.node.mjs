import test from 'node:test'
import assert from 'node:assert/strict'
import { heroes } from '../src/dict/heroes.js'
import { lineupIdentity, mergePlayers, parsePlayers, playerKey, playerLabel, playerParts, withPlayerKey } from '../src/players.js'
import { squadIdentity, squadTimeline } from '../src/squad-history.js'
import { readSimulationSelections, resolveSimulationSelection, simulationSelectionStorageKey,
  simulatorManualPickKey, simulatorSnapshotIdentity, writeSimulationSelection } from '../src/sim-selection-memory.js'

const base = [50009,50015,50013,50021,50016]
const roster = ids => ids.map(id=>({id,name:heroes[id]?.name,gear:[],skills:[]}))
const p = (n=1, props={}) => ({
  reportId:String(1_000_000_000_000_000_000n+BigInt(n)),side:0,
  name:'Café',server:1664,power:57_711_001,heroes:roster(base),...props
})
const withAt = (slot,id) => roster(base.map((x,k)=>k===slot?id:x))

test('exact ID tuples prevent common initial collisions without changing displayed labels', () => {
  for (const [slot, ids] of [[1,[50015,50026,50027,50018,50010]],
      [0,[50009,50024]],[2,[50013,50006,50008,50020,50023]],[3,[50019,50012,50003]]]) {
    const rows = ids.map((id,k)=>p(k+1,{heroes:withAt(slot,id)}))
    assert.equal(new Set(rows.map(playerLabel)).size,1)
    assert.equal(new Set(rows.map(playerKey)).size,rows.length)
    assert.equal(new Set(rows.map(squadIdentity)).size,rows.length)
    assert.equal(mergePlayers([],rows).length,rows.length)
    assert.equal(squadTimeline(rows[0],rows).length,1)
  }
  assert.deepEqual(lineupIdentity(p()), ['lineup-v1',base,false])
  assert.deepEqual(JSON.parse(playerKey(p())),['player-v2','café','1664',['lineup-v1',base,false],57_711_001])
})

test('hero order and fielded Gorilla matter; hero labels, Gorilla rank and build display do not', () => {
  const withSameInitials=p(1,{heroes:roster([50015,50027,...base.slice(2)])})
  const swapped=p(2,{heroes:withSameInitials.heroes.toSpliced(0,2,
    withSameInitials.heroes[1],withSameInitials.heroes[0])})
  assert.equal(playerLabel(swapped),playerLabel(withSameInitials))
  assert.notEqual(playerKey(swapped),playerKey(withSameInitials))
  assert.notEqual(squadIdentity(swapped),squadIdentity(withSameInitials))
  const modern=p(3,{gorilla:{id:1000000,rankLv:1},ape:17})
  const legacy=p(4,{ape:42})
  assert.equal(playerKey(modern),playerKey(legacy))
  assert.equal(squadIdentity(modern),squadIdentity(legacy))
  assert.equal(playerKey({...modern,gorilla:null}),playerKey(p()))
  assert.equal(playerKey(p(5,{gorilla:undefined,ape:42})),playerKey(modern))
  assert.deepEqual(playerParts(modern),{name:'café',heroes:'GKSMLT',power:'57.71'})
  assert.notEqual(squadIdentity(modern),squadIdentity({...modern,gorilla:null}))
  const withoutHeroNames={...p(),heroes:base.map(id=>({id}))}
  assert.equal(playerKey(withoutHeroNames),playerKey(p()))
})

test('library dedup keeps exact power and server, while the history groups real upgrades', () => {
  const first=p()
  const same=p(2,{name:'  CAFE\u0301  ',server:' 01664 '})
  const upgraded=p(3,{power:first.power+1})
  const otherServer=p(4,{server:1665})
  assert.equal(playerParts(first).power,playerParts(upgraded).power)
  assert.equal(playerKey(first),playerKey(same))
  assert.notEqual(playerKey(first),playerKey(upgraded))
  assert.notEqual(playerKey(first),playerKey(otherServer))
  assert.equal(mergePlayers([], [first,same,upgraded,otherServer]).length,3)
  assert.equal(squadIdentity(first),squadIdentity(upgraded))
  assert.notEqual(squadIdentity(first),squadIdentity(otherServer))
  assert.deepEqual(squadTimeline(upgraded,[first,upgraded,otherServer]).map(x=>x.player.reportId),
    [first.reportId,upgraded.reportId])
  assert.equal(parsePlayers(JSON.stringify([first,same]),{snapshots:true}).length,2)
})

test('missing name, server or valid roster stays report-scoped; missing power only prevents library dedup', () => {
  const short=roster(base.slice(1)), stringId=roster(base), duplicate=roster(base), nonInteger=roster(base)
  stringId[0].id=String(base[0]); duplicate[1].id=duplicate[0].id; nonInteger[0].id=1.5
  const sparse=[...roster(base)]; delete sparse[1]
  for(const props of [{name:''},{name:'  '},{name:0},{server:undefined},{server:null},{server:0},
    {server:'unknown'},{server:true},{server:Infinity},{heroes:short},{heroes:stringId},
    {heroes:duplicate},{heroes:nonInteger},{heroes:sparse}]) {
    const a=p(1,props), b=p(2,props), sameReportOtherSide={...a,side:1}
    const expected='snapshot-v1:'+simulatorSnapshotIdentity(a)
    assert.equal(playerKey(a),expected)
    assert.equal(squadIdentity(a),expected)
    assert.notEqual(playerKey(a),playerKey(b))
    assert.notEqual(playerKey(a),playerKey(sameReportOtherSide))
    assert.equal(mergePlayers([], [a,b,sameReportOtherSide]).length,3)
  }
  for(const power of [undefined,Infinity,NaN,'57711001']){
    const a=p(1,{power}),b=p(2,{power})
    assert.notEqual(playerKey(a),playerKey(b))
    assert.equal(squadIdentity(a),squadIdentity(b))
  }
})

test('unidentifiable legacy report references cannot manufacture a group or persistent selection', () => {
  const reportId=Number(p().reportId)
  const a=p(1,{reportId,server:undefined}), b=p(2,{reportId,server:undefined})
  assert.notEqual(playerKey(a),playerKey(b))
  assert.notEqual(squadIdentity(a),squadIdentity(b))
  const [aa,bb]=mergePlayers([], [a,b])
  assert.notEqual(aa.key,bb.key)
  assert.equal(withPlayerKey(aa),aa)
  assert.deepEqual(squadTimeline(a,[b]),[{player:a,changes:[]}])
  assert.equal(simulatorManualPickKey(aa),'legacy:'+aa.key)
  assert.equal(simulatorSnapshotIdentity(aa),'')
})

test('existing simulator picks keep exact snapshot identity across new library keys', () => {
  const a={...p(1),key:'old_KSMLT_57.71'}, b={...p(2),side:1,key:'old_KSMLT_57.71'}
  const data=new Map(), before=globalThis.localStorage
  globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
  try {
    writeSimulationSelection(0,a)
    writeSimulationSelection(1,b)
    const keys=readSimulationSelections(), updated=[a,b].map(withPlayerKey)
    assert.equal(data.get(simulationSelectionStorageKey),JSON.stringify(keys))
    assert.deepEqual(keys,[a,b].map(simulatorSnapshotIdentity))
    assert.deepEqual(updated.map(simulatorManualPickKey),keys)
    assert.equal(updated[0].key,updated[1].key)
    assert.equal(resolveSimulationSelection(keys[0],updated),updated[0])
    assert.equal(resolveSimulationSelection(keys[1],updated),updated[1])
    data.set(simulationSelectionStorageKey,JSON.stringify(['legacy:'+a.key,keys[1]]))
    assert.deepEqual(readSimulationSelections(),[null,keys[1]])
  } finally { globalThis.localStorage=before }
})
