export const windowsMeters=2560;
export const scanRadius=120;
export const step=72/windowsMeters;
export const routes=[
 [[.30,.30],[.56,.42]],
 [[.30,.30],[.49,.57]]
];
export const start=()=>({x:.16,y:.20,heading:0,travel:0,logged:new Set()});
export function drive(state,dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
 const len=Math.hypot(dx,dy);if(!len)return;
 const clamp=x=>Math.max(.045,Math.min(.955,x));
 const x=clamp(state.x+dx/len*step),y=clamp(state.y+dy/len*step);
 state.travel+=Math.hypot(x-state.x,y-state.y)*windowsMeters;
 state.x=x;state.y=y;state.heading=Math.atan2(dy,dx);
}
export function target(state,site){
 const index=routes[site].findIndex((_,i)=>!state.logged.has(i));
 if(index<0)return null;
 const [x,y]=routes[site][index];
 return {index,x,y,distance:Math.hypot(x-state.x,y-state.y)*windowsMeters};
}
export function scanStation(state,site){
 const t=target(state,site);if(!t||t.distance>scanRadius)return false;
 state.logged.add(t.index);return true;
}
