// Draw the same painted whale throughout both crossings. Adjacent image strips
// bend around the tail while the head stays on the tracked camera path.
import { cue, divePose } from './whale-motion.js';

export function createCrossing(handoff, opening) {
  const original = opening.querySelector('.resting-whale img');
  const canvas = document.createElement('canvas');
  canvas.className = 'sea-tracking';
  canvas.setAttribute('aria-hidden', 'true');
  handoff.after(canvas);
  const ctx = canvas.getContext('2d');
  let home;
  const artwork = original.parentElement;
  const mobile = matchMedia('(max-width:760px)');
  function measure() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const box = original.getBoundingClientRect();
    home = {x: box.x + box.width / 2, y: box.y + box.height / 2, w: box.width};
  }
  function draw(t, rising = false, breach = 0) {
    const w = innerWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
      canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    const travel = cue(t,0,.98);
    const art = artwork.getBoundingClientRect();
    const surface = (art.top + art.height*1280/1440)/h*100;
    const immersion = cue(t,.095,.26);
    const deep = rising ? 1-cue(t,.34,.74) : cue(t,.09,.64);
    const line = rising ? -5+110*cue(t,.54,.84) :
      105 + (surface-105)*cue(t,0,.095) - (surface+5)*immersion;
    handoff.style.setProperty('--waterline', line+'%');
    handoff.style.setProperty('--depth', deep);
    const shore = rising ? travel : 1-cue(t,.095,.98);
    const arc = Math.sin(Math.PI*t);
    // Project the breach rig's pivot into the moving camera before tracking underwater.
    const pose = divePose(Math.min(breach,.80), mobile.matches);
    const start = rising ? home : {
      x: art.left + (1155+pose.liftX)*art.width/2563,
      y: art.top + (535+pose.liftY)*art.height/1440 - h*.23*immersion,
      w: art.width*1184/2563*pose.size
    };
    const x = start.x*shore + w*.21*(1-shore);
    const y = start.y*shore + h*.26*(1-shore) + h*(rising ? -.14 : .10)*arc;
    const size = start.w*shore + w*.13*(1-shore);
    const pitch = rising ? .64*arc : pose.divePitch*(1-cue(t,.12,.71));
    const height = size*original.naturalHeight/original.naturalWidth;
    if (!Number.isFinite(height) || !original.complete) return;
    ctx.save();
    if (!rising) {
      ctx.beginPath();
      ctx.rect(0,h*line/100,w,h);
      ctx.clip();
    }
    ctx.translate(x,y); ctx.rotate(pitch);
    ctx.globalAlpha = (1-.58*deep)*(rising ? 1 : cue(t,0,.09));
    ctx.filter = 'brightness('+((document.documentElement.hasAttribute('data-night')?.65:1)*(1-.38*deep))+')';
    const pieces=48, sourceWidth=original.naturalWidth/pieces;
    for(let i=0;i<pieces;i++){
      const u=i/pieces;
      const bend=height*.075*u*u*Math.sin(t*15-u*3)*arc;
      const pivot = rising ? 0 : shore;
      ctx.drawImage(original,i*sourceWidth,0,sourceWidth,original.naturalHeight,
        (u-.5+.065*pivot)*size,bend-height*(.5-.084*pivot),size/pieces+.4,height);
    }
    ctx.restore();
    const foam = rising ? cue(t,.35,.47)*(1-cue(t,.67,.86)) : cue(t,.25,.39)*(1-cue(t,.51,.68));
    for(let i=0;i<22;i++){
      const phase=(i*.618+t*1.9)%1;
      ctx.beginPath();
      ctx.ellipse(x+Math.sin(i*8.3)*size*.54,(line/100)*h-phase*phase*h*.08,1+i%3,1+i%2,0,0,Math.PI*2);
      ctx.fillStyle='rgba(221,249,248,'+foam*(1-phase)*.78+')'; ctx.fill();
    }
  }
  return {measure,draw,canvas};
}
