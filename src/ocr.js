import { fonts } from './fonts.js'
export async function scan(file){
 let img=await createImageBitmap(file),c=document.createElement('canvas'),w=c.width=706,h=c.height=Math.round(img.height*w/img.width)
 if(h>5500)throw Error('请先裁剪战报截图')
 let ctx=c.getContext('2d');ctx.drawImage(img,0,0,w,h);img.close()
 let data=ctx.getImageData(0,0,w,h).data
 let best=1,id=''
 for(let cut of [170,145,190]){
 const dark=(x,y)=>data[(y*w+x)*4+1]<cut
 let start=0
 for(let y=0;y<h;y++){
 let count=0;for(let x=310;x<580;x++)count+=dark(x,y)
 if(count>8&&count<250){if(!start)start=y;continue}
 if(start&&y-start>=13&&y-start<=26){
 let runs=[],a=0
 for(let x=265;x<635;x++){
 let n=0;for(let k=start;k<y;k++)n+=dark(x,k)
 if(n>2){if(!a)a=x}else if(a){if(x-a>=5)runs.push([a,x]);a=0}
 }
 if(runs.length>=19){
 let score=0,res=''
 for(let [l,r] of runs.slice(-19)){
 let top=Math.max(0,start-3),bot=Math.min(h,y+3)
 const blank=j=>{for(let x=l;x<r;x++)if(dark(x,j))return false;return true}
 while(top<bot&&blank(top))top++;while(bot>top&&blank(bot-1))bot--
 let bits=''
 for(let i=0;i<16;i++)for(let j=0;j<12;j++)bits+=+dark(l+Math.floor((j+.5)*(r-l)/12),top+Math.floor((i+.5)*(bot-top)/16))
 let min=1e5,digit=''
 for(let [d,ratio,t] of fonts){let err=Math.abs(ratio-(r-l)/(bot-top))*80;for(let i=0;i<192;i++)err+=bits[i]!=t[i];if(err<min){min=err;digit=d}}
 score+=min;res+=digit
 }
 if(score/3648<best){best=score/3648;id=res}
 }
 }start=0
 }}
 if(best>.25||id.length!==19)throw Error('没有识别到 19 位 ID，请使用含底部编号的完整竖屏战报截图或手动输入')
 return id
}
