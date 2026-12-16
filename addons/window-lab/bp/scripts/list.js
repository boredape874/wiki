// All IDs are one-based. Search matches the decimal part of the label.
export const initial=()=>({start:0,desc:false,query:'',selected:0,tab:0,revision:0});
export function restore(text){
  try {
    const v=JSON.parse(text);
    if(Number.isInteger(v.start)&&v.start>=0&&v.start<10000 && typeof v.desc==='boolean' &&
      typeof v.query==='string'&&/^\d{0,5}$/.test(v.query)&&[0,1].includes(v.tab)&&
      Number.isInteger(v.selected)&&v.selected>=0&&v.selected<=10000&&Number.isInteger(v.revision)) return v;
  } catch {}
  return initial();
}
export function view(s){
  // Direct arithmetic for unfiltered windows. Build a matching index for searches only.
  const step=s.tab?2:1;
  const index=[];
  if(s.query) for(let id=step;id<=10000;id+=step) if(String(id).includes(s.query))index.push(id);
  const n=s.query?index.length:10000/step;
  const at=i=>{
    if(i<0||i>=n) return 0;
    const k=s.desc?n-i-1:i;
    return s.query?index[k]:(k+1)*step;
  };
  s.start=Math.min(Math.max(0,s.start),Math.max(n-8,0));
  const buffer=Array.from({length:12},(_,i)=>at(s.start+i-2));
  return {n,buffer,ids:buffer.slice(2,10).filter(Boolean)};
}
export function act(s,key){
  const n=view(s).n;
  if(key==='next') s.start+=8;
  if(key==='prev') s.start-=8;
  if(key==='down') s.start++;
  if(key==='up') s.start--;
  if(key==='end') s.start=n;
  if(key==='home') s.start=0;
  if(key==='reverse'){s.start=n-8-s.start;s.desc=!s.desc;}
  if(key==='tab'){s.tab=1-s.tab;s.start=0;}
  if(key==='refresh')s.revision++;
  return view(s);
}
export const frame=v=>'W1:'+v.ids.map(id=>String(id).padStart(5,'0')).join('').padEnd(40,'0');
