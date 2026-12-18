import type {Trace,Step} from './types';

// Hide only unused JVM startup arguments in the presentation. The raw trace
// stays intact, including all object identities and every user-created array.
const presentations=new WeakMap<Step,Map<string,Step>>();
export function inspectorTrace(trace:Trace|null,source:string):Trace|null{
 if(!trace||trace.language!=='java')return trace;
 const tokens=source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,m=>' '.repeat(m.length));
 const parameter=tokens.match(/\bmain\s*\(\s*(?:final\s+)?(?:java\.lang\.)?String\s*(?:(?:\[\s*\]|\.\.\.)\s*(\w+)|(\w+)\s*\[\s*\])\s*\)/);
 const name=parameter?.[1]||parameter?.[2];
 if(!name||Array.from(tokens.matchAll(/\b\w+\b/g)).filter(m=>m[0]===name).length!==1)return trace;
 return {...trace,steps:trace.steps.map(step=>{
  const cached=presentations.get(step)?.get(name);if(cached)return cached;
  const hidden=new Set<string>();
  for(const frame of step.frames){const value=frame.locals[name];const object=value?.ref&&step.objects[value.ref];if(frame.name==='main'&&object&&object.type==='java.lang.String[]'&&object.length===0)hidden.add(object.id);}
  if(!hidden.size)return step;
  const result={...step,frames:step.frames.map(frame=>({...frame,locals:Object.fromEntries(Object.entries(frame.locals).filter(([key,value])=>!(frame.name==='main'&&key===name&&value.ref&&hidden.has(value.ref))))})),objects:Object.fromEntries(Object.entries(step.objects).filter(([id])=>!hidden.has(id)))};
  const cache=presentations.get(step)||new Map<string,Step>();cache.set(name,result);presentations.set(step,cache);return result;
 })};
}
