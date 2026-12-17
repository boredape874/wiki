import {ActionFormData,CustomForm,ObservableString} from '@minecraft/server-ui';
import {write} from './model.js';
let state={version:0,value:0};
export async function start(s){
  const {p,m,n}=s;
  s.limit=1800;
  if(n===109&&m==='A'){
    for(let page=0;s.active()&&page<10;page++){
      const r=await new ActionFormData().title('Page '+page).button('Next').show(p);
      s.log('response',{page,cancel:r.cancelationReason});
      if(r.canceled)break;
    }
  }else{
    const line=new ObservableString('loading');
    const form=new CustomForm(p,s.key).label(line);
    if(n===108){
      s.line=line;s.selected='iron';
      s.burst=[1,10,100].includes(+s.args[0])?+s.args[0]:1;
      for(const id of ['iron','gold'])form.button(id,()=>{if(s.active()){s.selected=id;s.log('pick',id)}});
    }else if(n===109){
      let page=0;
      line.setData('Page 0');
      form.button('Next',()=>{if(s.active()){line.setData('Page '+ ++page);s.log('page',page)}});
    }else{
      let snap;
      const refresh=()=>{snap=state;line.setData(JSON.stringify(snap));s.log('read',snap)};
      refresh();
      form.button('Read',()=>{if(s.active())refresh()}).button('+1',()=>{
        if(!s.active())return;
        const before=state;
        state=write(state,snap.version,snap.value+1,m==='B');
        s.log('commit',{snap,before,state,accepted:state!==before});
        line.setData((state===before?'STALE ':'OK ')+JSON.stringify(state));
      });
    }
    await form.closeButton().show();
  }
  s.end('closed');
}
export function tick(s){
  if(!s.line||(s.m==='A'&&s.snapshot))return;
  const inv=s.p.getComponent('minecraft:inventory').container,counts={iron:0,gold:0};
  for(let i=0;i<inv.size;i++){
    const it=inv.getItem(i);
    for(const id in counts)if(it?.typeId==='minecraft:'+id+'_ingot')counts[id]+=it.amount;
  }
  const rows=Object.entries(counts).filter(([,v])=>v).sort((a,b)=>b[1]-a[1]);
  const text=JSON.stringify(rows)+' selected='+s.selected+(counts[s.selected]?'':' missing');
  if(text!==s.snapshot){s.snapshot=text;s.log('inventory',text)}
  for(let j=0;j<s.burst;j++)s.line.setData(text+' '+s.t+'.'+j);
}
