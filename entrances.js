import { toJpeg } from 'html-to-image';
import { prepareHomeFrame } from './film-reel.js';
import './entrances.css';

const smooth = (n) => n*n*(3-2*n);
const part = (t,a,b) => smooth(Math.max(0, Math.min(1,(t-a)/(b-a))));
function play(ms, paint, signal) {
  return new Promise(resolve => {
    const start = performance.now();
    function tick(now) {
      if (signal.aborted) return resolve();
      const t = Math.min(1,(now-start)/ms);
      paint(t);
      if(t < 1) requestAnimationFrame(tick);
      else resolve();
    }
    tick(start);
  });
}

export async function entrance(id, renderer, signal) {
  const home = document.querySelector('#home');
  const dest = document.getElementById(id);
  const collection = dest.closest('.orbits');
  const layer = document.createElement('div');
  layer.className = 'entrance-layer';
  layer.ariaHidden = 'true';
  document.body.append(layer);
  home.inert = dest.inert = true;
  document.body.dataset.entering = id;
  const reveal = () => {
    dest.hidden = false;
    if(collection) collection.hidden = false;
    dest.classList.add('entering-panel');
  };
  try {
    if(id === 'about') await cameraShot(layer,home,dest,reveal,renderer,signal);
    else await flight(layer,home,dest,reveal,signal);
  } finally {
    layer.remove();
    delete document.body.dataset.entering;
    home.inert = dest.inert = false;
    home.style.removeProperty('visibility');
    home.style.removeProperty('--flight');
    home.querySelector('.pinned').style.removeProperty('transform');
    home.querySelector('.pinned').style.removeProperty('transform-origin');
    dest.classList.remove('entering-panel');
    for(const prop of ['transform','transform-origin','clip-path','mask-image','opacity','--controls']) dest.style.removeProperty(prop);
    if(document.body.dataset.chapter !== id) dest.hidden = true;
    if(collection && !['projects','about'].includes(document.body.dataset.chapter)) collection.hidden = true;
  }
}

async function cameraShot(layer,home,dest,reveal,renderer,signal) {
  layer.innerHTML = '<div class="finder"><i></i><i></i><i></i><i></i></div><div class="focus"></div><div class="shutter"></div>';
  const focus = layer.querySelector('.focus');
  const art = home.querySelector('.artwork').getBoundingClientRect();
  focus.style.left = (art.left + art.width*.46)+'px';
  focus.style.top = (art.top + art.height*.39)+'px';
  const shutter = layer.lastElementChild;
  await play(880,t=>{
    layer.firstElementChild.style.opacity = part(t,0,.35);
    focus.style.opacity = part(t,.10,.4);
    focus.style.transform = 'translate(-50%,-50%) scale('+(1.55-.55*part(t,.12,.79))+')';
    focus.toggleAttribute('data-locked',t>.78);
    shutter.style.setProperty('--close',part(t,.84,1));
  },signal);
  if(signal.aborted) return;
  const pinned = home.querySelector('.pinned');
  const bitmap = renderer?.snapshot();
  const still = new Image();
  if(bitmap) {
    still.src = bitmap;
    still.className = 'scene-still';
    home.querySelector('.scene').append(still);
  }
  let url;
  try {
    url = await toJpeg(pinned,{pixelRatio:1,quality:.9,skipFonts:true,
      filter:node=>!node.matches?.('canvas,.breach-fallback,.breach-foam,audio,.music-status[hidden]')});
  } finally { still.remove(); }
  if(signal.aborted) return;
  const shot = new Image();
  shot.src = url;
  await shot.decode();
  if(signal.aborted) return;
  shot.className = 'captured-shot';
  layer.prepend(shot);
  layer.querySelector('.finder').remove();
  focus.remove();
  reveal();
  const box = prepareHomeFrame(url);
  home.style.visibility = 'hidden';
  const w = innerWidth, h = home.clientHeight;
  const sx = w/box.width, sy=h/box.height;
  dest.style.transformOrigin = '0 0';
  const rail = document.createElement('div');
  rail.className='shot-rail';
  layer.insertBefore(rail,shutter);
  await play(3000,t=>{
    shutter.style.setProperty('--close',1-part(t,0,.09));
    const pull=part(t,.36,.92);
    const scaleX=Math.exp(Math.log(sx)*(1-pull));
    const scaleY=Math.exp(Math.log(sy)*(1-pull));
    const x=w/2+(box.x-w/2)*pull, y=h/2+(box.y-h/2)*pull;
    dest.style.transform='translate('+(x-box.x*scaleX)+'px,'+(y-box.y*scaleY)+'px) scale('+scaleX+','+scaleY+')';
    const transform='translate('+(x-w/2)+'px,'+(y-h/2)+'px) scale('+scaleX/sx+','+scaleY/sy+')';
    shot.style.transform=rail.style.transform=transform;
    shot.style.opacity=1-part(t,.45,.80);
    rail.style.opacity=part(t,.17,.34)*(1-part(t,.46,.78));
    dest.style.setProperty('--controls',part(t,.90,1));
  },signal);
}

function drawPlane(ctx,x,y,span,bank) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(bank);
  ctx.scale(span,span);
  const tip=[0,-.64], keel=[.025,.40], fold=[-.038,.24];
  const facets=[
    [[-.54,.30],tip,fold,'#f8f9f5'],
    [fold,tip,keel,'#92a6b3'],
    [keel,tip,[.08,.23],'#c1cdd1'],
    [[.08,.23],tip,[.53,.29],'#fffdf4'],
    [[-.54,.30],fold,[-.25,.32],'#c1cdd4'],
  ];
  for(const [a,b,c,color] of facets) {
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.closePath();
    const paper = ctx.createLinearGradient(0,-.64,.12,.38);
    paper.addColorStop(0,'#ffffff');
    paper.addColorStop(1,color);
    ctx.fillStyle=paper;
    ctx.fill();
  }
  ctx.restore();
}

async function flight(layer,home,dest,reveal,signal) {
  reveal();
  dest.dispatchEvent(new Event('journey:entry'));
  const canvas=document.createElement('canvas');
  layer.append(canvas);
  const ctx=canvas.getContext('2d');
  const pinned=home.querySelector('.pinned');
  const clouds=[new Image(),new Image()];
  clouds[0].src=new URL('./art/cloud-1.webp',import.meta.url).href;
  clouds[1].src=new URL('./art/cloud-2.webp',import.meta.url).href;
  const banks=[[-.62,.18,1.45],[.70,.25,1.9],[-.48,-.19,2.5],[.43,-.22,2.9],[-.61,.34,3.25],[.55,.26,3.8]];
  const walls=[];
  for(let i=0;i<3;i++){
    const wall=document.createElement('div');
    wall.className='flight-gate';
    layer.append(wall);
    walls.push(wall);
  }
  await play(5500,t=>{
    const w=layer.clientWidth,h=layer.clientHeight;
    const dpr=Math.min(devicePixelRatio,1.5);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    const aimX=w*.5, aimY=h*.32;
    const chase=part(t,.13,.72);
    home.style.setProperty('--flight',chase);
    pinned.style.transformOrigin='50% 32%';
    pinned.style.transform='translateY('+(h*.27*chase)+'px) scale('+(1+2.8*chase)+')';
    const distance=3.8*part(t,.16,.87);
    banks.forEach(([x,y,z],i)=>{
      const depth=z-distance;
      if(depth<=.07 || !clouds[i%2].naturalWidth) return;
      const k=1/depth, size=w*.26*k;
      ctx.globalAlpha=.78*part(t,.14,.34)*(1-part(t,.65,.80));
      ctx.drawImage(clouds[i%2],aimX+w*x*k-size/2,aimY+h*y*k-size/2,size,size);
    });
    ctx.globalAlpha=1;
    const enter=part(t,.43,.91);
    const scale=.026*Math.pow(1/.026,enter);
    const settle=part(t,.77,.96);
    const horizon=aimY+(h*.60-aimY)*settle;
    const centerY=horizon-h*.10*scale;
    dest.style.transformOrigin='50% 50%';
    dest.style.transform='translateY('+(centerY-h*.5)+'px) scale('+scale+')';
    dest.style.opacity=part(t,.39,.58);
    const aperture=55+95*part(t,.65,.90);
    dest.style.maskImage='radial-gradient(ellipse at 50% 50%, black '+aperture+'%, transparent '+(aperture+34)+'%)';
    const inset=(1-enter)*6;
    dest.style.clipPath='inset('+inset+'% round '+(1-enter)*2+'%)';
    dest.style.setProperty('--controls',part(t,.88,1));
    walls.forEach((wall,i)=>{
      const k=scale*(2+i*2.4);
      wall.style.transform='translate(-50%,-50%) scale('+k+')';
      wall.style.top=centerY+'px';
      wall.style.opacity=part(t,.43,.6)*(1-part(t,.79,.93));
    });
    const lift=part(t,0,.31), cockpit=part(t,.33,.70);
    const span=w*(.34-.24*lift+.86*cockpit);
    const x=aimX+w*(-.22*(1-lift)+.09*Math.sin(lift*Math.PI)*(1-cockpit));
    const y=(h+span*.60)*(1-lift)+h*.37*lift+cockpit*(h*.59+span*.64);
    ctx.globalAlpha=1-part(t,.85,.97);
    drawPlane(ctx,x,y,span,-.41*(1-lift)+.11*Math.sin(t*11)*(1-cockpit));
    ctx.globalAlpha=1;
  },signal);
}
