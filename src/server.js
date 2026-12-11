import html from './page.html'
import js from './.build/client.txt'
import { prefix } from './prefix.js'

const recent = new Map()
export default {async fetch(req){
 const path=new URL(req.url).pathname
 if(req.method!=='GET')return new Response(null,{status:405})
 if(path==='/app.js'||path==='/'||path==='/report')return new Response(path==='/app.js'?js:html,{headers:{'content-type':path==='/app.js'?'application/javascript; charset=utf-8':'text/html; charset=utf-8','cache-control':'private,no-store'}})
 const id=path.match(/^\/data\/(\d{19})$/)?.[1]
 if(!id)return new Response(null,{status:404})
 const now=Date.now(); for(const [k,t] of recent)if(now-t>60000)recent.delete(k)
 if(recent.size>=8||recent.has(id))return new Response(null,{status:429})
 recent.set(id,now)
 try{
 const res=await fetch('https://lastwar-fight-report-s3.akamaized.net/report/'+prefix(id)+'/'+id+'.bin',{redirect:'error'})
 if(!res.ok)return Response.json({source:'cdn',status:res.status},{status:res.status,headers:{'cache-control':'no-store'}})
 return new Response(res.body,{headers:{'content-type':'application/octet-stream','cache-control':'private, max-age=3600'}})
 }catch{return new Response(null,{status:502})}
}}
