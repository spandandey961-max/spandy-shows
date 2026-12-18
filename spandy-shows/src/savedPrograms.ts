import {cppStandard} from './types.ts';
import type {CppStandard,Language} from './types.ts';
export interface Saved {id:string;title:string;language:Language;nativeMode?:'c'|'cpp';cppStandard?:CppStandard;source?:string;stdin?:string;arguments?:string[];files?:Record<string,string>;selectedStep:number;created:number;updated?:number}
export function programOptions(value:unknown){
 const p=(value&&typeof value==='object'?value:{}) as Record<string,unknown>;
 const args=p.arguments??[],files=p.files??{};
 if(!Array.isArray(args)||args.length>64||args.some(a=>typeof a!=='string'||/[\0\r\n]/.test(a))||new TextEncoder().encode(args.join('')).length>4096)throw new Error('Invalid program arguments.');
 if(!files||typeof files!=='object'||Array.isArray(files)||Object.keys(files).length>8)throw new Error('Invalid program files.');
 let bytes=0;
 const names=new Set<string>();
 for(const [name,data] of Object.entries(files)){
  if(!/^[A-Za-z0-9][A-Za-z0-9._ -]{0,79}$/.test(name)||/[. ]$/.test(name)||/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name)||names.has(name.toLowerCase())||typeof data!=='string')throw new Error('Invalid program filename.');
  names.add(name.toLowerCase());
  try{bytes+=atob(data).length;}catch{throw new Error('Invalid program file data.');}
 }
 if(bytes>256*1024)throw new Error('Program files exceed 256 KiB.');
 return {arguments:args as string[],files:files as Record<string,string>};
}
export function readSavedPrograms(storage?:Pick<Storage,'getItem'>):Saved[]{
 try{
  const records=JSON.parse((storage??localStorage).getItem('spandy-shows-programs')||'[]');
  if(!Array.isArray(records))return [];
  return records.flatMap(p=>{try{
   if(!p||typeof p.id!=='string'||typeof p.title!=='string'||typeof p.source!=='string'||!['python','java','c','cpp'].includes(p.language))return [];
   return [{...p,...programOptions(p),cppStandard:cppStandard(p.cppStandard),created:Number.isFinite(p.created)?p.created:0,selectedStep:Number.isInteger(p.selectedStep)?Math.max(0,Math.min(19999,p.selectedStep)):0}];
  }catch{return [];}});
 }catch{return [];}
}
export function withSavedProgram(items:Saved[],item:Saved){
 if(items.length>=30&&!items.some(p=>p.id===item.id))throw new Error('Browser library is full (30 programs). Export or delete a program before saving another.');
 return [item,...items.filter(p=>p.id!==item.id)];
}
