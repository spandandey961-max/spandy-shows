import type {Step,Value} from './types.ts';
import {display} from './types.ts';
import {memoryTarget} from './memoryLayout.ts';
export type Operand={value:Value;label:string;resolved:string;key?:string;indices:string[]};
export type Comparison={left:Operand;right:Operand;operator:string;result:boolean;join?:string};
export type LiveComparison={items:Comparison[];skipped:boolean;result:boolean;line:number;expression:string};
type Node={kind:'atom'|'unary'|'binary'|'index'|'member'|'length';text:string;op?:string;left?:Node;right?:Node;grouped?:boolean};
type Resolved={value:Value;key?:string;resolved:string;indices:string[]};
class Unsupported extends Error {}
function fail():never{throw new Unsupported();}
const primitive=(value:string|number|boolean|null,type:string=typeof value):Value=>({kind:value===null?'null':'primitive',type,value});
const comparisons=new Set(['==','!=','<','<=','>','>=','in','not in','is','is not']);
const precedence:Record<string,number>={'or':1,'||':1,'and':2,'&&':2,'==':3,'!=':3,'<':3,'<=':3,'>':3,'>=':3,'in':3,'not in':3,'is':3,'is not':3,'+':4,'-':4,'*':5,'/':5,'//':5,'%':5};
function parse(text:string,python:boolean):Node{
 const tokens:{text:string;start:number;end:number}[]=[];
 const re=/\s+|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?:0[xX][\da-fA-F]+|\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)|[A-Za-z_]\w*|==|!=|<=|>=|&&|\|\||->|\/\/|[()[\].+*/%<>!\-]/gy;
 let pos=0,i=0;
 while(pos<text.length){re.lastIndex=pos;const m=re.exec(text);if(!m)fail();pos=re.lastIndex;if(m[0].trim())tokens.push({text:m[0],start:m.index,end:pos});if(tokens.length>160)fail();}
 const peek=()=>tokens[i]?.text;
 const take=(s:string)=>{if(peek()!==s)fail();i++;};
 const expression=(min=0):Node=>{
  const start=tokens[i]?.start??fail();let node:Node;const t=peek();
  if(['!','not','-','+','*'].includes(t)){i++;node={kind:'unary',op:t,left:expression(t==='not'&&python?3:6),text:''};}
  else if(t==='('){i++;node={...expression(),grouped:true};take(')');}
  else {if(!t||!/^(?:\w|["'])/.test(t))fail();i++;node={kind:'atom',text:t};}
  while(i<tokens.length){
   if(peek()==='['){i++;const right=expression();take(']');node={kind:'index',left:node,right,text:text.slice(start,tokens[i-1].end)};continue;}
   if(peek()==='.'||peek()==='->'){
    const op=peek();i++;const name=peek();if(!name||!/^\w+$/.test(name))fail();i++;
    node={kind:name==='length'?'length':'member',op:name,left:node,text:text.slice(start,tokens[i-1].end)};
    if(peek()==='('){if(op!=='.'||!['size','length'].includes(name))fail();i++;take(')');node.kind='length';node.text=text.slice(start,tokens[i-1].end);}continue;
   }
   if(peek()==='('&&node.kind==='atom'&&node.text==='len'&&python){i++;const inner=expression();take(')');node={kind:'length',left:inner,text:text.slice(start,tokens[i-1].end)};continue;}
   let op=peek(),count=1;
   if(op==='not'&&tokens[i+1]?.text==='in'){op='not in';count=2;}
   if(op==='is'&&tokens[i+1]?.text==='not'){op='is not';count=2;}
   const level=precedence[op];if(level===undefined||level<min)break;
   i+=count;const right=expression(level+1);node={kind:'binary',op,left:node,right,text:text.slice(start,tokens[i-1].end)};
  }
  return node.kind==='atom'?node:{...node,text:text.slice(start,tokens[i-1]?.end??0)};
 };
 const node=expression();if(i!==tokens.length)fail();return node;
}
/** Select only the active condition. Never interpret a template or bit shift as comparison. */
export function comparisonExpression(source:string,line:number,python:boolean):string|undefined{
 const lines=source.split('\n');let code=lines[line-1]?.trim();if(!code||code.startsWith('#')||code.startsWith('//'))return;
 const strip=(s:string)=>s.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\/\/.*$|#.*$/g,(all,literal)=>literal||((python&&all.startsWith('//'))||(!python&&all.startsWith('#'))?all:''));
 code=strip(code).replace(/^}\s*/,'');
 const condition=/^(?:else\s+if|if|elif|while)\b\s*/.exec(code);
 if(condition){
  let body=code.slice(condition[0].length);if(python)return body.replace(/:\s*$/,'').trim();if(!body.startsWith('('))return;
  for(let n=0;n<8;n++){
   let depth=0,quote='';
   for(let j=0;j<body.length;j++){const c=body[j];if(quote){if(c==='\\')j++;else if(c===quote)quote='';continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='(')depth++;if(c===')'&&--depth===0)return body.slice(1,j);}
   if(!lines[line+n])return;body+=' '+strip(lines[line+n]);
  }return;
 }
 const loop=/^for\s*\(([^;]*);([^;]*);([^)]*)\)/.exec(code);
 // Line-level snapshots cannot distinguish init/update/condition within a for header.
 if(loop)return !loop[1].trim()&&!loop[3].trim()?loop[2].trim():undefined;
 const assigned=/^(?:(?:const|final|static)\s+)*(?:bool|boolean|auto|int)?\s*\w+\s*=(?!=)\s*(.+?);?$/.exec(code);
 const returned=/^return\s+(.+?);?$/.exec(code);
 const expression=(assigned?.[1]||returned?.[1])?.replace(/;$/,'');if(expression){let quote='',depth=0;for(let i=0;i<expression.length;i++){const c=expression[i];if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='('||c==='[')depth++;else if(c===')'||c===']')depth--;else if(c==='?'){if(depth!==0)return;return expression.slice(0,i).trim();}}return expression.trim();}
}
/** Resolve bounded pure expressions from captured state, without evaluating student code. */
export function liveComparison(step:Step|undefined,source:string):LiveComparison|undefined{
 if(!step?.location||step.location.phase!=='before'||step.event!=='line')return;
 const file=step.location.file,python=file.endsWith('.py'),java=file.endsWith('.java'),cpp=file.endsWith('.cpp');
 const text=comparisonExpression(source,step.location.line,python);if(!text||text.length>2048)return;
 const frame=step.frames.at(-1),values={...step.globals,...frame?.locals};
 const items:Comparison[]=[];let skipped=false;
 const recorded=(v:Value|undefined):Value=>{
  if(!v||v.truncated||!['primitive','reference','null'].includes(v.kind))fail();
  if(v.kind==='primitive'){
   if(java&&!/^(?:byte|short|int|long|float|double|boolean|char|String)$/.test(v.type))fail();
   if(cpp&&typeof v.value==='number'&&!/^(?:(?:const|volatile|unsigned|signed)\s+)*(?:int|short(?: int)?|long(?: long)?(?: int)?|char|bool|float|double|size_t|std::size_t)$/.test(v.type))fail();
   if(typeof v.value==='string'&&!/^(?:(?:signed|unsigned) )?char$|^(?:str|String|std::.*string.*|string)$/.test(v.type))fail();
  }
  return v;
 };
 const char=(v:Value)=>/^(?:(?:signed|unsigned) )?char$/.test(v.type)&&typeof v.value==='string'&&v.value.length===1;
 const numeric=(r:Resolved):number=>{
  const value=char(r.value)?String(r.value.value).charCodeAt(0):r.value.value;
  if(r.value.kind!=='primitive'||typeof value!=='number'||!Number.isFinite(value))fail();
  if(Number.isInteger(value)&&!Number.isSafeInteger(value))fail();
  if(!java&&char(r.value)&&value>127)fail();return value;
 };
 const boolean=(r:Resolved):boolean=>{const v=r.value;if(v.kind==='null')return false;if(v.kind!=='primitive')fail();if(typeof v.value==='boolean')return v.value;if(typeof v.value==='number')return numeric(r)!==0;if(python&&typeof v.value==='string')return v.value.length>0;return fail();};
 const resolve=(node:Node):Resolved=>{
  const base={resolved:node.text,indices:[] as string[]};
  if(node.kind==='atom'){
   if(Object.hasOwn(values,node.text)){const owner=frame&&Object.hasOwn(frame.locals,node.text)?frame.id:'$global';return {...base,value:recorded(values[node.text]),key:memoryTarget(owner,[node.text])};}
   if(/^(?:None|null|nullptr|NULL)$/.test(node.text))return {...base,value:primitive(null)};
   if(/^(?:true|false|True|False)$/.test(node.text))return {...base,value:primitive(/^(true|True)$/.test(node.text))};
   if(/^\d/.test(node.text)){const n=!python&&/^0[0-7]+$/.test(node.text)?parseInt(node.text,8):Number(node.text);if(!Number.isFinite(n)||Number.isInteger(n)&&!Number.isSafeInteger(n))fail();return {...base,value:primitive(n,/[.eE]/.test(node.text)&&!/^0x/i.test(node.text)?'double':'int')};}
   if(/^["']/.test(node.text)){const body=node.text.slice(1,-1);if(/\\(?![nrt\\"'0])/.test(body))fail();const s=body.replace(/\\([nrt\\"'0])/g,(_,x:string)=>({n:'\n',r:'\r',t:'\t','0':'\0'}[x]??x));return {...base,value:primitive(s,!python&&node.text[0]==="'"&&s.length===1?'char':java?'String':python?'str':'literal')};}return fail();
  }
  if(node.kind==='length'&&node.text.startsWith('len(')&&Object.hasOwn(values,'len'))fail();
  const left=resolve(node.left!);
  if(node.kind==='index'){
   const index=resolve(node.right!),v=left.value;if(v.kind!=='reference'||!v.ref)fail();const obj=step.objects[v.ref];if(!obj||obj.kind!=='sequence')fail();
   let pos=numeric(index);if(!Number.isSafeInteger(pos))fail();const offset=v.path?.[0];if(v.path?.length&&(v.path.length!==1||typeof offset!=='number'))fail();
   pos+=typeof offset==='number'?offset:0;if(pos<0&&python)pos+=(obj.length??obj.items.length);if(pos<0||pos>=obj.items.length)fail();
   const names=node.right!.text.match(/\b[A-Za-z_]\w*\b/g)||[];
   const indices=[...left.indices,...names.filter(n=>Object.hasOwn(values,n)).map(n=>memoryTarget(frame&&Object.hasOwn(frame.locals,n)?frame.id:'$global',[n]))];
   return {value:recorded(obj.items[pos]),key:memoryTarget(obj.id,[pos]),resolved:left.resolved+'['+pos+']',indices};
  }
  if(node.kind==='member'||node.kind==='length'){
   const v=left.value,obj=v.kind==='reference'&&v.ref?step.objects[v.ref]:undefined;if(v.path?.length)fail();
   if(node.kind==='length'){
    if(!python&&!java&&!(cpp&&obj?.kind==='sequence'&&/std::|vector</.test(obj.type)))fail();
    if(typeof v.value==='string'&&python)return {...base,value:primitive([...v.value].length),indices:left.indices};
    if(!obj||obj.length==null||!['sequence','mapping','set'].includes(obj.kind))fail();return {...base,value:primitive(obj.length),key:left.key,indices:left.indices};
   }if(!obj)fail();return {...base,value:recorded(obj.fields[node.op!]),key:memoryTarget(obj.id,[node.op!]),indices:left.indices};
  }
  if(node.kind==='unary'){
   if(node.op==='*'){const v=left.value;if(v.kind!=='reference'||!v.ref)fail();const obj=step.objects[v.ref];if(!obj||v.path&&v.path.length>1)fail();const p=v.path?.[0]??(obj.kind==='sequence'?0:'value');return {value:recorded(typeof p==='number'?obj.items[p]:obj.fields[p]),key:memoryTarget(obj.id,[p]),resolved:node.text,indices:left.indices};}
   if(node.op==='!'||node.op==='not')return {...base,value:primitive(!boolean(left))};return {...base,value:primitive(node.op==='-'?-numeric(left):numeric(left),left.value.type),indices:left.indices};
  }
  const op=node.op!;
  if(op==='&&'||op==='and'||op==='||'||op==='or'){
   const b=boolean(left);if((op==='&&'||op==='and')?!b:b){skipped=true;return {...base,value:primitive(b)};}
   const count=items.length,result=boolean(resolve(node.right!));if(count&&items[count])items[count].join=op;
   return {...base,value:primitive(result)};
  }
  let l=left;
  if(python&&comparisons.has(op)&&!node.left!.grouped&&node.left!.kind==='binary'&&comparisons.has(node.left!.op!)){if(!boolean(left)){skipped=true;return {...base,value:primitive(false)};}l=resolve(node.left!.right!);}
  const right=resolve(node.right!);
  if(!comparisons.has(op)){
   const a=numeric(l),b=numeric(right);if((op==='/'||op==='//'||op==='%')&&b===0)fail();const integer=/^(?:(?:const|volatile|unsigned|signed)\s+)*(?:u?int|long|short|byte|char|bool|(?:std::)?size_t)/;
   const quotient=!python&&integer.test(l.value.type)&&integer.test(right.value.type)?Math.trunc(a/b):a/b;
   const n=op==='+'?a+b:op==='-'?a-b:op==='*'?a*b:op==='/'?quotient:op==='//'?Math.floor(a/b):python?((a%b)+b)%b:a%b;
   if(!Number.isFinite(n)||Number.isInteger(n)&&!Number.isSafeInteger(n))fail();
   if(!python&&(n>2147483647||n< -2147483648))fail();
   return {...base,value:primitive(n,python&&op==='/'?'double':integer.test(l.value.type)&&integer.test(right.value.type)?'int':'double'),indices:[...l.indices,...right.indices]};
  }
  let a=l.value,b=right.value;let result:boolean;
  if(!java&&a.kind==='primitive'&&b.kind==='primitive'&&['number','boolean'].includes(typeof a.value)&&['number','boolean'].includes(typeof b.value)){a={...a,value:Number(a.value)};b={...b,value:Number(b.value)};}
  if(op==='in'||op==='not in'){
   if(!python)fail();if(typeof b.value==='string'&&typeof a.value==='string')result=b.value.includes(a.value);
   else{const obj=b.kind==='reference'&&b.ref?step.objects[b.ref]:undefined;if(!obj||obj.truncated||!['sequence','set','mapping'].includes(obj.kind))fail();const members=obj.kind==='mapping'?obj.entries.map(e=>e[0]):obj.items;result=members.some(v=>{if(v.kind!=='primitive'||typeof v.value!==typeof a.value)fail();return v.value===a.value;});}if(op==='not in')result=!result;
  }else if(a.kind==='reference'||b.kind==='reference'||a.kind==='null'||b.kind==='null'){
   if(!['==','!=','is','is not'].includes(op))fail();
   if(cpp&&[a,b].some(v=>v.kind==='reference'&&!v.type.includes('*')))fail();
   if(python&&op!=='is'&&op!=='is not'&&[a,b].some(v=>v.kind==='reference'))fail();
   if(a.kind!==b.kind&&a.kind!=='null'&&b.kind!=='null')fail();
   result=a.kind==='null'&&b.kind==='null'||a.kind==='reference'&&b.kind==='reference'&&a.ref===b.ref&&JSON.stringify(a.path||[])===JSON.stringify(b.path||[]);if(op==='!='||op==='is not')result=!result;
  }else{
   if(java&&[a,b].some(v=>typeof v.value==='string'&&!char(v)))fail();
   if(!python&&!java&&[a,b].some(v=>typeof v.value==='string'&&!char(v))&&(!cpp||![a,b].some(v=>/string/.test(v.type))))fail();
   const charComparison=!python&&(char(a)||char(b));
   if(op==='is'||op==='is not'||!charComparison&&typeof a.value!==typeof b.value)fail();
   if(typeof a.value==='number'){if(typeof l.value.value!=='boolean')numeric(l);if(typeof right.value.value!=='boolean')numeric(right);if(!python&&!java&&(/unsigned|size_t/.test(a.type)!==/unsigned|size_t/.test(b.type))&&Math.min(a.value,Number(b.value))<0)fail();if(!python&&!java&&/float/.test(a.type+' '+b.type))fail();}
   else if(typeof a.value!=='string'&&typeof a.value!=='boolean')fail();
   const x=charComparison?numeric(l):a.value as string|number,y=charComparison?numeric(right):b.value as string|number;
   if(python&&typeof x==='string'&&typeof y==='string'&&!['==','!='].includes(op)){
    const xs=Array.from(x,c=>c.codePointAt(0)!),ys=Array.from(y,c=>c.codePointAt(0)!);let order=0;
    for(let i=0;i<Math.min(xs.length,ys.length);i++)if(xs[i]!==ys[i]){order=xs[i]-ys[i];break;}
    if(!order)order=xs.length-ys.length;result=op==='<'?order<0:op==='<='?order<=0:op==='>'?order>0:order>=0;
   }else result=op==='=='?x===y:op==='!='?x!==y:op==='<'?x<y:op==='<='?x<=y:op==='>'?x>y:x>=y;
  }
  if(items.length>=8)fail();items.push({left:{...l,label:python&&!node.left!.grouped&&node.left!.kind==='binary'&&comparisons.has(node.left!.op!)?node.left!.right!.text:node.left!.text},right:{...right,label:node.right!.text},operator:op,result});return {...base,value:primitive(result)};
 };
 try{const value=resolve(parse(text,python));if(items.length)return {items,skipped,result:boolean(value),line:step.location.line,expression:text};}catch(e){if(e instanceof Unsupported)return;throw e;}
}
export const operandText=(operand:Operand)=>operand.value.kind==='reference'?operand.resolved:display(operand.value);
