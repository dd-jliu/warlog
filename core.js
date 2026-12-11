function prefix(id){
 const b=new Uint8Array(64); b.set(new TextEncoder().encode(id)); b[id.length]=128;b[56]=id.length*8
 const v=new DataView(b.buffer)
 let a=0x67452301,d=0x10325476,c=0x98badcfe,x=0xefcdab89
 for(let i=0;i<64;i++){
 const h=i>>4,j=[i,5*i+1,3*i+5,7*i][h]%16,s=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21][h*4+i%4]
 const f=[x&c|~x&d,d&x|~d&c,x^c^d,c^(x|~d)][h],u=a+f+v.getUint32(j*4,true)+Math.floor(Math.abs(Math.sin(i+1))*4294967296)
 ;[a,x,c,d]=[d,(x+((u<<s)|(u>>>(32-s))))|0,x,c]
 }
 return ((a+0x67452301)&255).toString(16).padStart(2,'0')
}
function read(bytes){
 let i=0;const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.length),string=new TextDecoder()
 function n(){let v=0n;for(let j=0;j<10&&i<bytes.length;j++){let b=bytes[i++];v|=BigInt(b&127)<<BigInt(7*j);if(b<128)return v}throw Error('数据不完整')}
 function parse(end,name,level=0){
 if(end>bytes.length||level>35)throw Error('格式不支持')
 let o={},def=schema[name]||{}
 while(i<end){
 let tag=Number(n()),w=tag&7,[k,t,sub,multi]=def[tag>>>3]||[],v
 if(w==0){let val=n(); v=t===3||t===4?String(val):t===8?!!Number(val):Number(BigInt.asIntN(32,val))}
 else if(w===5){v=t===2?dv.getFloat32(i,true):dv.getUint32(i,true);i+=4}
 else if(w===1){v=dv.getFloat64(i,true);i+=8}
 else if(w===2){let len=Number(n()),stop=i+len;if(stop>end)throw Error('文件长度错误')
 if(k==='actions'){o.count=(o.count||0)+1;i=stop;continue}
 if(t===11)v=parse(stop,sub,level+1)
 else if(t===9)v=string.decode(bytes.subarray(i,stop))
 else if(multi&&[3,4,5,13,14].includes(t)){while(i<stop)(o[k]??=[]).push(Number(n()));continue}
 i=stop
 }else throw Error('不是支持的战报格式')
 if(k&&v!==undefined){if(multi)(o[k]??=[]).push(v);else o[k]=v}
 }return o}
 let r=parse(bytes.length,'.protobuf.LwBattleReport')
 if(!r.uuid||r.player?.length!==2||r.units?.filter(x=>x.unitType===1).length!==10)throw Error('仅支持双方各 5 名英雄的单场 PvP 回放')
 return {id:r.uuid,duration:(r.totalTime||r.detail?.actions?.at(-1)?.time||60000)/1000,sides:r.player.map((p,j)=>{
 let get=i=>r.units.find(x=>x.index===i),dr=get(11+j),ap=get(13+j),pr=p.progress||{}
 return {lost:p.soldierLost?.reduce((n,t)=>n+(t.lost||0),0),name:p.user?.name||['进攻方','防守方'][j],server:p.user?.srcServerId,power:p.totalHeroPower,tech:pr.sciencePower,science:pr.science,scienceEffects:pr.scienceEffects,decor:pr.decoPower,form:pr.formationEquipPower,chip:p.chipTotalLevel,droneSkin:dr?.skinId,drone:dr?.heroLevel,chips:dr?.skillChipInfos,ape:ap?.rankLv,gorilla:ap?.unitType===4?{name:ap.name,hp:ap.hpBeforeStart||ap.maxHp,damage:ap.stat?.damage,power:pr.dominator?.power,skills:ap.skillInfos}:null,soldiers:p.soldierCountBeforeStart,heroes:Array.from({length:5},(_,z)=>{
 const u=get(j*5+1+z);if(u?.unitType!==1)throw Error('不支持的阵容布局')
 return {id:u.heroId,name:names[u.heroId]||'#'+u.heroId,level:u.heroLevel,star:u.rankLv,hp:Number(u.hpBeforeStart||u.maxHp),weapon:u.weaponLevel||0,wp:u.weaponPower,gear:(u.equipInfos||[]).sort((a,b)=>slot(a)-slot(b)),skills:u.skillInfos,effects:u.effects,damage:u.stat?.damage||0,crit:u.stat?.critNum||0}
 })}})}
}
function slot(g){return Math.floor(g.equipId/100)%10}
