// Local canvas only: no video downloads and no microphone access here.
function createGalaxy(canvas,getStream){
 const ctx=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let w=0,h=0,frame=0,raf=0,disposed=false,last=0,px=0,py=0,targetX=0,targetY=0,pulse=0,ac=null,source=null,analyser=null,attached=null;
 const particles=Array.from({length:innerWidth<700?650:1050},(_,i)=>{const r=Math.sqrt(Math.random());return {r,a:r*7.5+(i%3)*Math.PI*2/3+(Math.random()-.5)*.8,z:(Math.random()-.5)*.18,size:Math.random()*1.3+.25,phase:Math.random()*6.28}});
 const distant=Array.from({length:100},()=>({x:Math.random(),y:Math.random(),s:Math.random()+.3}));
 function resize(){w=canvas.clientWidth;h=canvas.clientHeight;let d=Math.min(devicePixelRatio||1,2);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)}
 function pointer(e){targetX=(e.clientX/w-.5)*2;targetY=(e.clientY/h-.5)*2}
 function tap(){pulse=1}
 function cleanupAudio(){source?.disconnect();source=null;analyser=null;attached=null;if(ac){ac.close().catch(()=>{});ac=null}}
 function draw(t){if(disposed)return;raf=requestAnimationFrame(draw);if(document.hidden||t-last<32)return;last=t;frame++;px+=(targetX-px)*.035;py+=(targetY-py)*.035;pulse*=.97;
 let level=0,stream=getStream?.();if(stream!==attached){cleanupAudio();if(stream){try{ac=new (window.AudioContext||window.webkitAudioContext)();source=ac.createMediaStreamSource(stream);analyser=ac.createAnalyser();analyser.fftSize=256;source.connect(analyser);attached=stream;ac.resume().catch(()=>{})}catch{cleanupAudio()}}}
 if(analyser){let b=new Uint8Array(analyser.fftSize);analyser.getByteTimeDomainData(b);level=Math.min(1,Math.sqrt(b.reduce((n,v)=>n+((v-128)/128)**2,0)/b.length)*5)}
 ctx.clearRect(0,0,w,h);const cx=w*.5+px*15,cy=h*(w<700?.30:.40)+py*12,R=Math.min(w*.61,h*.49);let glow=ctx.createRadialGradient(cx,cy,0,cx,cy,R);glow.addColorStop(0,'rgba(193,201,224,.18)');glow.addColorStop(.25,'rgba(97,118,168,.10)');glow.addColorStop(1,'rgba(45,58,90,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#c6cee0';distant.forEach(p=>{ctx.globalAlpha=.2;ctx.beginPath();ctx.arc(p.x*w+px*3,p.y*h+py*3,p.s,0,Math.PI*2);ctx.fill()});
 const time=reduce?0:t*.000018,settle=reduce?1:Math.min(1,frame/95);
 for(const p of particles){let a=p.a+time+p.r*px*.07,r=p.r*R*(1+(1-settle)*.8+level*.07+pulse*.05);let x=Math.cos(a)*r,y=Math.sin(a)*r*.36+p.z*R;let rot=-.34;let xx=x*Math.cos(rot)-y*Math.sin(rot),yy=x*Math.sin(rot)+y*Math.cos(rot);ctx.globalAlpha=(.25+.5*(1-p.r))*(.8+.2*Math.sin(p.phase+t*.001))*(.3+.7*settle)+level*.2;ctx.fillStyle=p.r<.22?'#e3e5ec':'#9faed1';ctx.beginPath();ctx.arc(cx+xx,cy+yy,p.size*(1+level*.6),0,Math.PI*2);ctx.fill()}
 ctx.globalAlpha=1;
 }
 resize();window.addEventListener('resize',resize);canvas.parentElement.addEventListener('pointermove',pointer);canvas.parentElement.addEventListener('pointerdown',tap);raf=requestAnimationFrame(draw);
 return ()=>{disposed=true;cancelAnimationFrame(raf);window.removeEventListener('resize',resize);canvas.parentElement?.removeEventListener('pointermove',pointer);canvas.parentElement?.removeEventListener('pointerdown',tap);cleanupAudio()};
}
