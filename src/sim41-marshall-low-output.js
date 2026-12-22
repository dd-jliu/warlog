import {heroes} from './dict/heroes.js'
import {isMarshallLowEstimate} from './sim41-marshall-low-command.js'
const copy={
 en:(p,s)=>'Skill-table estimate: living allied heroes gain +'+p+' attack for '+s+' seconds. Not confirmed by battle reports.',
 zh:(p,s)=>'技能表估算：存活的己方英雄获得 +'+p+' 攻击，持续 '+s+' 秒；尚未经实战战报确认。',
 de:(p,s)=>'Schätzung aus den Fähigkeitstabellen: Lebende verbündete Helden erhalten '+s+' Sekunden lang +'+p+' Angriff. Nicht durch Kampfberichte bestätigt.'
}
const partial={en:' Attack applied; the +10% crit-rate effect is not simulated.',
 zh:' 已计入攻击加成；未模拟 +10% 暴击率。',de:' Der Angriff ist berücksichtigt; +10 % Krit-Chance werden nicht simuliert.'}
export function marshallLowNotes(entries,lang='en',skillName=()=>''){
 const loc=Object.hasOwn(copy,lang)?lang:'en',percent=new Intl.NumberFormat(loc,{style:'percent',maximumFractionDigits:2})
 return (entries??[]).filter(r=>isMarshallLowEstimate(r)&&(r.side===0||r.side===1)&&Number.isSafeInteger(r.slot)&&r.slot>=1&&r.slot<=5)
  .map(r=>{const title=skillName(r.skillId,loc)
   return 'AB'[r.side]+' '+(heroes[r.heroId]?.[loc]||'Marshall')+(title&&!title.startsWith('#')?' · '+title:'')+
    (loc==='zh'?'：':': ')+copy[loc](percent.format(r.attackBps/10000),r.windowMs/1000)+(r.critRateNotSimulated?partial[loc]:'')})
}
