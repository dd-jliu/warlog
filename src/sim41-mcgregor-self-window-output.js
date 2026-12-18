import { isV41McGregorSelfWindow } from './sim41-mcgregor-self-window.js'

const text={
  zh:{hero:'麦格雷戈',skill:'乘胜追击',duration:(from,to)=>'专武 30 级，自身减伤持续时间 '+from+' → '+to+' 秒。'},
  en:{hero:'McGregor',skill:'Winning Pursuit',duration:(from,to)=>'Exclusive weapon Lv. 30, self damage reduction: '+from+' → '+to+' seconds.'},
  de:{hero:'McGregor',skill:'Nachsetzen',duration:(from,to)=>'Spezialwaffe Stufe 30, Dauer der eigenen Schadensreduktion: '+from+' → '+to+' Sekunden.'}
}

export function v41McGregorSelfWindowNotes(applied,lang){
  const locale=Object.hasOwn(text,lang)?lang:'en', c=text[locale]
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:3})
  return (applied??[]).filter(isV41McGregorSelfWindow).map(row=>
    'AB'[row.side]+' '+c.hero+' · '+c.skill+(locale==='zh'?'：':': ')+
    c.duration(number.format(row.fromMs/1000),number.format(row.toMs/1000)))
}
