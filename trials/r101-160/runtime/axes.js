import {ActionFormData,ModalFormData} from '@minecraft/server-ui';
export async function start(s){
  const f=s.n===156?new ModalFormData().title('Axes').slider('X',0,100,{defaultValue:50,valueStep:1}).slider('Y',0,100,{defaultValue:50,valueStep:1}):new ActionFormData().title('Scroll');
  if(s.n===157)for(let i=0;i<60;i++)f.button('Mark '+i);
  const r=await f.show(s.p);
  s.log('axis',{index:r.selection,xy:r.formValues,reason:r.cancelationReason});
  s.end('closed');
}
