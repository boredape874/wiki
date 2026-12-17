export const signature=x=>[Math.floor(x*120/10000),Math.floor(x/100),Number(x<2500)].join('/');
export const gray=x=>x^(x>>1);
export const stamp=(id,x,z)=>[id,x,z].join(':');
export const write=(state,version,value,guard)=>guard&&version!==state.version?state:{version:state.version+1,value};
export const decode=(v,format)=>format==='C'? [v&1,(v>>1)&1,(v>>2)&1]:[...v.replaceAll('/','')].map(Number);
export const digits=n=>String(n).padStart(4,'0');
export const visibleRow=(start,row)=>Math.min(9999,start+row)+1;
export function guard(mode,i){
  return ({A:[[0,10],[0,11],[0,10],[0,12]],B:[[0,998],[0,999],[1,1],[0,998],[1,2]],C:[[0,999],[0,0],[0,500],[0,499],[0,999]]})[mode][i];
}
export function signal(n,m,t){
  const phase=Math.floor(t/20)%4;
  switch(n){
    case 101:return t*11+1850;
    case 102:{
      const points=[20,80,40,95,10],i=Math.min(4,Math.floor(t%40/2));
      return m==='C'&&i<4&&t%2?(points[i]+points[i+1])/2:points[i];
    }
    case 110:case 120:return phase;
    case 116:return Math.floor(t/(m==='A'?40:3))%2;
    case 118:return phase%2;
    case 119:{
      const a=[99,100,1000,9],x=a[phase],y=a[(phase+3)%4];
      return m==='B'?Math.round(y+(x-y)*Math.min(1,t%20/10)):x;
    }
    default:return t%100;
  }
}
