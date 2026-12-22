import { gorillaHp } from './sim4.js'
import { simulatorSnapshotIdentity } from './sim-selection-memory.js'

const count=n=>Number.isSafeInteger(n)&&n>=0
const positive=n=>count(n)&&n>0

// A display-only comparison of selected INPUTS, never a settlement estimate.
// Do not fill an omitted regular count with zero or infer a Gorilla deployment by subtraction.
export function troopInputDifferences(sides,sim,completed){
  if(!Array.isArray(sides)||sides.length!==2||!positive(completed)||!Array.isArray(sim?.wins)||
     sim.wins.length!==3||!Array.from(sim.wins).every(count)||sim.wins.reduce((a,b)=>a+b,0)!==completed)return []
  const exp=sim.engineExperiment
  if(exp!=null&&(exp.effective!=='v4.1'||!Array.isArray(exp.applied)))return []
  const rows=[]
  for(const [side,p] of sides.entries()){
    if(!simulatorSnapshotIdentity(p)||p.v!==1||p.reportId.startsWith('0')||
       !Array.isArray(p.heroes)||p.heroes.length!==5||!positive(p.soldiers)||
       (p.maxSoldierCount!=null&&(!count(p.maxSoldierCount)||p.soldiers>p.maxSoldierCount)))continue
    if(exp?.applied.some(r=>r?.kind==='gorilla-deployed-opening'&&r.side===side))continue
    const g=p.gorilla, hs=Array.from(p.heroes)
    if(!positive(g?.id)||!positive(gorillaHp(g))||!positive(g.soldiers)||
       (g.unitType!==undefined&&g.unitType!==4)||(g.summonId!==undefined&&g.summonId!==0)||
       !hs.every(h=>positive(h?.id)&&positive(h.hp)&&count(h.soldiers)&&
         (h.unitType===undefined||h.unitType===1)&&(h.summonId===undefined||h.summonId===0))||
       new Set([...hs.map(h=>h.id),g.id]).size!==6)continue
    const regular=hs.reduce((a,h)=>a+h.soldiers,0),selected=regular+g.soldiers
    if(count(selected)&&regular<=p.soldiers&&p.soldiers<selected)rows.push({side,selected,saved:p.soldiers})
  }
  return rows
}

const text={
  en:(side,a,b)=>`${side}: Selected troop inputs total ${a}; the saved squad's entry total is ${b}. Lineup edits can change this comparison. The Gorilla’s deployed count is unverified.`,
  zh:(side,a,b)=>`${side} 方：所选单位的兵数输入合计 ${a}，存档的入场总数是 ${b}。编辑阵容会影响这个对比；Gorilla 的实际入场兵数未经核实。`,
  de:(side,a,b)=>`${side}: Die gewählten Truppenwerte ergeben ${a}; beim gespeicherten Trupp sind ${b} zu Kampfbeginn hinterlegt. Änderungen an der Aufstellung können den Vergleich beeinflussen. Die tatsächlich vom Gorilla mitgeführte Truppenzahl ist nicht bestätigt.`
}
export function troopInputNotes(rows,lang){
  if(!Array.isArray(rows))return []
  const locale=Object.hasOwn(text,lang)?lang:'en',fmt=new Intl.NumberFormat(locale)
  return rows.filter(r=>(r?.side===0||r?.side===1)&&count(r.selected)&&count(r.saved)&&r.selected>r.saved)
    .map(r=>({side:r.side,text:text[locale]('AB'[r.side],fmt.format(r.selected),fmt.format(r.saved))}))
}
