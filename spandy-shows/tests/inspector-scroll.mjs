import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.SPANDY_PLAYWRIGHT_MODULE || 'playwright');
const url=process.env.SPANDY_TEST_URL || 'http://127.0.0.1:8187/';
const primitive=value=>({kind:'primitive',type:'int',value});
const object={id:'a',type:'int [40]',kind:'sequence',items:Array.from({length:40},(_,i)=>primitive(i)),entries:[],fields:{},length:40,truncated:false,address:'0x5ffe40'};
const step={index:0,event:'line',location:{file:'main.c',line:6,phase:'before'},globals:{},frames:[{id:'f1',name:'main',line:6,locals:{ptr:{kind:'reference',type:'int *',ref:'a',path:[0]}}}],objects:{a:object},stdout:'',stderr:'',exception:null,returnValue:null,note:null};
const body=`import React from '/node_modules/.vite/deps/react.js';import Diagram from '/src/Diagram.tsx';const initial=${JSON.stringify(step)};const h=React.createElement;export default function App(){const [final,setFinal]=React.useState(false);window.inspectorFinal=setFinal;const step=React.useMemo(()=>final?{...initial,index:70,frames:[]}:initial,[final]);return h('main',{style:{display:'block',height:'100%',padding:20}},h('section',{className:'visual-panel',style:{height:420,width:'100%',maxWidth:650}},h('header',{className:'panel-top'},'Inside your program'),h('div',{className:'visual-content'},h('div',{style:{height:350}},'Output'),h('section',{style:{padding:20}},final?'Program completed':'Pointer changed'),h(Diagram,{step,objectOrder:['a'],showObjects:true}))));}`;
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 let checks=0;
 for(const width of [390,900,1280]){
  const page=await browser.newPage({viewport:{width,height:720}});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});
  await page.route('**/src/App.tsx*',async r=>{const original=await (await r.fetch()).text();const react=original.match(/["']([^"']*\/react\.js\?v=[^"']+)["']/)?.[1];assert.ok(react,'Resolve the same React instance as the application');await r.fulfill({contentType:'application/javascript',body:body.replace('/node_modules/.vite/deps/react.js',react)});});
  await page.goto(url);await page.waitForSelector('.diagram');
  for(const zoom of [1,1.1,1.25,1.5]){
   await page.evaluate(z=>document.body.style.zoom=z,zoom);
   for(const final of [false,true,false,true]){
    await page.evaluate(f=>window.inspectorFinal(f),final);
    await page.waitForTimeout(80);
    const result=await page.evaluate(async()=>{
     const scroll=document.querySelector('.diagram-scroll'),diagram=document.querySelector('.diagram'),svg=document.querySelector('.reference-arrows');
     const outer=document.querySelector('.visual-content');outer.scrollTop=outer.scrollHeight;
     const array=document.querySelector('.array-scroll');array.scrollLeft=array.scrollWidth;
     const samples=[];for(let n=0;n<5;n++){await new Promise(requestAnimationFrame);samples.push([scroll.clientWidth,scroll.clientHeight,scroll.scrollHeight]);}
     return {extraY:scroll.scrollHeight-scroll.clientHeight,extraX:scroll.scrollWidth-scroll.clientWidth,svgHeight:svg.getBoundingClientRect().height,diagramHeight:diagram.getBoundingClientRect().height,samples,cards:document.querySelectorAll('.object-card').length,arrays:array.scrollWidth>array.clientWidth,paths:svg.querySelectorAll('path[marker-end]').length};
    });
    assert.equal(result.extraY,0,JSON.stringify({width,zoom,final,result}));
    assert.ok(result.extraX<=1,JSON.stringify(result));
    assert.ok(Math.abs(result.svgHeight-result.diagramHeight)<0.1,JSON.stringify(result));
    assert.ok(result.samples.every(s=>JSON.stringify(s)===JSON.stringify(result.samples[0])),JSON.stringify(result));
    assert.equal(result.cards,1);assert.ok(result.arrays,'Wide arrays retain horizontal scrolling');
    checks++;
   }
  }
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log(`PASS: ${checks} inspector transitions; no accidental vertical overflow or duplicate cards; horizontal arrays remain accessible.`);
} finally {await browser.close();}

