import type {Step,Value} from './types.ts';
import {changed,display} from './types.ts';
import {liveComparison} from './comparison.ts';

function nextInstruction(step:Step,source:string,code:string){
 if(!code||step.event==='completed'||step.event==='terminated'||step.location?.phase!=='before')return '';
 const comparison=liveComparison(step,source);
 if(comparison){
  const operators:Record<string,string>={'==':'equals','!=':'differs from','<':'is less than','<=':'is less than or equal to','>':'is greater than','>=':'is greater than or equal to','in':'is in','not in':'is not in','is':'is the same object as','is not':'is a different object from'};
  const decisions=comparison.items.map(c=>`the test “${c.left.label} (${display(c.left.value)}) ${operators[c.operator]||c.operator} ${c.right.label} (${display(c.right.value)})” is ${c.result?'true':'false'}`).join('; ');
  return `Next, the program checks ${comparison.expression}. With the recorded values, ${decisions}.${comparison.skipped?' The remaining part is skipped by short-circuit evaluation.':''}`;
 }
 if(/\b(scanf|fscanf|input|nextInt|nextDouble|nextLine|getline)\s*\(|\bcin\s*>>/.test(code))return 'Next, the program reads input and stores the result. If it needs a response, enter it below Output.';
 if(/\b(printf|puts|print|println)\s*\(|\bcout\s*<</.test(code))return 'Next, the program writes the requested text or values to Output. The next recorded step will show the result.';
 if(/^return\b/.test(code))return 'Next, this function finishes and passes its result, if any, back to the place that called it.';
 if(/^for\b/.test(code))return 'Next, the loop advances or checks whether another iteration should run. Its body repeats while the loop has more work.';
 if(/^while\b/.test(code))return 'Next, the program checks the loop condition. A true result enters the body; a false result leaves the loop.';
 if(/^(?:}\s*)?(?:if|elif|else\s+if)\b/.test(code))return 'Next, the program tests this condition to choose which branch runs. The following step shows the path taken.';
 if(/^(?:}\s*)?else\b/.test(code))return 'Next, execution continues along the alternative branch selected by the earlier condition.';
 if(/\b(break|continue)\b/.test(code))return /\bbreak\b/.test(code)?'Next, break leaves the current loop or switch. Execution continues after it.':'Next, continue skips the rest of this iteration and advances the loop.';
 if(/(?:\+\+|--|[+*/%-]?=(?!=))/.test(code))return 'Next, the program calculates and stores a value. Watch the highlighted variable or array cell in the following step to see what changed.';
 return '';
}

export function describeStep(step:Step, previous:Step|undefined, source:string){
 const changes:{name:string;before?:Value;after?:Value}[]=[];
 const globalsVisible=Object.keys(step.globals).length>0;
 const scopes=[{name:step.frames.length?'global.':'',now:step.globals,old:previous?.globals},...step.frames.map(f=>({name:step.frames.length>1||globalsVisible?`${f.name} (${f.id}).`:'',now:f.locals,old:previous?.frames.find(p=>p.id===f.id)?.locals}))];
 for(const scope of scopes)for(const [name,after] of Object.entries(scope.now)){
  const before=scope.old?.[name];if(changed(after,before))changes.push({name:scope.name+name,before,after});
 }
 for(const scope of scopes)for(const [name,before] of Object.entries(scope.old||{}))if(!(name in scope.now))changes.push({name:scope.name+name,before});
 for(const frame of previous?.frames||[])if(!step.frames.some(f=>f.id===frame.id))for(const [name,before] of Object.entries(frame.locals))changes.push({name:`${frame.name} (${frame.id}).${name}`,before});
 const lines=source.split('\n'), next=step.location?lines[step.location.line-1]?.trim()||'':'';
 const objectChanges=Object.values(step.objects).filter(o=>previous?.objects[o.id]&&changed(o,previous.objects[o.id]));
 const printed=!!previous&&step.stdout!==previous.stdout;
 let title='Ready for the next line';
 let reason='The highlighted line runs next. The values below show the program state before that line executes.';
 if(step.note==='resume'){title='Execution resumed';reason='The generator or async function continues from its saved position, keeping the same frame and local values.';}
 else if(step.event==='call'){title=`Entered ${step.frames.at(-1)?.name||'the program'}`;reason='A function call creates a stack frame. Its parameters and local variables appear in that frame.';}
 else if(step.note==='yield'){title='Generator yielded';reason=`The generator yields ${step.returnValue?display(step.returnValue):'a value'} and pauses. It can resume later with its local values preserved.`;}
 else if(step.note==='suspend'){title='Async function paused';reason='The async function pauses at a yield or await point. Its local values are preserved until execution resumes.';}
 else if(step.event==='return'){title='Function returned';reason=step.returnValue&&step.returnValue.type!=='void'?`The function returns ${display(step.returnValue)} to its caller.`:'Control returns to the caller. The remaining stack shows where execution continues.';}
 else if(step.exception){title=step.exception.type;reason=step.exception.message||'The runtime raised an exception at this point.';}
 else if(step.event==='completed'){title='Program completed';reason='All executed lines have finished. Use the arrows or timeline to replay the recorded values and output.';}
 else if(step.event==='terminated'){title='Execution stopped';reason=step.note?.replaceAll('_',' ')||'The program stopped before normal completion.';}
 else if(changes.length){title=changes.length===1?`${changes[0].name} ${!changes[0].after?'left scope':changes[0].before?'changed':'was created'}`:`${changes.length} variable values changed`;reason=previous?.location?`After line ${previous.location.line}, the recorded values changed as shown below. The highlighted line runs next.`:'These are the values available in the current scope.';}
 else if(objectChanges.length){title='Object contents changed';reason=previous?.location?`The recorded object values changed after line ${previous.location.line}.`:'The recorded object values changed.';}
 else if(step.files?.some(file=>!previous?.files?.some(old=>old.name===file.name&&old.data===file.data))){title='File updated';reason=step.files.filter(file=>!previous?.files?.some(old=>old.name===file.name&&old.data===file.data)).map(file=>file.name).join(', ')+' changed in the recorded disk snapshot.';}
 else if(printed){title='Output written';reason=previous?.location?`Line ${previous.location.line} wrote to standard output. Output shows everything printed up to this step.`:'The program wrote to standard output.';}
 else if(previous?.location&&step.location){
  const code=lines[previous.location.line-1]?.trim()||'';
  if(/^(for|while)\b/.test(code)){title='Loop check';reason=`Loop checks ${code.replace(/[{:]+$/, '').trim()}. The runtime moved from line ${previous.location.line} to line ${step.location.line} after evaluating the loop. The highlighted line is the next instruction.`;}
  else if(/^(if|else|switch|case)\b/.test(code)){title='Branch selected';reason=`After line ${previous.location.line}, control moved to line ${step.location.line}. This is the path chosen by the runtime.`;}
  else{title=`Reached line ${step.location.line}`;reason=`Control moved from line ${previous.location.line} to line ${step.location.line}. No displayed variable values changed between these snapshots.`;}
 }
 return {title,reason,next,instruction:nextInstruction(step,source,next),changes:step.event==='completed'?[]:changes,objectChanges};
}

