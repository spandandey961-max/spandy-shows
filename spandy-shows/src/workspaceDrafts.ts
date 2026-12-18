import {cppStandard} from './types.ts';
import type {CppStandard,Example,Language} from './types.ts';

export interface EditorDraft {source:string;stdin:string;title:string;id:string|null;programArgs:string;files:Record<string,string>;cppStandard:CppStandard;nativeMode:'c'|'cpp'}
export interface WorkspaceDrafts {version:1;activeLanguage:Language;drafts:Record<Language,EditorDraft>}
export function isDefaultDraft(draft:EditorDraft,example:Example){
 return draft.source===example.source&&draft.title===example.title&&draft.stdin===(example.stdin||'')&&
  draft.id===null&&!draft.programArgs&&!Object.keys(draft.files).length&&draft.cppStandard==='c++20'&&draft.nativeMode==='c';
}
const languages:Language[]=['python','java','c','cpp'];
const validLanguage=(value:unknown):value is Language=>languages.includes(value as Language);
export function readWorkspace(examples:Record<Language,Example[]>,storage?:Pick<Storage,'getItem'>):WorkspaceDrafts {
 const drafts=Object.fromEntries(languages.map(language=>[language,{source:examples[language][0].source,stdin:examples[language][0].stdin||'',title:examples[language][0].title,id:null,programArgs:'',files:{},cppStandard:'c++20',nativeMode:'c'}])) as Record<Language,EditorDraft>;
 let activeLanguage:Language='python';
 const accept=(value:unknown):EditorDraft|undefined=>{
  if(!value||typeof value!=='object')return;
  const v=value as Record<string,unknown>;
  if(typeof v.source!=='string'||typeof v.title!=='string')return;
  return {source:v.source,stdin:typeof v.stdin==='string'?v.stdin:'',title:v.title,id:typeof v.id==='string'?v.id:null,
   programArgs:typeof v.programArgs==='string'?v.programArgs:'',files:v.files&&typeof v.files==='object'&&!Array.isArray(v.files)?Object.fromEntries(Object.entries(v.files).filter(([,data])=>typeof data==='string')):{},cppStandard:cppStandard(v.cppStandard),nativeMode:v.nativeMode==='cpp'?'cpp':'c'};
 };
 try {
  storage??=localStorage;
  const saved=JSON.parse(storage.getItem('spandy-shows-drafts')||'null');
  if(saved?.version===1&&saved.drafts){
   for(const language of languages){const draft=accept(saved.drafts[language]);if(draft)drafts[language]=draft;}
   if(validLanguage(saved.activeLanguage))activeLanguage=saved.activeLanguage;
  }else{
   const legacy=JSON.parse(storage.getItem('spandy-shows-draft')||'null');
   if(legacy&&validLanguage(legacy.language)){
    const language:Language=legacy.language==='c'&&legacy.nativeMode==='cpp'?'cpp':legacy.language;
    const draft=accept(legacy);if(draft){drafts[language]=draft;activeLanguage=language;}
   }
  }
 }catch{} // Corrupt storage cannot prevent opening the editor.
 return {version:1,activeLanguage,drafts};
}
export function saveWorkspace(workspace:WorkspaceDrafts,storage:Pick<Storage,'setItem'>=localStorage){
 storage.setItem('spandy-shows-drafts',JSON.stringify(workspace));
}
