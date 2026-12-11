export function prefix(id){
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
