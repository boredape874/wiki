import {digits} from './model.js';
export function start(s){s.limit=400}
export function tick(s){
  const page=Math.floor(s.t/10)%10;
  s.send(s.key+digits(s.n===113?page:s.t%1000));
}
