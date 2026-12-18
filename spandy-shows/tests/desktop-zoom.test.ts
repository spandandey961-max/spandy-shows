import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../desktop/main.cjs',import.meta.url),'utf8');
function controls(){
 let zoom=1,saves=0,prevented=0;
 const scope={window:{isDestroyed:()=>false,webContents:{getZoomFactor:()=>zoom,setZoomFactor:(v:number)=>{zoom=v;}}},persistWindow:()=>saves++};
 const code=source.slice(source.indexOf('function setZoom('),source.indexOf('function command('));
 const api=vm.runInNewContext(code+';({setZoom,stepZoom,handleZoom})',scope);
 const send=(input:Record<string,unknown>)=>api.handleZoom({preventDefault:()=>prevented++},{type:'keyDown',control:true,...input});
 return {api,send,state:()=>({zoom,saves,prevented})};
}
test('main-process zoom intercepts regular, shifted and numpad keys exactly once',()=>{
 for(const input of [{key:'='},{key:'+'},{code:'NumpadAdd',key:'Add'}]){
  const c=controls();c.send(input);assert.deepEqual(c.state(),{zoom:1.1,saves:1,prevented:1});
 }
 for(const input of [{key:'-'},{key:'_'},{code:'NumpadSubtract',key:'Subtract'}]){
  const c=controls();c.send(input);assert.equal(c.state().zoom,.9);
 }
 for(const input of [{key:'0'},{code:'Numpad0',key:'Insert'}]){const c=controls();c.api.setZoom(1.5);c.send(input);assert.equal(c.state().zoom,1);}
});
test('zoom clamps, persists every change, and leaves normal typing and composition alone',()=>{
 const c=controls();for(let i=0;i<40;i++)c.send({key:'='});assert.equal(c.state().zoom,2);
 for(let i=0;i<40;i++)c.send({key:'-'});assert.equal(c.state().zoom,.75);
 const before=c.state();
 for(const input of [{key:'=',control:false},{key:'=',alt:true},{key:'=',isComposing:true},{key:'=',type:'keyUp'},{key:'s'}])c.send(input);
 assert.deepEqual(c.state(),before);c.api.setZoom(NaN);assert.deepEqual(c.state(),before);
 c.send({key:'=',control:false,meta:true});assert.equal(c.state().zoom,.85);
});
