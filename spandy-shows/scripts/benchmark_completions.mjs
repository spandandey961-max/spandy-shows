import {performance} from 'node:perf_hooks';
import {gzipSync} from 'node:zlib';
import {catalog,indexSource,suggestions} from '../src/completions.ts';
const report={catalogJsonBytes:Buffer.byteLength(JSON.stringify(catalog)),catalogGzipBytes:gzipSync(JSON.stringify(catalog)).length,cases:[]};
for(const language of ['python','java','c','cpp']){
 for(const lines of [50,500,5000]){
 const source=Array.from({length:lines},(_,i)=>language==='python'?`value_${i} = ${i} # comment`:`int value_${i} = ${i}; // comment`).join('\n')+'\nval';
 const first=performance.now(),index=indexSource(source,language),scanMs=performance.now()-first;
 const timings=[];for(let n=0;n<100;n++){const t=performance.now();suggestions(index,language,source.length);timings.push(performance.now()-t)}timings.sort((a,b)=>a-b);
 report.cases.push({language,lines,bytes:source.length,scanMs,p95CachedMs:timings[95]});
 }
}
console.log(JSON.stringify(report,null,2));
