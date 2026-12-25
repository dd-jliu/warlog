// Proof-only snapshot utility. Capture is used only inside modules that still
// own newly constructed plain graphs. It grants no registration or authority.
// Compare reference identity BEFORE reflecting on a nested object: an arbitrary
// Proxy or replacement cannot become the known original by matching fields.
const scalar=true, missing=Symbol('absent')
const shape=keys=>Object.fromEntries(keys.map(k=>[k,scalar]))
const row=keys=>[shape(keys)]
const hero={...shape(['id','level','star','weapon','hp','wp','unitIndex','unitType','summonId','awakenLv','maxHp']),
 reportHp:shape(['opening','max']),skills:row(['slot','skillId','skillLv']),gear:row(['equipId','equipLv','promote']),
 effects:row(['effectId','value']),weaponStrengthen:row(['slot','lv']),soldiers:[shape(['total'])]}
const unit={...shape(['index','unitType','heroId','hp','maxHp','level','rankLv','weapon','wp','awakenLv','summonId','soldiers']),
 skills:hero.skills,effects:hero.effects,weaponStrengthen:hero.weaponStrengthen,soldierBeforeStart:[shape(['total'])]}
const side={...shape(['npc','monster','soldiers','maxSoldierCount']),heroes:[hero],gorilla:scalar}
const player={...shape(['reportId','side','soldiers','maxSoldierCount','drone','ape','weaponStrengTotalLv']),heroes:[hero],gorilla:scalar,droneUnit:scalar}
const report={...shape(['id','type','version']),units:[unit],sides:[side]}
const primitive=v=>v===null||v===undefined||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)
const own=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);return !d?missing:Object.hasOwn(d,'value')?d.value:bad}
const bad=Symbol('accessor')
function capture(v,spec,depth=0){
 if(v===missing||primitive(v))return {primitive:true,value:v}
 if(v===bad||typeof v!=='object'||v===null||spec===scalar||depth>12)return null
 const arr=Array.isArray(v),proto=Object.getPrototypeOf(v)
 if(proto!==(arr?Array.prototype:Object.prototype))return null
 const ownKeys=Reflect.ownKeys(v)
 if(ownKeys.length>4097||ownKeys.some(k=>typeof k!=='string'))return null
 // Fixed schema arrays/recursive cells have no extra keys, holes or accessor.
 let keys,lookup
 if(arr){
  if(!Array.isArray(spec))return null
  const n=own(v,'length')
  if(!Number.isSafeInteger(n)||n<0||n>4096||ownKeys.length!==n+1)return null
  keys=Array.from({length:n},(_,i)=>String(i));lookup=()=>spec[0]
 }else{
  if(Array.isArray(spec))return null
  keys=Object.keys(spec);lookup=k=>spec[k]
 }
 const children=[]
 for(const k of keys){const a=capture(own(v,k),lookup(k),depth+1);if(!a||arr&&a.value===missing)return null;children.push([k,a])}
 return {object:v,proto,arr,keys:arr?ownKeys:null,children}
}
function matches(v,node){
 if(!node)return false
 if(node.primitive)return Object.is(v,node.value)
 // Known ordinary allocated identity first. No probe on unknown replacements.
 if(v!==node.object||Object.getPrototypeOf(node.object)!==node.proto||node.arr&&own(node.object,'length')!==node.children.length)return false
 if(node.keys){const k=Reflect.ownKeys(node.object);if(k.length!==node.keys.length||k.some((x,i)=>x!==node.keys[i]))return false}
 return node.children.every(([k,ch])=>matches(own(node.object,k),ch))
}
function values(a,b){
 if(!a||!b)return false
 if(a.primitive||b.primitive)return !!a.primitive&&!!b.primitive&&Object.is(a.value,b.value)
 return a.arr===b.arr&&a.children.length===b.children.length&&a.children.every(([k,ch],i)=>k===b.children[i][0]&&values(ch,b.children[i][1]))
}
function seal(n){if(n&&!n.primitive){n.children.forEach(c=>{seal(c[1]);Object.freeze(c)});Object.freeze(n.children);if(n.keys)Object.freeze(n.keys)}return n&&Object.freeze(n)}
const snap=(v,spec)=>{try{return seal(capture(v,spec))}catch{return null}}
export const snapshotAidReport=v=>snap(v,report)
export const snapshotAidPlayer=v=>snap(v,player)
export const snapshotAidLineup=v=>snap(v,[hero])
export const aidGraphCurrent=(v,n)=>{try{return matches(v,n)}catch{return false}}
export const aidGraphValuesEqual=values
