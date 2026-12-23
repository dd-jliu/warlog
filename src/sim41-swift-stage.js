// WL-376 pure negative decision. Call only AFTER actor, original/selected view and
// complete raw source/carry consistency have been verified. This is not a proof resolver.
// Never admits an action, alters a model, reorders a list or supplies a clock.
const SHOT = 501561, STATE = 501562;
const thresholds = new Map([[SHOT, 30], [STATE, 10]]);
const own = (value, key) => value != null && typeof value === 'object'
  ? Object.getOwnPropertyDescriptor(value,key)?.value : undefined;
function dense(rows) {
  if (!Array.isArray(rows)) return false;
  for(let i=0;i<rows.length;i++) if (!own(rows,i) || typeof own(rows,i) !== 'object') return false;
  return true;
}
const integer = (n,min,max=Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && !Object.is(n,-0) && n>=min && n<=max;
export function swiftStageVetoIndexes(stageField, carryField, compiled) {
  if (own(stageField,'status') !== 'present' || own(carryField,'status') !== 'present') return [];
  const stage=own(stageField,'value'), carry=own(carryField,'rows');
  if (!integer(stage,0,30) || stage===30 || !dense(carry) || !dense(compiled)) return [];
  const ids=new Map(), slots=new Set(), actions=new Map();
  for (const row of carry) {
    const id=own(row,'skillId'), lv=own(row,'skillLv'), slot=own(row,'slot');
    if (!integer(id,1) || !integer(lv,1) || !integer(slot,1) || ids.has(id) || slots.has(slot) ||
        (thresholds.has(id) && lv!==1)) return [];
    ids.set(id,lv); slots.add(slot);
  }
  for(const [index,skill] of compiled.entries()) {
    const id=own(skill,'id');
    if(!integer(id,1) || actions.has(id)) return [];
    actions.set(id,index);
  }
  const dead=[];
  for(const [id,unlock] of thresholds) {
    if(stage>=unlock || !ids.has(id) || !actions.has(id)) continue;
    dead.push(actions.get(id));
  }
  return dead;
}
