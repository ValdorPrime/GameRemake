export class Controls {
  constructor(canvas) {
    this.canvas=canvas;this.axis={x:0,y:0};this.keys={};this.running=false;this.jumpQueued=false;this.enabled=false;
    this.stick=document.querySelector('#stick');this.nub=document.querySelector('#nub');
    window.addEventListener('keydown',e=>{this.keys[e.key.toLowerCase()]=true;});
    window.addEventListener('keyup',e=>{this.keys[e.key.toLowerCase()]=false;});
    this.stick.addEventListener('pointerdown',e=>{e.preventDefault();this.stickId=e.pointerId;this.stick.setPointerCapture(e.pointerId);this.moveStick(e);});
    this.stick.addEventListener('pointermove',e=>{if(e.pointerId===this.stickId)this.moveStick(e);});
    const release=()=>{this.stickId=null;this.axis={x:0,y:0};this.nub.style.transform='translate(0,0)';};
    this.stick.addEventListener('pointerup',release);this.stick.addEventListener('pointercancel',release);
    this.drag=null;
    canvas.addEventListener('pointerdown',e=>{if(!this.enabled)return;this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',e=>{if(!this.drag||e.pointerId!==this.drag.id)return;this.onLook?.((e.clientX-this.drag.x),(e.clientY-this.drag.y));this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};});
    const stop=()=>this.drag=null;canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
    document.querySelector('#jump').addEventListener('pointerdown',e=>{e.preventDefault();this.jumpQueued=true;});
    const run=document.querySelector('#run');
    run.addEventListener('pointerdown',()=>{this.running=true;});
    ['pointerup','pointercancel','pointerleave'].forEach(ev=>run.addEventListener(ev,()=>this.running=false));
  }
  enable(){this.enabled=true;this.onLook=(dx,dy)=>{this.game.yaw-=dx*.006;this.game.pitch=Math.max(-.08,Math.min(.95,this.game.pitch+dy*.005));};}
  setGame(game){this.game=game;}
  moveStick(e){const r=this.stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=r.width*.34,len=Math.hypot(dx,dy),k=len>max?max/len:1,x=dx*k,y=dy*k;this.nub.style.transform=`translate(${x}px,${y}px)`;this.axis={x:x/max,y:y/max};}
  read(){return {forward:-this.axis.y+(this.keys.w||this.keys.arrowup?1:0)-(this.keys.s||this.keys.arrowdown?1:0),strafe:this.axis.x+(this.keys.d||this.keys.arrowright?1:0)-(this.keys.a||this.keys.arrowleft?1:0),running:this.running||this.keys.shift,jump:this.takeJump()};}
  takeJump(){const v=this.jumpQueued||this.keys[' '];this.jumpQueued=false;return v;}
}
