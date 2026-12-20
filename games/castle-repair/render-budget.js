// Presentation-only cadence. Never feeds simulation time.
export function createRenderBudget(){
 let next=null,start=null,count=0,cost=0,slow=0,fast=0,low=false;
 return {
  reset(){next=null;start=null;count=0;cost=0;slow=0;fast=0;},
  due(now){if(next===null||now>=next-.5){next=next===null||now-next>50?now+1000/60:next+1000/60;return true;}return false;},
  sample(now,ms){if(start===null){start=now;return null;}count++;cost+=ms;const span=now-start;if(span<1000)return null;
   const fps=count*1000/span,mean=cost/count;start=now;count=0;cost=0;
   if(fps<48||mean>13){slow++;fast=0;}else if(fps>=55&&mean<8){fast++;slow=0;}else{slow=0;fast=0;}
   if(slow>=2)low=true;if(fast>=5)low=false;
   return {fps,mean,low};
  },
  get low(){return low;}
 };
}
