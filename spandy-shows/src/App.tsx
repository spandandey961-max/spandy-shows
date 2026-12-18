import type {CSSProperties} from 'react';
import {clampSplit,readPreference,writePreference,editorSize,themePreference} from './preferences';
import {readSavedPrograms,programOptions,withSavedProgram} from './savedPrograms';
import type {Saved} from './savedPrograms';
import {lazy,Suspense,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ArrowUpRight,BookOpen,Check,ChevronDown,ChevronLeft,ChevronRight,Copy,Download,FileCode2,FolderOpen,HelpCircle,Link,LoaderCircle,Pause,Pencil,Play,Save,SkipBack,SkipForward,Terminal,Trash2,X} from 'lucide-react';
const CodeEditor=lazy(()=>import('./Editor'));
import Diagram from './Diagram';
import {decodeText,encodeText} from './editorFiles';
import {readProgramFile} from './programFile';
import {errorHint} from './errorHints';
import Output from './Output';
import GeneratedFiles from './GeneratedFiles';
import type {InputEcho} from './Output';
import StepExplanation from './StepExplanation';
import {examples} from './examples';
import {inspectorTrace} from './inspector';
import {memoryAccesses} from './memoryAccess';
import {loopAccesses} from './loopAccess';
import {memoryLayout} from './memoryLayout';
import {retainedStep,playbackOutput} from './playback';
import {sourceFile} from './sourceFile';
import {detectLanguage,executionLanguage} from './detectLanguage';
import {languageName,cppStandard as normalizeCppStandard} from './types';
import type {Example,Language,Trace,CppStandard} from './types';
import {desktop,desktopHeaders} from './desktop';
import {readWorkspace,saveWorkspace,isDefaultDraft} from './workspaceDrafts';
import {filePanels} from './generatedFilePreview';

async function api(path:string,options?:RequestInit){
 const res=await fetch('/api'+path,{...options,headers:{'Content-Type':'application/json',...desktopHeaders(),...options?.headers}});
 const data=await res.json();if(!res.ok)throw Object.assign(new Error(data.error?.message||data.detail?.[0]?.msg||(typeof data.detail==='string'?data.detail:'The service could not complete this request.')),{status:res.status});return data;
}
function diagnosticText(message:string){return message.replace(/^\s*at SpandyRun(?:\$[\w$]+)?\.[^\n]*(?:\n|$)/gm,'').trimEnd();}
type Execution='run'|'visualize';
type PendingInput={id:number;line:number;type:'integer'|'number'|'character'|'text'};
export default function App(){
 const [workspace]=useState(()=>readWorkspace(examples));
 const [draft]=useState(()=>({...workspace.drafts[workspace.activeLanguage],language:workspace.activeLanguage}));
 const draftsRef=useRef(workspace.drafts);
 const [documentVersion,setDocumentVersion]=useState(0);
 const [language,setLanguage]=useState<Language>((draft?.language==='c'&&draft.nativeMode==='cpp'?'cpp':draft?.language)||'python'),[source,setSource]=useState(draft?.source??examples.python[0].source),[stdin,setStdin]=useState(draft.stdin),[title,setTitle]=useState(draft?.title||examples.python[0].title);
 const [activeSaved,setActiveSaved]=useState<string|null>(draft?.id||null),[saveName,setSaveName]=useState(''),[renaming,setRenaming]=useState<Saved|null>(null),[saving,setSaving]=useState(false);
 const [cppStandard,setCppStandard]=useState<CppStandard>(normalizeCppStandard(draft?.cppStandard));
 const [zen,setZen]=useState(false),[activeFile,setActiveFile]=useState('main');
 const [programArgs,setProgramArgs]=useState(draft.programArgs);
 const [nativeMode,setNativeMode]=useState<'c'|'cpp'>(draft?.nativeMode==='cpp'?'cpp':'c');
 const [programFiles,setProgramFiles]=useState<Record<string,string>>(draft.files),[generatedFiles,setGeneratedFiles]=useState<Record<string,string>>({});
 const [savedPaths,setSavedPaths]=useState<Record<string,string>>({});
 const mainKey=language==='python'?'main.py':language==='java'?'main.java':language==='c'?'main.c':'main.cpp';
 const fileName=useMemo(()=>language==='c'&&nativeMode==='cpp'?'main.cpp':sourceFile(language,source),[language,source,nativeMode]);
 const helperText=activeFile==='main'?null:decodeText(programFiles[activeFile]||'');
 const editorSource=activeFile==='main'?source:helperText??'';
 useEffect(()=>setActiveFile('main'),[language]);
 useEffect(()=>{if(activeFile!=='main'&&!Object.hasOwn(programFiles,activeFile))setActiveFile('main');},[activeFile,programFiles]);
 useEffect(()=>{if(!zen)return;const exit=(e:KeyboardEvent)=>{if(e.key==='Escape')setZen(false)};window.addEventListener('keydown',exit);return()=>window.removeEventListener('keydown',exit)},[zen]);
 function editFile(value:string){if(activeFile==='main'){edit(value);return;}const data=encodeText(value);if(Object.values({...programFiles,[activeFile]:data}).reduce((n,s)=>n+s.length*3/4,0)>256*1024){tell('Attached files must fit in 256 KiB.');return;}if(running)void cancel();setProgramFiles(old=>({...old,[activeFile]:data}));setTrace(null);setGeneratedFiles({});}
 function editorAction(type:string,line?:number,column?:number){if(type==='jump')setActiveFile('main');requestAnimationFrame(()=>window.dispatchEvent(new CustomEvent('spandy-editor-action',{detail:{type,line,column}})));}
 const [trace,setTrace]=useState<Trace|null>(null),[traceSource,setTraceSource]=useState(''),[step,setStep]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState(1),[execution,setExecution]=useState<Execution>('visualize');
 const [running,setRunning]=useState(false),[health,setHealth]=useState<{languages:Record<Language,boolean>;executionMode:string;persistence:string;limits?:{memoryMiB:number}}|null>(null),[error,setError]=useState('');
 const [exampleCategory,setExampleCategory]=useState('All');
 const [exampleTab,setExampleTab]=useState<Language>(language);
 const [modal,setModal]=useState<'examples'|'help'|'saved'|'share'|'copy'|'save'|null>(null),[search,setSearch]=useState(''),[saved,setSaved]=useState<Saved[]>(desktop?[]:readSavedPrograms),[toast,setToast]=useState(''),[shareUrl,setShareUrl]=useState(''),[sharing,setSharing]=useState(false);
 const [appearance,setAppearance]=useState(()=>themePreference(readPreference('spandy-shows-theme','system')));
 const [systemDark,setSystemDark]=useState(()=>matchMedia('(prefers-color-scheme: dark)').matches);
 const theme=appearance==='system'?(systemDark?'dark':'light'):appearance;
 const [fontSize,setFontSize]=useState(()=>editorSize(readPreference('spandy-shows-font-size','15')));
 const visualContent=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const element=visualContent.current;if(!element)return;
  const measure=()=>element.style.setProperty('--canvas-page-height',element.clientHeight+'px');
  measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();
 },[]);
 const [viewMode,setViewMode]=useState<'classic'|'canvas'>(()=>readPreference('spandy-shows-view-mode','classic')==='canvas'?'canvas':'classic');
 useEffect(()=>writePreference('spandy-shows-view-mode',viewMode),[viewMode]);
 useEffect(()=>{const media=matchMedia('(prefers-color-scheme: dark)'),update=()=>setSystemDark(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update)},[]);
 useEffect(()=>writePreference('spandy-shows-font-size',String(fontSize)),[fontSize]);
 const [showObjects,setShowObjects]=useState(false),[inputIssue,setInputIssue]=useState('');
 const [split,setSplit]=useState(()=>clampSplit(Number(readPreference('spandy-shows-split','0.44'))));
 const gridRef=useRef<HTMLDivElement>(null),splitRef=useRef(split),[dragging,setDragging]=useState(false);
 function resizeSplit(value:number,persist=false){const next=clampSplit(value,gridRef.current?.clientWidth);splitRef.current=next;setSplit(next);if(persist)writePreference('spandy-shows-split',String(next));}
 const inputField=useRef<HTMLInputElement>(null);
 const [pending,setPending]=useState<PendingInput|null>(null),[response,setResponse]=useState(''),[sending,setSending]=useState(false),[liveOutput,setLiveOutput]=useState(''),[echoes,setEchoes]=useState<InputEcho[]>([]);
 const echoesRef=useRef<InputEcho[]>([]),frontier=useRef(0),latestOutput=useRef('');
 const job=useRef<string|null>(null),runSerial=useRef(0),initial=useRef(false),dialog=useRef<HTMLDialogElement>(null),modalOpener=useRef<HTMLElement|null>(null),requestedStep=useRef<number|null>(null);
 const executing=useRef(false),inputSubmitting=useRef(false);
 const stale=!!trace&&(source!==traceSource||language!==trace.language);
 const displayTrace=useMemo(()=>inspectorTrace(trace,traceSource),[trace,traceSource]);
 const current=!stale?displayTrace?.steps[step]:undefined,prior=!stale?displayTrace?.steps[step-1]:undefined;
 const previous=current?.thread===prior?.thread?prior:undefined;
 const iterations=useMemo(()=>loopAccesses(displayTrace,traceSource),[displayTrace,traceSource]);
 const accesses=useMemo(()=>{
  if(!current)return [];
  const loop=iterations.get(step)||[];
  return [...loop,...memoryAccesses(current,previous,traceSource).filter(access=>
   access.kind==='written'||!loop.some(item=>item.key===access.key))];
 },[current,previous,traceSource,iterations,step]);
 const names=useMemo(()=>({...memoryLayout(prior).names,...memoryLayout(current).names}),[current,prior]);
 const [memoryFocus,setMemoryFocus]=useState<{key:string;step:typeof current}>();
 const max=(trace?.steps.length||1)-1;
 const filesVisible=filePanels(stale,execution==='visualize',step===max,!!current?.files?.length,Object.keys(generatedFiles).length>0);
 const objectOrder=useMemo(()=>Object.keys(current?.objects||{}),[current]);
 const hasObjects=!stale&&Object.keys(current?.objects||{}).length>0;
 const playbackReady=execution==='visualize'&&!!trace&&!stale&&trace.steps.length>0;
 const disabled=!playbackReady;
 const atInput=!!pending&&(execution==='run'||step===max);
 const recordingState=useRef({max,running,waiting:!!pending});
 recordingState.current={max,running,waiting:!!pending};
 const tell=(message:string)=>setToast(message);
 useEffect(()=>{
  const jump=(event:Event)=>{
   const {owner,name,direction}=(event as CustomEvent).detail;
   if(!displayTrace||stale)return;
   const value=(i:number)=>{const s=displayTrace.steps[i];return owner==='$global'?s.globals[name]:s.frames.find(f=>f.id===owner)?.locals[name]??s.objects[owner]?.fields[name];};
   for(let i=step+direction;i>0&&i<displayTrace.steps.length;i+=direction){
    if(JSON.stringify(value(i))!==JSON.stringify(value(i-1))){setPlaying(false);setStep(i);return;}
   }
   tell('No '+(direction<0?'previous':'next')+' recorded change for '+name+'.');
  };
  window.addEventListener('spandy-variable-jump',jump);return()=>window.removeEventListener('spandy-variable-jump',jump);
 },[displayTrace,step,stale]);

 function downloadResult(name:string,data:string){
  const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))]));
  const link=document.createElement('a');link.href=url;link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const nativeActions=useRef<(command:string)=>void>(()=>{});
 nativeActions.current=command=>{
  if(command==='save')saveLocal();
  else if(command==='open')void openNative();
  else if(command==='programs'){setSearch('');setModal('saved');}
  else if(command==='export')download();
  else if(command==='new')load({id:'new',title:'Untitled program',source:'',category:'Your code',description:''});
  else if(command==='run'&&!running)void execute('run');
  else if(command==='visualize'&&!running)void execute('visualize');
  else if(command==='help')setModal('help');
  else if(command==='undo'||command==='redo')window.dispatchEvent(new CustomEvent('spandy-editor-edit',{detail:command}));
 };
 useEffect(()=>window.spandyDesktop?.onCommand(command=>nativeActions.current(command)),[]);
 function rememberDraft(){
  draftsRef.current[language]={source,stdin,title,id:activeSaved,programArgs,files:programFiles,cppStandard,nativeMode};
 }
 useEffect(()=>{
  window.spandyDesktop?.setDocumentTitle(title);
  const flush=()=>{try{rememberDraft();saveWorkspace({version:1,activeLanguage:language,drafts:draftsRef.current});}catch{setToast('Draft storage is full. Save or export your code to keep a copy.');}};
  const timer=setTimeout(flush,200);
  window.addEventListener('beforeunload',flush);
  return()=>{clearTimeout(timer);window.removeEventListener('beforeunload',flush);};
 },[source,language,stdin,title,activeSaved,nativeMode,cppStandard,programArgs,programFiles]);
 useEffect(()=>{
  document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#161c19':'#f4f2ee');
  writePreference('spandy-shows-theme',appearance);
 },[theme,appearance]);
 useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),3500);return()=>clearTimeout(timer)},[toast]);
 useEffect(()=>{
  if(modal){modalOpener.current=document.activeElement as HTMLElement;dialog.current?.showModal();}
  else {dialog.current?.close();modalOpener.current?.focus();}
 },[modal]);
 useEffect(()=>{
  if(!playing||stale)return;
  // New checkpoints must not reset this clock before its next tick.
  const timer=setInterval(()=>setStep(n=>{const state=recordingState.current;if(n>=state.max){if(!state.running||state.waiting)setPlaying(false);return n}return n+1}),1000/speed);
  return()=>clearInterval(timer);
 },[playing,speed,stale]);
 useEffect(()=>{if(pending&&(execution==='run'||step===max))requestAnimationFrame(()=>inputField.current?.focus());},[pending?.id,step,max,execution]);
 async function submitInput(eof=false){
  if(!pending||!job.current||inputSubmitting.current)return;
  inputSubmitting.current=true;
  const request=pending,id=job.current,serial=runSerial.current,value=response,outputOffset=latestOutput.current.length,requestStep=frontier.current;
  setSending(true);setInputIssue('');
  try{
   await api('/jobs/'+id+'/input',{method:'POST',body:JSON.stringify({id:request.id,text:eof?'':value,eof})});
   if(serial!==runSerial.current)return;
   if(!eof){
    const next=[...echoesRef.current,{id:request.id,offset:outputOffset,text:value,stepIndex:requestStep}];
    echoesRef.current=next;setEchoes(next);
   }
   setPending(current=>current?.id===request.id?null:current);setResponse('');setPlaying(false);
  }catch(e){if(serial===runSerial.current)setInputIssue((e as Error).message)}
  finally{if(serial===runSerial.current){inputSubmitting.current=false;setSending(false)}}
 }
 async function execute(mode:Execution='visualize',code=source,lang=language,initialInput=stdin,initialTitle=title,compilerMode=nativeMode,standard=cppStandard,executionOptions={arguments:programArgs.replace(/\r\n/g,'\n').split('\n').filter(Boolean),files:programFiles}){
  if(executing.current)return;
  setActiveFile('main');
  executing.current=true;
  const correctLanguage=lang==='c'&&compilerMode==='cpp'?'cpp':executionLanguage(code,lang);
  if(correctLanguage!==lang){
   rememberDraft();
   if(!isDefaultDraft(draftsRef.current[correctLanguage],examples[correctLanguage][0])&&!confirm(`Your ${languageName[correctLanguage]} tab already has a draft. Replace it with this detected program? Cancel keeps both drafts.`)){executing.current=false;return;}
   setLanguage(correctLanguage);setActiveSaved(null);tell(`${languageName[correctLanguage]} detected. Using the ${languageName[correctLanguage]} compiler.`);lang=correctLanguage;
  }
  const serial=++runSerial.current;
  if(job.current){void api('/jobs/'+job.current,{method:'DELETE'}).catch(()=>{});job.current=null;}
  setPlaying(false);setRunning(true);setExecution(mode);setShowObjects(mode==='visualize');setError('');setInputIssue('');setTrace(null);setTraceSource(code);setStep(0);setGeneratedFiles({});setSavedPaths({});
  setPending(null);setResponse('');setSending(false);inputSubmitting.current=false;setLiveOutput('');setEchoes([]);echoesRef.current=[];latestOutput.current='';frontier.current=0;
  try{
   const submitted=await api('/jobs',{method:'POST',body:JSON.stringify({language:lang,source:code,stdin:initialInput,title:initialTitle,selectedStep:0,execution:mode,interactive:true,cppStandard:standard,nativeMode:lang==='c'?compilerMode:'c',arguments:executionOptions.arguments,files:executionOptions.files})});
   if(serial!==runSerial.current){void api('/jobs/'+submitted.id,{method:'DELETE'});return;}
   job.current=submitted.id;
   let state=submitted,lastRequest=0,lastTraceCount=0,lastTraceFetch=0;
   let accumulated:Trace|null=null;
   async function receiveTrace(){
    const chunk:Trace&{stepOffset:number;reset?:boolean}=await api('/jobs/'+submitted.id+'/trace?offset='+lastTraceCount);
    if(chunk.reset){accumulated=null;lastTraceCount=0;}
    if(chunk.stepOffset!==lastTraceCount)throw new Error('Replay steps arrived out of order.');
    accumulated={...chunk,steps:[...(accumulated?.steps||[]),...chunk.steps]};
    lastTraceCount=accumulated.steps.length;
    return accumulated;
   }
   while(['queued','running','waiting'].includes(state.status)){
    await new Promise(resolve=>setTimeout(resolve,100));if(serial!==runSerial.current)return;
    state=await api('/jobs/'+submitted.id);if(serial!==runSerial.current)return;
    if(state.live){setLiveOutput(state.live.stdout);latestOutput.current=state.live.stdout;}
    const request:PendingInput|null=state.live?.input||null;
    const newRequest=!!request&&request.id!==lastRequest;
    if(mode==='visualize'&&(((state.live?.traceSteps||0)>lastTraceCount&&performance.now()-lastTraceFetch>300)||newRequest)&&['queued','running','waiting'].includes(state.status)){
     lastTraceFetch=performance.now();
     const partial=await receiveTrace().catch(e=>{if(e.status!==409)throw e;return undefined;});
     if(serial!==runSerial.current)return;
     if(partial){lastTraceCount=partial.steps.length;setTrace(partial);frontier.current=Math.max(0,lastTraceCount-1);}
    }
    if(request&&request.id!==lastRequest){
     lastRequest=request.id;
     setPending(request);setResponse('');setInputIssue('');
    }
   }
   if(state.status==='cancelled'&&!state.error){if(serial===runSerial.current)tell('Execution cancelled.');return;}
   if(state.error)throw new Error(state.error);
   const result:Trace=await receiveTrace();if(serial!==runSerial.current)return;
   setTrace(result);setTraceSource(code);setGeneratedFiles(state.files||{});setSavedPaths(state.savedFiles||{});
   const requested=requestedStep.current;
   setStep(n=>mode==='run'?Math.max(0,result.steps.length-1):retainedStep(n,result.steps.length,requested));requestedStep.current=null;
  }catch(e){if(serial===runSerial.current)setError((e as Error).message)}
  finally{if(serial===runSerial.current){executing.current=false;inputSubmitting.current=false;setRunning(false);setPending(null);setSending(false);job.current=null;}}
 }
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.defaultPrevented||e.isComposing||modal||(e.key==='Enter'&&e.repeat))return;
   const target=e.target instanceof HTMLElement?e.target:null;
   if(target?.closest('.monaco-editor'))return;
   if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();if(!running)void execute(e.shiftKey?'visualize':'run');return;}
   if(e.key==='Enter'&&target===inputField.current){e.preventDefault();void submitInput();return;}
   if(target?.closest('input,textarea,select,summary,[contenteditable="true"]'))return;
   if(e.key==='Enter'&&!target?.closest('button,a')&&!running){e.preventDefault();void execute();return;}
   if(!trace||stale||execution!=='visualize')return;
   if(e.key==='ArrowRight'){e.preventDefault();setPlaying(false);setStep(n=>e.ctrlKey||e.metaKey?max:Math.min(max,n+1));}
   if(e.key==='ArrowLeft'){e.preventDefault();setPlaying(false);setStep(n=>e.ctrlKey||e.metaKey?0:Math.max(0,n-1));}
   if(e.code==='Space'){if(target?.closest('button,a'))return;e.preventDefault();if(step===max&&!running)setStep(0);setPlaying(x=>!x);}
   if(e.key==='Home'){e.preventDefault();setPlaying(false);setStep(0);}
   if(e.key==='End'){e.preventDefault();setPlaying(false);setStep(max);}
  };window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[trace,stale,running,modal,max,step,source,language,stdin,execution,title,pending,response,sending,programArgs,programFiles,nativeMode,cppStandard]);
 useEffect(()=>{
  if(initial.current)return;initial.current=true;
  void (async()=>{
   try{
    const service=await api('/health');setHealth(service);
    if(desktop)setSaved(await api('/library/programs'));
    const params=new URLSearchParams(location.search),id=params.get('share')||params.get('program');
    if(id){const program=await api(`/${params.has('share')?'shares':'programs'}/${encodeURIComponent(id)}`);const options=programOptions(program);setProgramArgs(options.arguments.join('\n'));setProgramFiles(options.files);setLanguage(program.language);setSource(program.source);setDocumentVersion(version=>version+1);setStdin(program.stdin);setTitle(program.title);setNativeMode(program.nativeMode==='cpp'?'cpp':'c');setCppStandard(normalizeCppStandard(program.cppStandard));requestedStep.current=program.selectedStep;await execute('visualize',program.source,program.language,program.stdin,program.title,program.nativeMode==='cpp'?'cpp':'c',normalizeCppStandard(program.cppStandard),options);}
    else if(params.has('example')){const lang=params.get('language') as Language;if(['python','java','c','cpp'].includes(lang)){const example=examples[lang].find(ex=>ex.id===params.get('example'));if(example)load(example,lang);}}
   }catch(e){setError((e as Error).message)}
  })();
  return()=>{++runSerial.current;if(job.current)void api('/jobs/'+job.current,{method:'DELETE'}).catch(()=>{});};
 },[]);
 function edit(text:string){setSource(text);if(!activeSaved&&title===examples[language][0].title)setTitle(`Your ${languageName[language]} program`);setInputIssue('');setPlaying(false);if(running)void cancel();}
 async function cancel(){++runSerial.current;executing.current=false;inputSubmitting.current=false;setRunning(false);setPlaying(false);setPending(null);setSending(false);if(job.current){const id=job.current;job.current=null;await api('/jobs/'+id,{method:'DELETE'}).catch(()=>{});}tell('Execution cancelled.');}
 function load(example:Example,lang=language,compilerMode:'c'|'cpp'='c',standard:CppStandard='c++20'){if(source.trim()&&source!==example.source){try{const key='spandy-shows-recovery';const entries=JSON.parse(localStorage.getItem(key)||'[]');localStorage.setItem(key,JSON.stringify([{title,language,source,stdin,arguments:programArgs.split('\n').filter(Boolean),files:programFiles,cppStandard,nativeMode,created:Date.now()},...entries].slice(0,10)));}catch{tell('Recovery storage is full. Save your code before opening another program.');return;}}
 if(lang!==language)rememberDraft();setProgramArgs('');setProgramFiles({});setCppStandard(standard);if(lang==='c'&&compilerMode==='cpp')lang='cpp';setNativeMode(compilerMode);if(running)void cancel();setActiveSaved(null);setLanguage(lang);setSource(example.source);setDocumentVersion(version=>version+1);setStdin(example.stdin||'');setTitle(example.title);setGeneratedFiles({});setSavedPaths({});setTrace(null);setEchoes([]);setPending(null);setLiveOutput('');setStep(0);setPlaying(false);setShowObjects(false);setError('');setInputIssue('');requestedStep.current=null;setModal(null);}
 function selectLanguage(lang:Language){
  if(lang===language)return;
  rememberDraft();
  if(detectLanguage(source)===lang&&detectLanguage(source)!==language&&isDefaultDraft(draftsRef.current[lang],examples[lang][0])){
   const carried={...draftsRef.current[language]};
   load({id:'your-code',title:carried.title,source:carried.source,stdin:carried.stdin,category:'Your code',description:''},lang,'c',carried.cppStandard);
   setProgramArgs(carried.programArgs);setProgramFiles(carried.files);setActiveSaved(null);
  }else{
   const restored={...draftsRef.current[lang]};
   load({id:'draft',title:restored.title,source:restored.source,stdin:restored.stdin,category:'Your code',description:''},lang,'c',restored.cppStandard);
   setProgramArgs(restored.programArgs);setProgramFiles(restored.files);setActiveSaved(restored.id);
  }
 }
 function saveLocal(){setSaveName(title);setRenaming(null);setModal('save');}
 async function commitSave(){
  if(saving)return;const name=saveName.trim();if(!name){tell('Enter a program name.');return;}if(!renaming&&!source.trim()){tell('Write some code before saving.');return;}
  setSaving(true);
  try{
   if(desktop){
    if(renaming){await api('/library/programs/'+renaming.id,{method:'PATCH',body:JSON.stringify({title:name})});if(activeSaved===renaming.id)setTitle(name);}
    else{const snapshot={format:'spandy-shows-program',version:1,title:name,language,source,stdin,arguments:programArgs.replace(/\r\n/g,'\n').split('\n').filter(Boolean),files:programFiles,nativeMode,cppStandard,selectedStep:stale?0:step};const path=await window.spandyDesktop!.saveProgram(name,JSON.stringify(snapshot,null,2),fileName);if(!path)return;let record;try{record=await api('/library/programs'+(activeSaved?'/'+activeSaved:''),{method:activeSaved?'PUT':'POST',body:JSON.stringify({title:name,language,source,stdin,arguments:programArgs.replace(/\r\n/g,'\n').split('\n').filter(Boolean),files:programFiles,nativeMode,cppStandard,selectedStep:stale?0:step})});}catch{tell('Source file saved to '+path+'. The library copy could not be updated.');return;}setActiveSaved(record.id);setTitle(name);}
    setSaved(await api('/library/programs'));
   }else{
    let items:Saved[];
    if(renaming){items=saved.map(s=>s.id===renaming.id?{...s,title:name}:s);if(activeSaved===renaming.id)setTitle(name);}
    else{const id=activeSaved||crypto.randomUUID();const item:Saved={id,title:name,language,source,stdin,arguments:programArgs.replace(/\r\n/g,'\n').split('\n').filter(Boolean),files:programFiles,nativeMode,cppStandard,selectedStep:stale?0:step,created:saved.find(s=>s.id===id)?.created||Date.now()};items=withSavedProgram(saved,item);}
    localStorage.setItem('spandy-shows-programs',JSON.stringify(items));setSaved(items);if(!renaming){setActiveSaved(items[0].id);setTitle(name);}
   }
   setModal(null);tell(desktop?'Saved on this device.':'Saved in this browser.');
  }catch(e){tell((e as Error).message);}finally{setSaving(false);}
 }
 async function openSaved(item:Saved){try{const record=desktop?await api('/library/programs/'+item.id):item;load({id:record.id,title:record.title,source:record.source!,stdin:record.stdin,category:'Saved',description:''},record.language,record.nativeMode==='cpp'?'cpp':'c',normalizeCppStandard(record.cppStandard));const options=programOptions(record);setProgramArgs(options.arguments.join('\n'));setProgramFiles(options.files);setActiveSaved(record.id);requestedStep.current=record.selectedStep;}catch(e){tell((e as Error).message);}}
 async function deleteSaved(item:Saved){
  if(!confirm(`Delete “${item.title}” from ${desktop?'this device':'this browser'}?`))return;
  try{if(desktop){await api('/library/programs/'+item.id,{method:'DELETE'});setSaved(await api('/library/programs'));}else{const next=saved.filter(s=>s.id!==item.id);localStorage.setItem('spandy-shows-programs',JSON.stringify(next));setSaved(next);}if(activeSaved===item.id)setActiveSaved(null);}catch(e){tell((e as Error).message);}
 }
 async function openNative(){try{const file=await window.spandyDesktop?.openProgram();if(!file)return;
  const record=readProgramFile(file,language);load({id:'opened',title:record.title,source:record.source,stdin:record.stdin,category:'Your code',description:''},record.language,record.nativeMode,record.cppStandard);setProgramArgs(record.arguments.join('\n'));setProgramFiles(record.files);requestedStep.current=record.selectedStep;
 }catch(e){tell((e as Error).message);}}
 async function importDeviceProgram(){
  if(saving)return;setSaving(true);
  try{const file=await window.spandyDesktop?.openProgram(true);if(!file)return;const record=readProgramFile(file,language);
   await api('/library/programs',{method:'POST',body:JSON.stringify(record)});setSaved(await api('/library/programs'));tell('Program added to My programs.');
  }catch(e){tell((e as Error).message);}finally{setSaving(false);}
 }
 function exportProgram(){const blob=new Blob([JSON.stringify({format:'spandy-shows-program',version:1,title,language,source,stdin,arguments:programArgs.replace(/\r\n/g,'\n').split('\n').filter(Boolean),files:programFiles,nativeMode,cppStandard,selectedStep:stale?0:step},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=title.replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,60)+'.spandy.json';a.click();URL.revokeObjectURL(url);}
 function download(){const blob=new Blob([source],{type:'text/plain'}),url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=fileName;a.click();URL.revokeObjectURL(url);}
 async function copyCode(){try{await navigator.clipboard.writeText(source);tell('Code copied.');}catch{setModal('copy');}}
 async function makeShare(){setModal('share');if(desktop)return;setSharing(true);setShareUrl('');try{const record=await api('/shares',{method:'POST',body:JSON.stringify({language,source,stdin,arguments:programArgs.replace(/\r\n/g,'\n').split('\n').filter(Boolean),files:programFiles,nativeMode,cppStandard,title,selectedStep:stale?0:step})});setShareUrl(`${location.origin}/?share=${record.id}`);}catch(e){tell((e as Error).message)}finally{setSharing(false)}}
 const status=inputIssue?'Input issue':stale?'Edited':atInput?'Waiting for input':error?'Unavailable':execution==='visualize'&&playbackReady?(playing?'Playing':step===max&&trace?.status==='completed'?'Completed':'Paused'):running?(execution==='visualize'?'Preparing steps':'Running'):trace?.status==='completed'?'Completed':trace?'Stopped':'Ready';
 return <>
 <a href="#workspace" className="skip-link">Skip to workspace</a>
 <header className="app-header">
  <a href="/" className="brand" aria-label="Spandy Shows home"><img src="/spandy-shows-icon.png" alt="" width="44" height="44"/><span>Spandy Shows<small>See your code, step by step.</small></span></a>
  <nav className="header-nav" aria-label="Workspace actions">
   <div className="document-actions">{desktop&&<><span className="program-title" title={title}>{title}</span><button className="small-button" aria-label="Open program file" onClick={()=>void openNative()}><FolderOpen size={16}/><span>Open</span></button></>}<button className="small-button" aria-label="Save" title={desktop?'Save on this device':'Save in this browser'} onClick={saveLocal}><Save size={16}/><span>Save</span></button><button className="small-button" aria-label="Share" title="Share program" onClick={()=>void makeShare()}><Link size={16}/><span>Share</span></button></div>
   <button className="nav-action" aria-label="Examples" onClick={()=>{setSearch('');setExampleTab(language);setModal('examples')}}><BookOpen size={17}/><span>Examples</span></button>
   <button className="nav-action" aria-label="My programs" onClick={()=>{setSearch('');setModal('saved')}}><Save size={17}/><span>My programs</span></button>
   <label className="appearance-control"><span className="sr-only">Appearance</span><select aria-label="Appearance" value={appearance} onChange={e=>setAppearance(themePreference(e.target.value))}><option value="system">System theme</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
   <button className="icon-button" aria-label="Help and keyboard shortcuts" onClick={()=>setModal('help')}><HelpCircle size={19}/></button>
  </nav>
 </header>
 <main id="workspace">
  <h1 className="sr-only">Spandy Shows code compiler and visualizer</h1>
  <div className="workspace-toolbar">
   <div className="language-tabs" role="tablist" aria-label="Programming language">{(['python','java','c','cpp'] as Language[]).map(l=><button key={l} role="tab" aria-selected={language===l} className={language===l?'selected':''} onClick={()=>selectLanguage(l)}>{languageName[l]}</button>)}</div>

  </div>
  <div ref={gridRef} className={`workspace-grid${dragging?' dragging':''}`} style={{'--split':`${(split*100).toFixed(2)}%`} as CSSProperties}>
   <section className={`code-panel${zen?' zen-editor':''}`} aria-label="Source code">
    <div className="panel-top code-top"><div className="file-label"><FileCode2 size={16}/><span>{fileName}</span></div><div className="code-tools"><button className="small-button" aria-pressed={zen} onClick={()=>setZen(x=>!x)}>{zen?'Exit Zen':'Zen'}</button><label className="editor-size"><span className="sr-only">Editor text size</span><select aria-label="Editor text size" value={fontSize} onChange={e=>setFontSize(editorSize(e.target.value))}>{[12,13,14,15,16,18,20,22].map(n=><option key={n} value={n}>{n}px</option>)}</select></label><button className="copy-code" onClick={()=>void copyCode()} aria-label="Copy code" title="Copy code"><Copy size={15}/><span>Copy code</span></button><button className="icon-button" aria-label="Download source code" title="Download source code" onClick={download}><Download size={17}/></button></div></div>
    {Object.keys(programFiles).some(name=>decodeText(programFiles[name])!==null)&&<div className="editor-file-tabs" role="tablist" aria-label="Source files">{['main',...Object.keys(programFiles).filter(name=>decodeText(programFiles[name])!==null)].map(name=><button type="button" role="tab" aria-selected={activeFile===name} key={name} onClick={()=>{setActiveFile(name);setDocumentVersion(v=>v+1)}}>{name==='main'?fileName:name}</button>)}</div>}<div className="editor-wrapper"><Suspense fallback={<div role="status">Loading editor…</div>}><CodeEditor source={editorSource} documentKey={`${language}:${activeFile==='main'?mainKey:activeFile}`} documentVersion={documentVersion} language={language} onChange={editFile} line={activeFile!=='main'?undefined:execution==='visualize'?pending&&step===max?pending.line:current?.location?.line||(current?.event==='terminated'?trace?.diagnostics.find(d=>d.severity==='error'&&d.line)?.line:undefined):pending?.line} trace={stale||activeFile!=='main'?null:trace} theme={theme} fontSize={fontSize} onRun={()=>{if(!running)void execute('run')}} onVisualize={()=>{if(!running)void execute('visualize')}}/></Suspense></div>
    <div className="run-section">{running?<button className="run-button" onClick={e=>{if(e.detail<=1)void cancel()}} onKeyDown={e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()}}>{!pending&&<LoaderCircle className="spin" size={17}/>}Stop execution<X size={16}/></button>:<><button className="run-button" onClick={()=>void execute('visualize')} title="Visualize (Ctrl + Shift + Enter)"><Play fill="currentColor" size={15}/>Visualize</button><button className="visualize-button" onClick={()=>void execute('run')} title="Run code (Ctrl + Enter)">Run code<ArrowUpRight size={16}/></button></>}</div>

   </section>
   <div className="split-handle" role="separator" aria-label="Resize code and output panels" aria-orientation="vertical" aria-valuemin={28} aria-valuemax={72} aria-valuenow={Math.round(split*100)} tabIndex={0}
    onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);setDragging(true);}}
    onPointerMove={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))return;const rect=gridRef.current!.getBoundingClientRect();resizeSplit((e.clientX-rect.left)/rect.width);}}
    onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);setDragging(false);resizeSplit(splitRef.current,true);}}
    onPointerCancel={()=>{setDragging(false);resizeSplit(splitRef.current,true);}} onLostPointerCapture={()=>setDragging(false)}
    onDoubleClick={()=>resizeSplit(.44,true)} onKeyDown={e=>{if(['ArrowLeft','ArrowRight','Home'].includes(e.key)){e.preventDefault();e.stopPropagation();resizeSplit(e.key==='Home'?.44:split+(e.key==='ArrowLeft'?-.02:.02),true);}}}/>
   <section className={`visual-panel mode-${execution} viewing-${viewMode}`} aria-label="Execution visualization">
    <div className="panel-top visual-top"><h2>Inside your program</h2><div className="view-switch" role="group" aria-label="Visualization view">{(['classic','canvas'] as const).map(mode=><button key={mode} aria-pressed={viewMode===mode} onClick={()=>setViewMode(mode)}>{mode==='classic'?'Classic':'Canvas'}</button>)}</div>{(filesVisible.snapshots||filesVisible.generated)&&<button className="small-button files-jump" onClick={()=>document.getElementById(filesVisible.snapshots?'step-files':'generated-files-anchor')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}>Files ({filesVisible.snapshots?current!.files!.length:Object.keys(generatedFiles).length}) ↓</button>}{hasObjects&&<button className="memory-toggle" aria-expanded={showObjects} aria-controls="program-inspector" onClick={()=>setShowObjects(x=>!x)}>Objects &amp; memory<ChevronDown size={15} className={showObjects?'expanded':''}/></button>}</div>
    <div ref={visualContent} className="visual-content" tabIndex={0} role="region" aria-label="Output and execution details">
    <div className="execution-meta"><span className={`status-pill ${error||inputIssue?'status-error':''}`}>{running&&!pending&&<LoaderCircle size={13} className="spin"/>}<span className="status-dot"/>{status}</span>{pending&&(execution==='run'||step===max)?<code>Line {pending.line} · input</code>:execution==='visualize'&&current?.location&&<code>{current.location.phase==='before'?'Next':'Recorded'} · line {current.location.line}</code>}</div>
    {error&&<div className="diagnostics service-error" role="alert"><h3>Execution service</h3><p>{error}</p><button className="small-button" onClick={()=>void api('/health').then(h=>{setHealth(h);void execute(execution);}).catch(e=>setError(e.message))}>Try again</button></div>}
    <Output key={runSerial.current} text={playbackOutput(execution,running,atInput,current?.stdout||'',liveOutput)} inputs={echoes.filter(e=>execution==='run'||step>e.stepIndex)}>{pending&&(execution==='run'||step===max)&&<form className="runtime-input" onSubmit={e=>{e.preventDefault();void submitInput()}} aria-label="Runtime program input">
     <div className="input-heading"><label htmlFor="runtime-input"><Terminal size={15}/>Program input</label><span>Line {pending.line} · {pending.type==='text'?'text':pending.type}</span></div>
     <div className="runtime-input-row"><input ref={inputField} id="runtime-input" aria-label="Program input" aria-describedby="runtime-input-help" autoComplete="off" spellCheck={false} maxLength={4096} inputMode={pending.type==='integer'?'numeric':pending.type==='number'?'decimal':'text'} placeholder={`Enter ${pending.type==='integer'?'an integer':pending.type==='number'?'a number':pending.type==='character'?'a character':'text'}…`} value={response} disabled={sending} onChange={e=>{setResponse(e.target.value);setInputIssue('')}}/><button type="submit" className="small-button" disabled={sending}>{sending?<LoaderCircle size={16} className="spin"/>:<ArrowUpRight size={16}/>}Continue</button></div>
     <div className="input-actions"><p id="runtime-input-help" className="input-help">Enter to continue. Send EOF when there is no more input.</p><button type="button" className="small-button" disabled={sending} onClick={()=>void submitInput(true)}>Send EOF</button></div>
     {inputIssue&&<p className="input-issue" role="alert">{inputIssue}</p>}
    </form>}</Output>

    {pending&&execution==='visualize'&&step!==max&&<div className="waiting-replay"><span>Program waiting for input at line {pending.line}.</span><button className="small-button" onClick={()=>{setPlaying(false);setStep(max)}}>Go to input line<ArrowUpRight size={14}/></button></div>}

    {!stale&&!!trace?.diagnostics.length&&<section className="diagnostics" aria-label="Compiler and runtime diagnostics"><h3>{trace.diagnostics.some(d=>d.severity==='error')?'Errors':'Warnings'}</h3>{trace.diagnostics.map((d,i)=><div key={i} className={d.severity}>{d.line&&<button className="diagnostic-jump" onClick={()=>editorAction('jump',d.line,d.column)}>Go to line {d.line}</button>}<pre>{diagnosticText(d.message)}</pre>{errorHint(d.message)&&<p className="error-hint">Hint: {errorHint(d.message)}</p>}</div>)}</section>}
    {current?.stderr&&!trace?.diagnostics.some(d=>d.message.includes(current.stderr))&&<section className="diagnostics" aria-label="Standard error"><h3>Standard error</h3><pre>{current.stderr}</pre></section>}
    {!stale&&trace?.status==='truncated'&&!trace.diagnostics.length&&<section className="diagnostics" role="alert"><h3>Execution limit reached</h3><p>{trace.terminationReason==='step_limit'?'Visualize records up to 20,000 steps. Use Run code for longer executions.':`Execution stopped: ${trace.terminationReason.replaceAll('_',' ')}.`}</p></section>}
    {viewMode==='classic'&&(execution==='visualize'&&current?<StepExplanation step={current} previous={previous} source={traceSource} diagnostics={trace?.diagnostics} accesses={accesses} names={names} reveal={key=>{setPlaying(false);setShowObjects(true);setMemoryFocus({key,step:current});}}/>:<p>Visualize a program to explore each recorded step.</p>)}
    {current&&(execution==='visualize'||showObjects)&&<Diagram source={traceSource} execution={trace||undefined} onDragStart={()=>setPlaying(false)} mode={viewMode} step={current} previous={previous} labelsFrom={prior} objectOrder={objectOrder} showObjects={showObjects} accesses={accesses} focus={memoryFocus?.step===current?memoryFocus:undefined}/>}
    {filesVisible.snapshots&&<section id="step-files" className="diagnostics" aria-label="Files at this step"><h3>Files at this step</h3><p>Recorded bytes visible on disk (up to 8 KiB per file). Save As exports this snapshot. Streams may still hold unflushed data; visualization does not force a flush.</p><GeneratedFiles heading={null} files={Object.fromEntries(current!.files!.map(file=>[file.name,file.data]))} savedPaths={{}} download={downloadResult} onError={tell}/></section>}
    {filesVisible.generated&&<div id="generated-files-anchor"><GeneratedFiles files={generatedFiles} savedPaths={savedPaths} download={downloadResult} onError={tell}/></div>}
    </div>
   </section>
  </div>
  <section className="playback" aria-label="Execution playback">
   <div className="step-counter"><span>Step</span><strong>{playbackReady?step+1:'—'}<span> / {playbackReady?max+1:'—'}</span></strong></div>
   <div className="playback-buttons">
    <button disabled={disabled||step===0} onClick={()=>{setPlaying(false);setStep(0)}} aria-label="First step" title="First step (Home / Ctrl + ←)"><SkipBack size={18}/></button>
    <button disabled={disabled||step===0} onClick={()=>{setPlaying(false);setStep(x=>Math.max(0,x-1))}} aria-label="Previous step" title="Previous step (←)"><ChevronLeft size={22}/></button>
    <button className="play-pause" disabled={disabled} aria-label={playing?'Pause playback':'Play execution'} title="Play / pause (Space)" onClick={()=>{if(step===max&&!running)setStep(0);setPlaying(x=>!x)}}>{playing?<Pause size={17} fill="currentColor"/>:<Play size={17} fill="currentColor"/>}</button>
    <button disabled={disabled||step===max} onClick={()=>{setPlaying(false);setStep(x=>Math.min(max,x+1))}} aria-label="Next step" title="Next step (→)"><ChevronRight size={22}/></button>
    <button disabled={disabled||step===max} onClick={()=>{setPlaying(false);setStep(max)}} aria-label="Last step" title="Last step (End / Ctrl + →)"><SkipForward size={18}/></button>
   </div>
   <div className="timeline"><input type="range" aria-label="Execution step" aria-valuetext={playbackReady?`Step ${step+1} of ${max+1}`:'Visualize a program to inspect its steps'} min={0} max={playbackReady?max:1} value={playbackReady?step:0} disabled={disabled} onChange={e=>{setPlaying(false);setStep(Number(e.target.value))}}/></div>
   <div className="speed-control"><label htmlFor="speed">Speed</label><select id="speed" aria-label="Playback speed" value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value={.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option></select></div>
  </section>
  <footer className="workspace-footer"><span>Python · Java · C · C++</span><span className="shortcut-hint"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> run <span>·</span> <kbd>←</kbd><kbd>→</kbd> step</span><button onClick={()=>setModal('help')}>Help<ArrowUpRight size={13}/></button></footer>
 </main>
 <dialog ref={dialog} className={`modal modal-${modal}`} onCancel={()=>setModal(null)} onClick={e=>{if(e.target===e.currentTarget)setModal(null)}} aria-label={modal==='help'?'About Spandy Shows':modal==='examples'?'Example library':modal==='share'?'Share program':modal==='copy'?'Copy source code':modal==='save'?'Save program':'Saved programs'}>
  <div className="modal-inner"><div className="modal-heading"><div><span className="eyebrow">SPANDY SHOWS</span><h2>{modal==='examples'?'Examples':modal==='saved'?'My programs':modal==='share'?'Share program':modal==='copy'?'Copy code':modal==='save'?(renaming?'Rename program':'Save program'):'Help & shortcuts'}</h2></div><button className="icon-button" aria-label="Close dialog" onClick={()=>setModal(null)}><X size={20}/></button></div>
   {modal==='examples'&&<><p className="modal-description">Choose a program to run or explore.</p><div className="example-controls"><div className="language-tabs">{(['python','java','c','cpp']as Language[]).map(l=><button key={l} className={exampleTab===l?'selected':''} onClick={()=>{setExampleTab(l);setExampleCategory('All')}}>{languageName[l]}</button>)}</div><select aria-label="Example topic" value={exampleCategory} onChange={e=>setExampleCategory(e.target.value)}>{['All',...new Set(examples[exampleTab].map(x=>x.category))].map(topic=><option key={topic}>{topic}</option>)}</select><input type="search" aria-label="Search examples" placeholder="Find a concept…" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="example-list">{examples[exampleTab].filter(x=>(exampleCategory==='All'||x.category===exampleCategory)&&(x.title+x.category+x.description).toLowerCase().includes(search.toLowerCase())).map((ex,i)=><button className="example-card" key={ex.id} onClick={()=>load(ex,exampleTab)}><span className="example-number">{String(i+1).padStart(2,'0')}</span><div><small>{ex.category}</small><h3>{ex.title}</h3><p>{ex.description}</p></div><ArrowUpRight size={17}/></button>)}</div></>}
   {modal==='saved'&&<>{desktop&&<><button className="small-button" onClick={()=>void api('/library/backup').then(record=>{const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));link.href=url;link.download='Spandy-Shows-Library-Backup.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}).catch(e=>tell(e.message))}>Back up library</button><label className="small-button">Restore library<input type="file" accept=".json" className="sr-only" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>32*1024*1024)throw new Error('Choose a backup smaller than 32 MiB.');const backup=JSON.parse(await file.text());if(backup.format!=='spandy-shows-programs'||!Array.isArray(backup.programs))throw new Error('Choose a Spandy Shows library backup.');const records=backup.programs.map((p:any)=>readProgramFile({name:'program.spandy.json',source:JSON.stringify({...p,format:'spandy-shows-program'})}));let count=0;for(const record of records){await api('/library/programs',{method:'POST',body:JSON.stringify(record)});count++;}setSaved(await api('/library/programs'));tell(count+' programs restored. Existing programs were kept.');}catch(error){setSaved(await api('/library/programs'));tell((error as Error).message);}}}/></label></>}<button className="small-button" onClick={()=>{try{const entries=JSON.parse(localStorage.getItem('spandy-shows-recovery')||'[]');if(!entries.length){tell('No recovery copies yet.');return;}const p=entries[0];load({id:'recovered',title:p.title,source:p.source,stdin:p.stdin,category:'Recovery',description:''},p.language,p.nativeMode,p.cppStandard);setProgramFiles(p.files||{});setProgramArgs((p.arguments||[]).join('\n'));}catch{tell('Could not read recovery copy.');}}}>Recover previous program</button><p className="modal-description">{desktop?'Named programs saved on this device. They remain here after closing the app.':'Up to 30 named programs, saved in this browser.'}</p><div className="library-tools"><input type="search" aria-label="Search saved programs" placeholder="Find a program…" value={search} onChange={e=>setSearch(e.target.value)}/>{desktop&&<button className="small-button" disabled={saving} title="Choose a program file and add it to My programs" onClick={()=>void importDeviceProgram()}><FolderOpen size={16}/>Device folder · Add program</button>}</div>{saved.length?<div className="saved-list">{saved.filter(s=>(s.title+languageName[s.language]).toLowerCase().includes(search.toLowerCase())).map(s=><div className="saved-item" key={s.id}><button onClick={()=>void openSaved(s)}><FileCode2 size={20}/><div><strong>{s.title}</strong><small>{languageName[s.language]} · {new Date(s.updated||s.created).toLocaleDateString()}</small></div><ArrowUpRight size={15}/></button><button className="icon-button" aria-label={`Rename ${s.title}`} onClick={()=>{setSaveName(s.title);setRenaming(s);setModal('save')}}><Pencil size={15}/></button><button className="icon-button" aria-label={`Delete ${s.title}`} onClick={()=>void deleteSaved(s)}><Trash2 size={15}/></button></div>)}</div>:<p className="saved-empty">Use Save to name and keep a program here.</p>}</>}
   {modal==='save'&&<form className="save-form" onSubmit={e=>{e.preventDefault();void commitSave();}}><p className="modal-description">{renaming?'Choose a new name for this program.':desktop?'Name your program, then choose a folder for the source code file. A copy will also appear in My programs.':'Name your program and save it in this browser.'}</p><label htmlFor="program-name">Program name</label><input id="program-name" value={saveName} onChange={e=>setSaveName(e.target.value)} maxLength={80} required autoFocus/><div className="save-actions"><button type="button" className="small-button" onClick={()=>setModal(null)}>Cancel</button><button type="submit" className="run-button" disabled={saving}>{saving?<LoaderCircle size={16} className="spin"/>:<Save size={16}/>} {renaming?'Rename program':desktop?'Choose location…':'Save program'}</button></div></form>}
   {modal==='copy'&&<><p className="modal-description">Select the source below and copy it.</p><textarea className="copy-source" aria-label="Source code to copy" value={source} readOnly onFocus={e=>e.target.select()}/></>}
   {modal==='share'&&(desktop?<><p className="modal-description">Export a program file to send to another device. It includes your code, language, name and input. Open it through File → Open in Spandy Shows.</p><div className="save-actions"><button className="small-button" onClick={()=>void copyCode()}><Copy size={16}/>Copy code</button><button className="run-button" onClick={exportProgram}><Download size={16}/>Export program</button></div></>:<><p className="modal-description">Shares your code, language, input, arguments, attached files and selected step.</p>{sharing?<div className="share-loading"><LoaderCircle className="spin" size={20}/>Creating a link…</div>:shareUrl?<><label className="share-label" htmlFor="share-url">Program link</label><div className="share-link"><input id="share-url" value={shareUrl} readOnly onFocus={e=>e.target.select()}/><button aria-label="Copy share link" onClick={()=>void navigator.clipboard.writeText(shareUrl).then(()=>tell('Link copied.')).catch(()=>tell('Select the link to copy it.'))}><Copy size={18}/></button></div><p className="share-note">Anyone with the link can read the source. Links expire in 30 days.{location.hostname==='127.0.0.1'||location.hostname==='localhost'?' This local link works on this computer.':''}</p></>:<p>Could not create a link. Try again when the execution service is available.</p>}</>)}
   {modal==='help'&&<div className="help-content">
    <p>Spandy Shows. <strong>See your code, step by step.</strong></p>
    {desktop&&<><h3>Your device</h3><button className="small-button" onClick={()=>void window.spandyDesktop?.selectPythonEnvironment?.().then(path=>path&&tell('Python environment saved. Restart the app to use it.')).catch(e=>tell(e.message))}>Choose Python 3.12 site-packages</button><button className="small-button" onClick={()=>void window.spandyDesktop?.resetPythonEnvironment?.().then(()=>tell('Bundled Python selected for next launch.'))}>Use bundled Python</button><p>Your named programs are stored permanently in the local device library. Save writes a normal .py, .java, .c or .cpp source file in your chosen folder and keeps its settings in My programs. Device folder adds an existing program to My programs. Rename changes its library name. File → Open reads Python, Java, C, C++ and exported Spandy Shows program files. Share exports a file that you can transfer yourself. Your draft and theme are restored on reopening. Closing the app also stops its compiler service.</p></>}
    <h3>Run or visualize</h3><p><strong>Run code</strong> compiles and executes your program, then shows the complete output. <strong>Visualize</strong> records execution so you can inspect variables, read each step explanation and move between steps. While waiting for input you can replay the recorded prefix, then return to the input line to continue. Open <strong>Objects & memory</strong> when relevant data is available. The memory view opens while visualizing.</p>
    <h3>Input</h3><p>Run or visualize your program. When it reaches an input read, Program input appears below Output. Enter one response and press Enter or Continue. The same execution resumes until its next read. Type hints follow the input statement; the real runtime validates conversions and reports errors. Submitted responses appear in blue in Output.</p>
    <h3>Studio tools</h3><p>Attached UTF-8 files have their own editor tabs. Ctrl+Space offers snippets and names from the file. Zen expands the editor. Classic keeps output, explanations and memory together. Canvas adds a movable memory board with zoom controls.</p><p>Job time includes compilation, tracing and input waits. Memory is sampled worker-tree memory (private where available). Desktop application zoom uses Ctrl+=, Ctrl+- and Ctrl+0.</p><h3>Keyboard shortcuts</h3><dl className="shortcut-list"><dt>Ctrl / ⌘ + Enter</dt><dd>Run code from the editor</dd><dt>Ctrl / ⌘ + Shift + Enter</dt><dd>Visualize</dd><dt>← / →</dt><dd>Previous / next step</dd><dt>Home / End</dt><dd>First / last step</dd><dt>Ctrl / ⌘ + ← / →</dt><dd>First / last step</dd><dt>Space</dt><dd>Play / pause</dd></dl><p>Typing and normal button keyboard controls keep their usual behavior.</p>
    <h3>Supported programs</h3><p>Run Python, Java, GNU C17 and C++17/20/23. Choose C++ in the language rail. New C++ programs use C++20; imported programs retain their saved standard and helper files. The trace follows the code in the editor.</p><p>Python and Java record user threads. C pointers can link to declared storage and supported heap allocations. The memory panel labels observed freed addresses and preserves array indexes during playback. C values can include uninitialized bytes when the debugger cannot determine whether the program wrote them.</p><p>Save visual output as a PNG or JPEG under <code>files/</code> to see a preview. Native GUI windows need a desktop environment. Java <code>System.console()</code> needs a real terminal.</p>
    <h3>Limits</h3><p>10,000 source lines, 1 MiB source, 64 KiB interactive input, 60 seconds for Run code and 300 seconds for Visualize preparation including compilation, up to three minutes waiting per input, {health?.limits?.memoryMiB??768} MiB memory for this device and 64 KiB of preview output per stream in Run code. Intermediate Visualize snapshots retain up to 8 KiB per stream and the final step shows up to 64 KiB. Visualize records up to 20,000 snapshots and 64 MiB of trace data. Run code has no snapshot limit. Memory views show up to 6 levels, 80 objects and 40 items per collection; C arrays show up to 128 elements each and 1,024 cells per step. Programs use their complete arrays during execution.</p>
    <h3>Connected engines</h3><div className="engine-list">{(['python','java','c','cpp']as Language[]).map(l=><div key={l}><span className={`connection-dot ${health?.languages[l]?'connected':''}`}/>{languageName[l]}<span>{health?.languages[l]?'available':'unavailable'}</span></div>)}</div>
    <p className="help-fine">{health?.executionMode==='trusted-local'?'Private local execution: run your own code. Process limits do not isolate untrusted programs.':'Public hosting requires a verified hardened sandbox.'} {health?.persistence&&`Persistence: ${health.persistence}.`}</p>
   </div>}
  </div>
 </dialog>
 {toast&&<div className="toast" role="status"><Check size={16}/>{toast}</div>}
 </>;
}
