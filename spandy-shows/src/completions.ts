import type {Language} from './types';
export type Entry={label:string;insertText:string;detail:string;kind:'Keyword'|'Function'|'Method'|'Class'|'Field'|'Variable'|'Snippet';snippet?:boolean;sortText?:string};
const words:Record<Language,string>={
 python:'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield',
 java:'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while record sealed permits var',
 c:'auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while _Bool _Atomic _Static_assert NULL',
 cpp:'alignas alignof and asm auto bool break case catch char class concept const constexpr consteval constinit continue co_await co_return co_yield decltype default delete do double else enum explicit export extern false float for friend if inline int long mutable namespace new noexcept nullptr operator private protected public register requires return short signed sizeof static static_assert struct switch template this thread_local throw true try typedef typeid typename union unsigned using virtual void volatile wchar_t while'};
function entry(label:string,insertText=label,detail='',kind:Entry['kind']='Function'):Entry{return {label,insertText,detail,kind,snippet:insertText.includes('$')}}
function functions(spec:string,detail:string,kind:Entry['kind']='Function'){return spec.split('|').map(s=>{const [label,body]=s.split('~');return entry(label,body||label,detail,kind)})}
export const catalog:Record<Language,Entry[]>={
 python:[...functions('print~print(${1:value})|range~range(${1:stop})|len~len(${1:object})|enumerate~enumerate(${1:iterable})|zip~zip(${1:first}, ${2:second})|sorted~sorted(${1:iterable})|input~input(${1:prompt})|dict|set|list|tuple|int|str|float|bool|sum~sum(${1:iterable})|min~min(${1:iterable})|max~max(${1:iterable})|abs~abs(${1:number})|reversed~reversed(${1:sequence})','Python built-in'),...functions('deque~deque(${1:iterable})','from collections import deque','Class'),...functions('heappush~heapq.heappush(${1:heap}, ${2:item})|heappop~heapq.heappop(${1:heap})|heapify~heapq.heapify(${1:items})','import heapq')],
 java:[...functions('System.out.println~System.out.println(${1:value});|System.out.print~System.out.print(${1:value});','Standard output'),...functions('Arrays.sort~Arrays.sort(${1:array});|Arrays.toString~Arrays.toString(${1:array})|Arrays.binarySearch~Arrays.binarySearch(${1:array}, ${2:key})','import java.util.Arrays'),...functions('Math.max~Math.max(${1:a}, ${2:b})|Math.min~Math.min(${1:a}, ${2:b})|Math.abs~Math.abs(${1:value})','java.lang.Math'),...functions('Scanner|ArrayList|HashMap|HashSet|ArrayDeque|PriorityQueue|TreeMap|TreeSet','Import from java.util','Class'),entry('StringBuilder','StringBuilder','java.lang.StringBuilder','Class')],
 c:[...functions('printf~printf("${1:%d}\\n", ${2:value});|scanf~scanf("${1:%d}", &${2:value});','Requires <stdio.h>'),...functions('malloc~malloc(sizeof(${1:type}) * ${2:count})|calloc~calloc(${1:count}, sizeof(${2:type}))|free~free(${1:pointer});|qsort~qsort(${1:array}, ${2:count}, sizeof(${3:type}), ${4:compare});','Requires <stdlib.h>'),...functions('strlen~strlen(${1:string})|strcmp~strcmp(${1:first}, ${2:second})|strcpy~strcpy(${1:destination}, ${2:source})','Requires <string.h>'),...['stdio.h','stdlib.h','string.h','math.h','stdbool.h'].map(h=>entry('#include <'+h+'>','#include <'+h+'>','Header directive','Snippet'))],
 cpp:[...functions('std::cout~std::cout << ${1:value} << "\\n";|std::cin~std::cin >> ${1:value};','Requires <iostream>'),...['vector','queue','stack','priority_queue','set','unordered_set'].map(t=>entry('std::'+t,'std::'+t+'<${1:T}>','Requires <'+(/priority_queue/.test(t)?'queue':t)+'>','Class')),...['map','unordered_map','pair'].map(t=>entry('std::'+t,'std::'+t+'<${1:Key}, ${2:Value}>','Requires <'+(t==='pair'?'utility':t)+'>','Class')),entry('std::string','std::string','Requires <string>','Class'),...functions('std::sort~std::sort(${1:items}.begin(), ${1:items}.end());|std::lower_bound~std::lower_bound(${1:items}.begin(), ${1:items}.end(), ${2:value})|std::max~std::max(${1:a}, ${2:b})|std::min~std::min(${1:a}, ${2:b})','Requires <algorithm>'),...['iostream','vector','algorithm','string','queue','stack','map','set','unordered_map','utility'].map(h=>entry('#include <'+h+'>','#include <'+h+'>','Header directive','Snippet'))]
};
for(const lang of Object.keys(words) as Language[])catalog[lang].push(...words[lang].split(' ').map(w=>entry(w,w,'Language keyword','Keyword')));
const methods:Record<string,Entry[]>={};
function group(key:string,spec:string){methods[key]=functions(spec,'Common '+key+' member; check receiver type','Method')}
group('list','append~append(${1:value})|pop~pop(${1:index})|extend~extend(${1:iterable})|insert~insert(${1:index}, ${2:value})|remove~remove(${1:value})|sort~sort()|reverse~reverse()');
group('dict','get~get(${1:key}, ${2:default})|keys~keys()|values~values()|items~items()|pop~pop(${1:key})');
group('pystring','split~split(${1:separator})|join~join(${1:iterable})|strip~strip()|find~find(${1:text})');
group('pyset','add~add(${1:value})|remove~remove(${1:value})|discard~discard(${1:value})|pop~pop()');
group('jlist','size~size()|add~add(${1:value})|get~get(${1:index})|set~set(${1:index}, ${2:value})|remove~remove(${1:index})|contains~contains(${1:value})|isEmpty~isEmpty()');
group('jmap','size~size()|put~put(${1:key}, ${2:value})|get~get(${1:key})|getOrDefault~getOrDefault(${1:key}, ${2:default})|containsKey~containsKey(${1:key})|remove~remove(${1:key})|isEmpty~isEmpty()');
group('jstring','length~length()|charAt~charAt(${1:index})|substring~substring(${1:start}, ${2:end})|equals~equals(${1:other})|compareTo~compareTo(${1:other})');
group('jset','size~size()|add~add(${1:value})|remove~remove(${1:value})|contains~contains(${1:value})|isEmpty~isEmpty()');
group('jqueue','size~size()|offer~offer(${1:value})|poll~poll()|peek~peek()|isEmpty~isEmpty()');
group('vector','size~size()|empty~empty()|push_back~push_back(${1:value})|pop_back~pop_back()|front~front()|back~back()|begin~begin()|end~end()|clear~clear()|insert~insert(${1:position}, ${2:value})|erase~erase(${1:position})');
group('string','size~size()|empty~empty()|substr~substr(${1:position}, ${2:count})|find~find(${1:text})|clear~clear()|begin~begin()|end~end()');
group('map','size~size()|empty~empty()|insert~insert(${1:pair})|erase~erase(${1:key})|find~find(${1:key})|count~count(${1:key})|begin~begin()|end~end()|clear~clear()');
group('set','size~size()|empty~empty()|insert~insert(${1:value})|erase~erase(${1:value})|find~find(${1:value})|count~count(${1:value})|begin~begin()|end~end()|clear~clear()');
group('queue','size~size()|empty~empty()|push~push(${1:value})|pop~pop()|front~front()|back~back()');
group('stack','size~size()|empty~empty()|push~push(${1:value})|pop~pop()|top~top()');
methods.priority_queue=methods.stack;methods.pair=['first','second'].map(x=>entry(x,x,'Pair field','Field'));methods.jarray=[entry('length','length','Array length','Field')];
export type Index={text:string;code:string;counts:Map<string,number>;symbols:string[];declared:Map<string,Entry['kind']>;excluded:{start:number;end:number;kind:'comment'|'string';open:boolean}[]};
/** Mask literals and comments while preserving source offsets and line breaks. */
export function indexSource(text:string,language:Language):Index{
 const excluded:Index['excluded']=[];let i=0;const chars=text.split('');
 while(i<text.length){const start=i;let end=i,open=false,kind:'comment'|'string'='string';
  if(language==='python'&&text[i]==='#'||language!=='python'&&text.startsWith('//',i)){kind='comment';end=text.indexOf('\n',i);if(end<0)end=text.length;open=true;}
  else if(language!=='python'&&text.startsWith('/*',i)){kind='comment';const close=text.indexOf('*/',i+2);end=close<0?text.length:close+2;open=close<0;}
  else if(language==='cpp'&&text.startsWith('R"',i)){const match=/^R"([^\s()\\]{0,16})\(/.exec(text.slice(i));if(match){const close=text.indexOf(')'+match[1]+'"',i+match[0].length);end=close<0?text.length:close+match[1].length+2;open=close<0;}}
  else if(language==='cpp'&&text[i]==="'"&&/[0-9a-fA-F]/.test(text[i-1]||'')&&/[0-9a-fA-F]/.test(text[i+1]||'')){i++;continue;}
  else if(text[i]==='"'||text[i]==="'"){const q=text[i],triple=(language==='python'||language==='java')&&text.startsWith(q.repeat(3),i),delimiter=triple?q.repeat(3):q;end=i+delimiter.length;open=true;while(end<text.length){if(text[end]==='\\'){end+=2;continue;}if(text.startsWith(delimiter,end)){end+=delimiter.length;open=false;break;}end++;}end=Math.min(end,text.length);}
  if(end>start){excluded.push({start,end,kind,open});for(let p=start;p<end;p++)if(chars[p]!=='\n'&&chars[p]!=='\r')chars[p]=' ';i=end;}else i++;
 }
 const code=chars.join(''),counts=new Map<string,number>();for(const m of code.matchAll(/\b[A-Za-z_]\w*\b/g))counts.set(m[0],(counts.get(m[0])||0)+1);
 const declared=new Map<string,Entry['kind']>();
 for(const m of code.matchAll(/\b(def|class|struct|enum)\s+(\w+)/g))declared.set(m[2],m[1]==='def'?'Function':'Class');
 if(language==='python'){for(const m of code.matchAll(/(?:^|\n)\s*([A-Za-z_]\w*)\s*=(?!=)/g))declared.set(m[1],'Variable');}
 else {for(const m of code.matchAll(/\b(?:int|double|float|char|bool|boolean|String|auto|long|short|size_t)\s+(?:[*&]\s*)*(\w+)\s*(?=[=;,(\[])/g))declared.set(m[1],code.slice(m.index!+m[0].length).trimStart().startsWith('(')?'Function':'Variable');}
 return {text,code,counts,declared,symbols:[...counts.keys()].slice(-500),excluded};
}
export function inLiteral(index:Index,offset:number){return index.excluded.some(r=>offset>r.start&&(offset<r.end||offset===r.end&&r.open))}
function receiverType(index:Index,name:string,language:Language,offset:number){
 const code=index.code.slice(0,offset),escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');let result='';
 if(language==='python'){
  for(const m of code.matchAll(new RegExp('\\b'+escaped+'\\s*(?::\\s*([\\w.]+)(?:\\[[^\\n]*?\\])?)?\\s*=\\s*([^\\n]*)','g'))){const value=m[2].trim();result=m[1]||(/^\[/.test(value)?'list':/^\{/.test(value)?(/^\{\s*\}/.test(value)||value.includes(':')?'dict':'set'):/^(list|dict|set|str)\s*\(/.exec(value)?.[1]||/^(\w+)\s*\(/.exec(value)?.[1]||'');const raw=index.text.slice(m.index!+m[0].indexOf('=')+1).trimStart();if(/^['"]/.test(raw))result='str';}
  return ({str:'pystring',set:'pyset'} as Record<string,string>)[result]||result;
 }
 for(const m of code.matchAll(new RegExp('\\b((?:std::)?[A-Za-z_]\\w*(?:\\s*<[^;=\\n]+?>)?(?:\\s*\\[\\])?)\\s*[*&]?\\s*\\b'+escaped+'\\b\\s*(?=[=;,{)\\[])','g')))result=m[1].replace(/^std::/,'').replace(/\s+/g,'');
 if(language==='java'){if(result.includes('[]'))return 'jarray';if(/(?:List|ArrayList|LinkedList)</.test(result))return 'jlist';if(/(?:Map|HashMap|TreeMap)</.test(result))return 'jmap';if(/(?:Set|HashSet|TreeSet)</.test(result))return 'jset';if(/(?:Queue|Deque|ArrayDeque|PriorityQueue)</.test(result))return 'jqueue';if(result==='String')return 'jstring';}
 return result.split('<')[0].replace(/^(unordered_)/,'');
}
function fields(index:Index,type:string,language:Language):Entry[]{
 if(!type||!/^[A-Za-z_]\w*$/.test(type))return [];
 const start=new RegExp('\\b(?:struct|class)\\s+'+type+'\\b[^\\n{]*[{:]').exec(index.code);if(!start)return [];
 let body='';if(language==='python'){const rest=index.code.slice(start.index+start[0].length);body=rest.split(/\n(?=\S)/)[0];return [...body.matchAll(/\bself\.(\w+)\s*(?:=|:)/g)].map(m=>entry(m[1],m[1],type+' field','Field'));}
 let depth=1,end=start.index+start[0].length;const begin=end;while(end<index.code.length&&depth){if(index.code[end]==='{')depth++;if(index.code[end]==='}')depth--;end++;}body=index.code.slice(begin,end-1).replace(/\{[^{}]*\}/g,' ').replace(/\b(?:public|private|protected)\s*:/g,' ');
 return [...body.matchAll(/(?:^|(?<=[;{}\n]))\s*(?:(?:public|private|protected|static|final|const|unsigned|signed|long)\s+)*(?:struct\s+)?[\w:]+(?:\s*<[^;{}]+>)?\s+[*&]*\s*(\w+)\s*(?=[;=\[])/g)].map(m=>entry(m[1],m[1],type+' field','Field'));
}
export function suggestions(index:Index,language:Language,offset:number,snippets:Entry[]=[]):{entries:Entry[];start:number}{
 const before=index.code.slice(Math.max(0,offset-512),offset),partial=/[A-Za-z_]\w*$/.exec(before)?.[0]||'',start=offset-partial.length;
 const member=/([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\s*(\.|->)\s*\w*$/.exec(before);
 let entries:Entry[]=[];
 if((language==='c'||language==='cpp')&&/>\s*$/.test(before)&&!member)return {entries,start};
 if(/\.\s*$/.test(before)&&!member)return {entries,start};
 if(member){
  const name=member[1],type=receiverType(index,name,language,offset);
  if(language==='java'&&['System.out','Arrays','Math'].includes(name))entries=catalog.java.filter(e=>e.label.startsWith(name+'.')).map(e=>({...e,label:e.label.slice(name.length+1),insertText:e.insertText.slice(name.length+1)}));
  else if(language==='python'&&name==='heapq')entries=catalog.python.filter(e=>e.insertText.startsWith('heapq.')).map(e=>({...e,insertText:e.insertText.slice(6)}));
  else {const own=fields(index,type,language);entries=own.length?own:methods[type]|| (language==='python'?[...methods.list,...methods.dict,...methods.pystring,...methods.pyset]:language==='java'?[...methods.jlist,...methods.jmap,...methods.jstring,...methods.jarray]:language==='cpp'?[...methods.vector,...methods.map,...methods.string,...methods.pair]:[]);}
 }else if(language==='cpp'&&/std::\w*$/.test(before)){entries=catalog.cpp.filter(e=>e.label.startsWith('std::')).map(e=>({...e,label:e.label.slice(5),insertText:e.insertText.slice(5)}));}
 else {
  const labels=new Set(catalog[language].map(e=>e.label));
  entries=[...index.symbols.filter(word=>!(index.counts.get(word)===1&&word===partial&&!index.declared.has(word))&&(!labels.has(word)||index.declared.has(word))).map(label=>({...entry(label,label,'Identifier in this file',index.declared.get(label)||'Variable'),sortText:'0_'+label})),...snippets,...catalog[language]];
 }
 const unique=new Map<string,Entry>();for(const e of entries){if(!unique.has(e.label))unique.set(e.label,{...e,sortText:e.sortText||(e.kind==='Variable'||e.kind==='Field'?'0_':e.kind==='Snippet'?'1_':e.kind==='Keyword'?'3_':'2_')+e.label});}
 return {entries:[...unique.values()],start};
}
