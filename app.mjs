import {aggregate, compare, terrainStats} from './terrain.mjs';
import {drive, routes, scanRadius, scanStation, start, target} from './rover.mjs';
const $=id=>document.getElementById(id), scene=$('scene'), ctx=scene.getContext('2d');
const camera={yaw:-.62,pitch:.62}, rovers=[start(),start()];let source,report,nav,current=0,everFlipped=false,drag=null,frame=0;
const fmt=(n,d=1)=>n.toFixed(d);
const colors=[[[86,56,39],[138,93,56],[188,142,84],[245,211,144]],[[66,48,46],[124,79,68],[175,112,74],[241,190,128]]];
function tint(level,shade){
 const pal=colors[current], t=Math.max(0,Math.min(.999,level))*3,i=Math.floor(t);
 return 'rgb('+pal[i].map((v,j)=>Math.round((v+(pal[i+1][j]-v)*(t-i))*shade)).join(',')+')';
}
function draw(){
 frame=0;if(!report||!ctx)return;
 const g=nav, box=scene.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2);
 if(box.width<10||box.height<10)return;
 const w=box.width,h=box.height,pw=Math.round(w*dpr),ph=Math.round(h*dpr);
 if(scene.width!==pw||scene.height!==ph){scene.width=pw;scene.height=ph;}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const n=g.size,stride=Math.max(1,Math.floor(n/27)),ids=[];
 for(let i=0;i<n-1;i+=stride)ids.push(i);ids.push(n-1);
 const cos=Math.cos(camera.yaw),sin=Math.sin(camera.yaw),cp=Math.cos(camera.pitch),sp=Math.sin(camera.pitch),scale=Math.min(w*.56,h*.91);
 const project=(x,y,z)=>{const X=x*cos-y*sin,Y=x*sin+y*cos,depth=Y*cp+z*sp;
  const k=1/(1+(depth*.17));return [w*.5+X*scale*k,h*.57+(Y*sp-z*cp)*scale*k,depth]};
 function polygon(points,fill,stroke){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.5;ctx.stroke();}}
 const xy=(i,j,z)=>project(i/(n-1)-.5,j/(n-1)-.5,z);
 const tiles=[], elev=(i,j)=>g.elevation[j*n+i], height=z=>(z-g.min)/(n*g.cell)*7.5, L=ids.length;
 for(let y=0;y<L-1;y++)for(let x=0;x<L-1;x++){
  const a=ids[x],b=ids[x+1],c=ids[y],e=ids[y+1],zz=[elev(a,c),elev(b,c),elev(b,e),elev(a,e)], pts=[[a,c],[b,c],[b,e],[a,e]].map(([u,v],i)=>xy(u,v,height(zz[i])));
  const dx=(zz[1]-zz[0]+zz[2]-zz[3])/(2*g.cell*(b-a)),dy=(zz[2]-zz[1]+zz[3]-zz[0])/(2*g.cell*(e-c)), grain=((x*17+y*13)%9-4)*.009,shade=Math.max(.57,Math.min(1.1,.88+(dx-dy)*.85+grain));
  tiles.push({pts,z:pts.reduce((s,p)=>s+p[2],0)/4,fill:tint((zz.reduce((s,v)=>s+v,0)/4-g.min)/Math.max(g.relief,1),shade)});
 }
 for(const [i,j,k,l] of [[0,0,n-1,0],[0,n-1,n-1,n-1],[0,0,0,n-1],[n-1,0,n-1,n-1]]){
  for(let q=0;q<L-1;q++){const a=ids[q]/(n-1),b=ids[q+1]/(n-1),point=p=>[Math.round(i+(k-i)*p),Math.round(j+(l-j)*p)], [x,y]=point(a),[u,v]=point(b);
    const pts=[xy(x,y,height(elev(x,y))),xy(u,v,height(elev(u,v))),xy(u,v,-.065),xy(x,y,-.065)];tiles.push({pts,z:pts.reduce((s,p)=>s+p[2],0)/4-.005,fill:current?'#473327':'#58402a'});
  }
 }
 ctx.lineWidth=1;ctx.strokeStyle='#4b4232';
 for(let u=-1;u<=1.01;u+=.2){for(const [p,q] of [[project(u,-1,-.12),project(u,1,-.12)],[project(-1,u,-.12),project(1,u,-.12)]]){ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();}}
 tiles.sort((a,b)=>a.z-b.z);
 for(const tile of tiles)polygon(tile.pts,tile.fill,'#1c343252');
 const rover=rovers[current];
 const ground=(u,v)=>{const X=Math.max(0,Math.min(n-1,u*(n-1))),Y=Math.max(0,Math.min(n-1,v*(n-1))),i=Math.floor(X),j=Math.floor(Y),a=X-i,b=Y-j,I=Math.min(i+1,n-1),J=Math.min(j+1,n-1);
  return (1-b)*((1-a)*elev(i,j)+a*elev(I,j))+b*((1-a)*elev(i,J)+a*elev(I,J));};
 const p=(u,v,z=0)=>project(u-.5,v-.5,height(ground(u,v))+z);
 routes[current].forEach(([u,v],i)=>{
  const P=p(u,v,.013),Q=p(u,v,.115),done=rover.logged.has(i),ink=done?'#a8e5c0':'#ffe18b';
  ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(P[0],P[1]);ctx.lineTo(Q[0],Q[1]);ctx.stroke();
  ctx.fillStyle=ink;ctx.beginPath();ctx.arc(P[0],P[1],4,0,2*Math.PI);ctx.fill();ctx.font='bold 12px monospace';ctx.fillText((done?'✓ ':'')+'S'+(i+1),Q[0]+5,Q[1]+2);
 });
 const c=Math.cos(rover.heading),sn=Math.sin(rover.heading),uv=(a,b)=>[rover.x+a*c-b*sn,rover.y+a*sn+b*c];
 const shape=(len,w,z)=>[[len,w],[-len,w],[-len,-w],[len,-w]].map(([a,b])=>p(...uv(a,b),z));
 polygon(shape(.027,.017,.003),'#211a17a8');
 for(const i of [-1,1])for(const j of [-1,1]){
   const q=p(...uv(i*.015,j*.018),.01);ctx.beginPath();ctx.arc(q[0],q[1],4,0,2*Math.PI);ctx.fillStyle='#17201d';ctx.fill();ctx.strokeStyle='#c5b799';ctx.lineWidth=1;ctx.stroke();
 }
 polygon(shape(.021,.013,.022),'#e1e9dd','#4f6758');
 polygon(shape(.011,.01,.041),'#4e7688','#d3e9d8');
 const front=p(...uv(.021,0),.028);ctx.fillStyle='#fff0a3';ctx.beginPath();ctx.arc(front[0],front[1],2.2,0,2*Math.PI);ctx.fill();
 $('travel').textContent=Math.round(rover.travel)+' m driven';$('altitude').textContent=Math.round(ground(rover.x,rover.y))+' m elevation';

}
function repaint(){if(!frame)frame=requestAnimationFrame(draw)}
function mission(){
 const marks=rovers.reduce((n,r)=>n+r.logged.size,0), station=target(rovers[current],current);
 $('mission-scan').classList.toggle('done',marks===4);$('mission-flip').classList.toggle('done',everFlipped);
 $('scan').disabled=!station||station.distance>scanRadius;
 $('scan').textContent=!station?'Site surveyed':station.distance>scanRadius?'Out of scan range':'Scan station';
 if(station){
   const r=rovers[current], ns=Math.abs(station.y-r.y)>.03?(station.y<r.y?'N':'S'):'', ew=Math.abs(station.x-r.x)>.03?(station.x<r.x?'W':'E'):'';
   $('station').textContent='Station '+(station.index+1)+' · '+Math.round(station.distance)+' m '+ns+ew+(station.distance<=scanRadius?' · In range':'');
 }else $('station').textContent='Both stations logged on this site.';
 $('mission').textContent=marks===4&&everFlipped?'Expedition complete. Download your field report.':marks===4?'4/4 stations logged. Try 80 m to test the ranking.':marks+'/4 stations logged. '+(!station?'Switch to the other site.':'Follow the station marker.');
}
function move(dx,dy){drive(rovers[current],dx,dy);mission();repaint();}
function scan(){scanStation(rovers[current],current);mission();repaint();}

function render(){
 const factor=Number($('resolution').value),weight=Number($('weight').value),patch=$('window').value;
 report=compare(source,factor,patch,weight);everFlipped||=report.reversal;
 const full=aggregate(source[current],factor);nav={...full,...terrainStats(full)};
 $('weight-label').value=weight+'%';
 const g=report.samples[current];$('place').textContent=g.name;$('coords').textContent=g.country+' / '+g.lat.toFixed(3)+'°, '+g.lon.toFixed(3)+'° center';scene.setAttribute('aria-label','3D rover terrain near '+g.name+' at '+g.cell+' meter cells. Use W A S D to drive, Space to scan, or arrow keys to orbit.');
 for(const el of document.querySelectorAll('[data-site]'))el.setAttribute('aria-pressed',String(Number(el.dataset.site)===current));
 $('results').replaceChildren(...report.samples.map(y=>{const row=document.createElement('tr');for(const [i,value] of [y.name,fmt(y.p90,2)+'°',fmt(y.relief)+' m',fmt(y.score)].entries()){const td=document.createElement(i?'td':'th');if(!i)td.scope='row';td.textContent=value;row.append(td);}return row;}));
 const label=report.winner===null?'The two samples are tied.':report.samples[report.winner].name+' has the higher terrain index.';
 const context=report.reversal?' The order reverses versus the full 40 m window at this weight.':factor!==1||patch!=='full'?' No reversal versus the full 40 m window at this weight.':' This is the full-window reference; try 80 m.';
 $('finding').textContent=g.cell+' m · '+label+context;
 mission();repaint();
}
function rotate(y,p=0){camera.yaw+=y;camera.pitch=Math.max(.25,Math.min(1.18,camera.pitch+p));repaint();}
try {
 const res=await fetch('./terrain.json');if(!res.ok)throw Error('Data not available');
 source=await res.json();$('lab').hidden=false;$('loading').hidden=true;render();
 document.querySelectorAll('[data-site]').forEach(el=>el.addEventListener('click',()=>{current=Number(el.dataset.site);render();}));
 for(const id of ['resolution','window'])$(id).addEventListener('change',render);
 $('weight').addEventListener('input',render);
 $('scan').addEventListener('click',scan);
 document.querySelectorAll('[data-drive]').forEach(el=>{el.addEventListener('click',()=>move(...el.dataset.drive.split(',').map(Number)));});
 $('left').addEventListener('click',()=>rotate(-.21));$('right').addEventListener('click',()=>rotate(.21));$('reset').addEventListener('click',()=>{camera.yaw=-.62;camera.pitch=.62;repaint();});
 scene.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];scene.setPointerCapture(e.pointerId);});
 scene.addEventListener('pointermove',e=>{if(!drag)return;rotate((e.clientX-drag[0])*.008,(e.clientY-drag[1])*.006);drag=[e.clientX,e.clientY];});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(event,()=>drag=null);
 window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,select,textarea,button,a'))return;const v={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]}[e.key.toLowerCase()];if(v){e.preventDefault();move(...v);return;}if(e.code==='Space'&&e.target===scene){e.preventDefault();scan();return;}const dir={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];if(dir&&e.target===scene){e.preventDefault();rotate(...dir);}});
 new ResizeObserver(repaint).observe(scene);
 $('export').addEventListener('click',()=>{
  const lines=['site,cell_m,patch,slope_weight_pct,p90_degrees,relief_m,terrain_index,stations_logged,meters_driven',...report.samples.map((g,i)=>[g.name,g.cell,$('window').value,$('weight').value,fmt(g.p90,4),fmt(g.relief,4),fmt(g.score,4),rovers[i].logged.size,Math.round(rovers[i].travel)].join(','))];
  const href=URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'text/csv'}));const a=document.createElement('a');a.href=href;a.download='nexora-field-report.csv';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
 });
}catch(e){$('loading').hidden=false;$('loading').textContent='The field grids could not load. Reload to try again.';console.error(e);}
