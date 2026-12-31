import {readFile,writeFile,mkdir,copyFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const root=resolve('blue'),out=resolve('dist/vercel');
await mkdir(out+'/legacy',{recursive:true});await copyFile(out+'/index.html',out+'/legacy/index.html');
const files=(await readdir(root+'/assets')).filter(f=>!['guitar-printed.png','printed-cover.jpg'].includes(f));const hash=createHash('sha256');for(const f of files)hash.update(await readFile(root+'/assets/'+f));const assetPath='/edition/'+hash.digest('hex').slice(0,12)+'/';await mkdir(out+assetPath,{recursive:true});for(const f of files)await copyFile(root+'/assets/'+f,out+assetPath+f);
let html=await readFile(root+'/index.html','utf8');
// Inline tiny masks so icons cannot disappear while another request completes.
const textures={};for(const name of ['ink-mask.svg','ink-wear.svg'])textures[name]='data:image/svg+xml;base64,'+(await readFile(root+'/assets/'+name)).toString('base64');


for(const name of ['style.css','editorial.css']){let css=await readFile(root+'/'+name,'utf8');for(const [file,data] of Object.entries(textures))css=css.replaceAll('assets/'+file,data);css=css.replaceAll('assets/heading.woff2','data:font/woff2;base64,'+(await readFile(root+'/assets/heading.woff2')).toString('base64'));css=css.replaceAll('assets/',assetPath);html=html.replace(`<link rel="stylesheet" href="${name}">`,`<style>${css.replace(/<\/style/gi,'<\\/style')}</style>`)}
for(const name of ['galaxy.js','legacy-import.js','app.js','ai-client.js']){const js=(await readFile(root+'/'+name,'utf8')).replaceAll('assets/',assetPath);html=html.replace(`<script src="${name}"></script>`,`<script>${js.replace(/<\/script/gi,'<\\/script')}</script>`)}
const old=await readFile('vercel/index.html','utf8');const init=[...old.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes('posthog.init('));
if(!init)throw Error('Missing existing analytics bootstrap');
const privacy=await readFile('public/posthog-options.js','utf8');
const analytics=`if(!new URLSearchParams(location.search).has('demo'))setTimeout(()=>{${privacy}\n${init}\nposthog.set_config({autocapture:false,capture_pageview:true,disable_session_recording:true});const labels={diaryNew:'记一条',recAction:'录音操作',recPause:'暂停或继续录音',saveEntry:'保存日记',saveTake:'保存练习录音',generateAI:'生成AI整理',createBook:'新建月合集'};document.addEventListener('click',e=>{const b=e.target.closest('button');const label=b&&(labels[b.id]||({diary:'日记',scenes:'准备',tasks:'待办'})[b.dataset.nav]);if(label)posthog.capture('button_clicked',{button_name:label,edition:'blue'});});},1500);`;
html=html.replace('</body>',`<script>${analytics.replace(/<\/script/gi,'<\\/script')}</script></body>`).replace('<title>sayit / 把声音留在时间里</title>','<title>开口日记 · sayit</title><meta name="description" content="用声音记录生活，给过去与未来的自己留言，也为重要的话提前准备。"><meta name="sayit-release" content="blue-ai-20261231"><link rel="icon" href="/favicon.svg" type="image/svg+xml">');
const startStyles='<style>html,body{margin:0;background:#faf8ef;color:#293f86}.startup{box-sizing:border-box;min-height:100svh;padding:40px 24px;text-align:center;font-family:system-ui,sans-serif;display:flex;flex-direction:column;justify-content:center;align-items:center}.startup-logo{font:italic 40px Georgia,serif;position:absolute;top:30px;left:28px}.startup-stars{font-size:38px;letter-spacing:14px;margin-bottom:28px}.startup h1{font-size:26px;font-weight:400;margin:0 0 20px}.startup p{font-size:14px;opacity:.7}</style>';
const styles=[...html.matchAll(/<style>[\s\S]*?<\/style>/g)].map(m=>m[0]).join('');html=html.replace(/<style>[\s\S]*?<\/style>/g,'').replace('</head>',startStyles+'</head>').replace('<dialog id="dialog">',styles+'<dialog id="dialog">');
await writeFile(out+'/index.html',html);await writeFile(out+'/release.json',JSON.stringify({edition:'blue-ai',builtAt:new Date().toISOString()}));console.log('Blue edition built; original app retained at /legacy/.');
