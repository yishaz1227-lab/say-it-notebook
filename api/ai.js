import {authorized,performAI,ServiceError} from '../server/ai-service.mjs';
export const config={maxDuration:60};
const requests=new Map();
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 const configured=!!(process.env.DEEPSEEK_API_KEY&&process.env.AI_ACCESS_CODE&&process.env.AI_ENABLED==='true');
 if(req.method==='GET')return res.status(200).json({configured,requiresAccessCode:true,provider:'DeepSeek'});
 if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return res.status(405).json({error:'不支持的请求方式'})}
 const allowed=new Set(['https://www.sayitdiary.cloud','https://sayitdiary.cloud','https://say-it-notebook.vercel.app']);if(process.env.VERCEL_URL)allowed.add('https://'+process.env.VERCEL_URL);if(process.env.NODE_ENV!=='production'){allowed.add('http://127.0.0.1:5201');allowed.add('http://localhost:5201')}
 if(!allowed.has(req.headers.origin))return res.status(403).json({error:'请从开口日记网站使用 AI'});
 if(!configured)return res.status(503).json({error:'AI 尚未启用，录音和文字仍可正常保存'});
 if(!authorized(req.headers['x-sayit-access'],process.env.AI_ACCESS_CODE))return res.status(401).json({error:'请填写有效的 AI 体验码'});
 const ip=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0],now=Date.now();for(const[k,v]of requests)if(v.reset<now)requests.delete(k);let bucket=requests.get(ip);if(!bucket){bucket={n:0,reset:now+60000};requests.set(ip,bucket)}if(++bucket.n>20||requests.size>5000){res.setHeader('Retry-After','60');return res.status(429).json({error:'请求较多，请一分钟后再试'})}
 try{if(!String(req.headers['content-type']).includes('application/json'))throw new ServiceError(415,'需要 JSON 请求');const size=Number(req.headers['content-length']);if(size>3700000)throw new ServiceError(413,'音频片段太大');const body=typeof req.body==='string'?JSON.parse(req.body):req.body;if(JSON.stringify(body||{}).length>3700000)throw new ServiceError(413,'请求太大');return res.status(200).json(await performAI(body))}catch(e){return res.status(e instanceof ServiceError?e.status:500).json({error:e instanceof ServiceError?e.message:'请求未完成，请重试；原记录未改变'})}
}
