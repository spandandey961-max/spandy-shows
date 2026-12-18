import type {Language,CppStandard} from './types';
export type Draft={source:string;language:Language;title:string;id:string|null;nativeMode?:'c'|'cpp';cppStandard?:CppStandard};
declare global {
 interface Window {spandyDesktop?:{
  editorContextMenu?:(selected:string)=>void;
  onEditorAction?:(callback:(event:{action:string;text:string})=>void)=>()=>void;
  selectPythonEnvironment?:()=>Promise<string|null>;
  resetPythonEnvironment?:()=>Promise<void>;
  openOutputFile:(file:string,reveal?:boolean)=>Promise<void>;
  saveProgram:(name:string,content:string,sourceName:string)=>Promise<string|null>;
  openProgram:(forLibrary?:boolean)=>Promise<{name:string;source:string}|null>;
  showProgramsFolder:()=>Promise<void>;
  setDocumentTitle:(title:string)=>void;
  onCommand:(callback:(command:string)=>void)=>()=>void;
 }}
}
export const desktop=!!window.spandyDesktop;
export function readDraft():Draft|null{
 if(!desktop)return null;
 try{const draft=JSON.parse(localStorage.getItem('spandy-shows-draft')||'null');
  return draft&&['python','java','c','cpp'].includes(draft.language)&&typeof draft.source==='string'&&typeof draft.title==='string'?draft:null;
 }catch{return null;}
}
export function desktopHeaders():Record<string,string>{return {};}
