import test from 'node:test';
import assert from 'node:assert/strict';
import {showEventEntrance,clearEventEntrance} from '../event-entrance.js';
const node=()=>({hidden:true,children:[],ownerDocument:{createElement:tag=>({tag,textContent:''})},replaceChildren(){this.children=[];},append(...children){this.children.push(...children);}});
test('event entrance is presentation-only and clears between stages',()=>{
 const n=node();
 assert.equal(showEventEntrance(n,1),false);assert.equal(n.hidden,true);
 assert.equal(showEventEntrance(n,3),true);assert.equal(n.hidden,false);
 assert.equal(n.children[0].textContent,'王城巡禮');assert.match(n.children[1].textContent,/8% → 16%/);
 assert.equal(showEventEntrance(n,6),true);assert.equal(n.children.length,2);
 assert.equal(n.children[0].textContent,'工匠集會');
 clearEventEntrance(n);assert.equal(n.hidden,true);assert.equal(n.children.length,0);
 assert.equal(showEventEntrance(n,7),false);
});
