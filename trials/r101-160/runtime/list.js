import {ActionFormData,ModalFormData} from '@minecraft/server-ui';
import {sliderTitle,chosen,rowText} from './data.js';
import {visibleRow} from './model.js';
export async function start(s){
  s.limit=1800;
  const {n,m,p}=s;
  if(n===117){
    let selected=4328;
    const ids=Array.from({length:10000},(_,i)=>i+1);
    for(const [name,rows] of [['initial',ids],['reverse',[...ids].reverse()],['even',ids.filter(v=>v%2===0)],['odd',ids.filter(v=>v%2)],['return',ids]]){
      if(!s.active())return;
      const idx=m==='A'?4327:Math.max(0,rows.indexOf(selected));
      const view=rows.slice(idx,idx+10);
      const r=await view.reduce((f,id)=>f.button('ID '+id),new ActionFormData().title(name+' / '+selected)).show(p);
      if(r.canceled)return s.end('cancel');
      if(name==='initial')selected=view[r.selection];
      s.log('page',{name,selected,first:view[0],exists:rows.includes(selected),picked:view[r.selection]});
    }
  }else if((n===103&&m!=='A')||(n===104&&m==='C')){
    let first=4320;
    if(n===103){
      const parts=m==='B'?[100,100]:[10,100,10];
      const r=await parts.reduce((f,len,i)=>f.slider('Index '+i,0,len-1,{valueStep:1}),new ModalFormData().title('Range')).show(p);
      if(r.canceled||!s.active())return s.end('cancel');
      first=r.formValues.reduce((v,x,i)=>v*parts[i]+x,0);
    }
    const f=new ActionFormData().title('Rows '+first);
    for(let i=0;i<Math.min(10,10000-first);i++)f.button(rowText(first+i));
    const r=await f.show(p);
    s.log('row',{first,id:r.canceled?null:visibleRow(first,r.selection)});
  }else{
    const f=new ModalFormData().title(sliderTitle(10000)).slider('R',0,9990,{valueStep:1,defaultValue:n===104?4320:0});
    for(let i=0;i<10;i++)f.toggle('');
    const r=await f.show(p);
    s.log('slider',{canceled:r.canceled,raw:r.formValues,ids:r.canceled?[]:chosen(r.formValues,10000).map(x=>x+1)});
  }
  s.end('done');
}
