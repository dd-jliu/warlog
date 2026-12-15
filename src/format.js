export const esc = s=>String(s??'—').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';')
export const fmt = n=>n==null?'—':Math.abs(n)>=1e6?(n/1e6).toFixed(2)+'M':Number(n).toLocaleString('en-US')
export const range = n=>Array.from({length:n},(_,i)=>i)

// The game uses a small colour-tag syntax in some names. Escape the whole
// value before allowing only paired tags with a six-digit hexadecimal colour.
export const gameColorText = value => esc(value).replace(
  /&#60;color=(#[0-9a-f]{6})&#62;([\s\S]*?)&#60;\/color&#62;/gi,
  '<span style="color:$1">$2</span>'
)
