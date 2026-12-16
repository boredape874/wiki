export function draw(p,key,dots,frame) {
  p.onScreenDisplay.setTitle(frame,{fadeInDuration:0,stayDuration:35,fadeOutDuration:0});
}
export function hide(p) { p.onScreenDisplay.clearTitle(); }
