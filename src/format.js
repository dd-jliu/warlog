export const esc = s=>String(s??'—').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';')
export const fmt = n=>n==null?'—':Math.abs(n)>=1e6?(n/1e6).toFixed(2)+'M':Number(n).toLocaleString('en-US')
export const range = n=>Array.from({length:n},(_,i)=>i)
