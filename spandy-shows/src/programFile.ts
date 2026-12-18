import {detectLanguage} from './detectLanguage.ts';
import {programOptions} from './savedPrograms.ts';
import {cppStandard} from './types.ts';
import type {Language} from './types.ts';

/** Read a source file or a lossless Spandy Shows program export. */
export function readProgramFile(file:{name:string;source:string},fallback:Language='python'){
 if(/\.spandy\.json$/i.test(file.name)){
  const p=JSON.parse(file.source);
  if(p.format!=='spandy-shows-program'||!['python','java','c','cpp'].includes(p.language)||typeof p.source!=='string'||!p.source.trim())throw new Error('This is not a Spandy Shows program file.');
  return {title:String(p.title||'Imported program').slice(0,80),language:(p.language==='c'&&p.nativeMode==='cpp'?'cpp':p.language) as Language,source:p.source,stdin:typeof p.stdin==='string'?p.stdin:'',...programOptions(p),nativeMode:p.nativeMode==='cpp'?'cpp' as const:'c' as const,cppStandard:cppStandard(p.cppStandard),selectedStep:Math.max(0,Math.min(19999,Number(p.selectedStep)||0))};
 }
 if(/\.json$/i.test(file.name))throw new Error('Choose source code or a .spandy.json export.');
 if(!file.source.trim())throw new Error('Choose a program containing source code.');
 const ext=file.name.split('.').at(-1)?.toLowerCase();
 const language:Language=ext==='java'?'java':['cpp','cc','cxx'].includes(ext||'')?'cpp':ext==='c'?'c':ext==='py'?'python':detectLanguage(file.source)||fallback;
 return {title:file.name.replace(/\.[^.]+$/,'').slice(0,80),language,source:file.source,stdin:'',arguments:[] as string[],files:{} as Record<string,string>,nativeMode:language==='cpp'?'cpp' as const:'c' as const,cppStandard:cppStandard(undefined),selectedStep:0};
}
