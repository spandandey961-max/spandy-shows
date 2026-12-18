export type CppStandard = 'c++17' | 'c++20' | 'c++23';
export const cppStandard = (value:unknown):CppStandard => value==='c++17'||value==='c++23'?value:'c++20';
export type Language = 'python' | 'java' | 'c' | 'cpp';
export interface Value { kind: 'primitive'|'reference'|'null'|'unavailable'|'uninitialized'|'optimized-out'; type:string; value?:string|number|boolean|null; ref?:string|null; path?:(number|string)[]; truncated?:boolean; note?:string|null }
export interface MemoryObject { id:string; type:string; kind:string; items:Value[]; entries:[Value,Value][]; fields:Record<string,Value>; length?:number|null; address?:string|null; allocation?:string|null; truncated:boolean; note?:string|null }
export interface Frame { id:string; name:string; line:number; locals:Record<string,Value> }
export interface FileSnapshot {name:string;data:string;size:number;truncated:boolean}
export interface Step { files?:FileSnapshot[]; index:number; event:string; location:{file:string;line:number;phase:string}|null; frames:Frame[]; globals:Record<string,Value>; objects:Record<string,MemoryObject>; stdout:string; stderr:string; exception:{type:string;message:string}|null; returnValue:Value|null; note:string|null; thread?:string|null }
export interface Trace { durationMs?:number|null; peakMemoryMiB?:number|null; schemaVersion:number; language:Language; runtimeVersion:string; sourceFile:string; sourceHash:string; status:string; terminationReason:string; steps:Step[]; diagnostics:{severity:string;message:string;line?:number;column?:number}[]; limitations:string[] }
export interface Example { id:string; title:string; category:string; description:string; source:string; stdin?:string }
export const languageName:Record<Language,string> = {python:'Python',java:'Java',c:'C',cpp:'C++'};
export function display(v?:Value):string { if(!v) return '—'; if(v.note?.startsWith('Awaiting program input.'))return 'awaiting input'; if(v.kind==='reference')return '↗ '+v.ref+(v.path||[]).map(p=>typeof p==='number'?`[${p}]`:`.${p}`).join(''); if(v.kind==='null')return 'null'; if(v.kind==='uninitialized')return '?'; if(v.kind!=='primitive')return v.kind; return typeof v.value==='string' && ['str','String','char','char *'].includes(v.type) ? JSON.stringify(v.value) : String(v.value); }
export function changed(a:unknown,b:unknown){ return JSON.stringify(a)!==JSON.stringify(b); }
