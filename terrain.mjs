export function aggregate(g, factor){
 if(!Number.isInteger(factor)||factor<1||g.size%factor) throw new RangeError('Factor must divide grid width');
 const size=g.size/factor, elevation=[];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  let s=0;
  for(let j=0;j<factor;j++)for(let i=0;i<factor;i++)s+=g.elevation[(y*factor+j)*g.size+x*factor+i];
  elevation.push(s/(factor*factor));
 }
 return {...g,size,cell:g.cell*factor,elevation};
}
export function terrainStats(g){
 if(g.size<3||g.elevation.length!==g.size*g.size||!(g.cell>0)||!g.elevation.every(Number.isFinite))throw new RangeError('Invalid grid');
 const a=g.elevation,n=g.size,slopes=[];
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
  const i=y*n+x,dx=(a[i+1]-a[i-1])/(2*g.cell),dy=(a[i+n]-a[i-n])/(2*g.cell);
  slopes.push(Math.atan(Math.hypot(dx,dy))*180/Math.PI);
 }
 slopes.sort((a,b)=>a-b);
 const q=p=>{const t=(slopes.length-1)*p,k=Math.floor(t);return slopes[k]+(slopes[Math.min(k+1,slopes.length-1)]-slopes[k])*(t-k)};
 const min=Math.min(...a),max=Math.max(...a);
 return {min,max,relief:max-min,p90:q(.9),median:q(.5),sample:slopes.length};
}

export function crop(g, window){
 if(window==='full') return g;
 if(!['west','east'].includes(window)||g.size%4) throw new RangeError('Invalid sampling window');
 const size=g.size/2,x0=window==='east'?size:0,y0=g.size/4,elevation=[];
 for(let y=y0;y<y0+size;y++)elevation.push(...g.elevation.slice(y*g.size+x0,y*g.size+x0+size));
 return {...g,size,elevation};
}
export function compare(sites, factor=1, window='full', weight=100){
 if(sites.length!==2||!Number.isFinite(weight)||weight<0||weight>100)throw new RangeError('Invalid comparison');
 const references=sites.map(terrainStats),refSlope=Math.max(...references.map(s=>s.p90),1),refRelief=Math.max(...references.map(s=>s.relief),1);
 const samples=sites.map(g=>{g=aggregate(crop(g,window),factor);const stats=terrainStats(g);return {...g,...stats,score:100*((weight/100)*stats.p90/refSlope+(1-weight/100)*stats.relief/refRelief)};});
 const decide=a=>Math.abs(a[0]-a[1])<.001?null:a[0]>a[1]?0:1;
 const base=decide(references.map(x=>100*((weight/100)*x.p90/refSlope+(1-weight/100)*x.relief/refRelief)));
 const winner=decide(samples.map(x=>x.score));
 return {samples,winner,base,reversal:winner!==null&&base!==null&&winner!==base};
}
