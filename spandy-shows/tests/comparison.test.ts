import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveComparison,comparisonExpression} from '../src/comparison.ts';
import {memoryTarget} from '../src/memoryLayout.ts';
import {canvasLayout} from '../src/canvasLayout.ts';
import type {Step,Value,MemoryObject} from '../src/types.ts';
const p=(value:number|string|boolean,type='int'):Value=>({kind:'primitive',value,type});
const ref=(id:string,path?:number[],type='int *'):Value=>({kind:'reference',type,ref:id,path});
const arr=(id:string,items:Value[]):MemoryObject=>({id,type:'int[]',kind:'sequence',items,entries:[],fields:{},length:items.length,truncated:false});
function fixture(file:string,locals:Record<string,Value>={}):Step{return {index:4,event:'line',location:{file,line:1,phase:'before'},frames:[{id:'f2',name:'search',line:1,locals:{a:p(12),b:p(38),i:p(0),j:p(1),n:p(2),arr:ref('arr'),...locals}}],globals:{},objects:{arr:arr('arr',[p(12),p(38)])},stdout:'',stderr:'',exception:null,returnValue:null,note:null};}
for(const file of ['main.py','Main.java','main.c','main.cpp']){
 const python=file.endsWith('.py'),condition=(s:string)=>python?'if '+s+':':'if ('+s+') {';
 for(const [op,result] of [['==',false],['!=',true],['<',true],['<=',true],['>',false],['>=',false]] as const){
  test(file+' values '+op,()=>{const c=liveComparison(fixture(file),condition('a '+op+' b'));assert.equal(c?.result,result);assert.equal(c.items[0].left.value.value,12);});
 }
 test(file+' binary search and source anchors',()=>{const c=liveComparison(fixture(file),condition('arr[j] == b'))!;assert.equal(c.result,true);assert.equal(c.items[0].left.key,memoryTarget('arr',[1]));assert.deepEqual(c.items[0].left.indices,[memoryTarget('f2',['j'])]);assert.equal(c.items[0].left.resolved,'arr[1]');});
 test(file+' adjacent sorting cells',()=>{const c=liveComparison(fixture(file),condition('arr[i] > arr[i + 1]'))!;assert.equal(c.result,false);assert.equal(c.items[0].right.value.value,38);});
 test(file+' arithmetic and scope',()=>{const s=fixture(file);s.globals.a=p(100);assert.equal(liveComparison(s,condition('a + 2 < b'))?.result,true);});
 test(file+' short circuit skips invalid cell',()=>{const s=fixture(file,{i:p(2)});const and=python?'and':'&&';const c=liveComparison(s,condition('i < n '+and+' arr[i] == b'))!;assert.equal(c.result,false);assert.equal(c.items.length,1);assert.equal(c.skipped,true);});
 test(file+' OR skips invalid cell',()=>{const s=fixture(file,{i:p(2)});const c=liveComparison(s,condition('i == n '+(python?'or':'||')+' arr[i] == b'))!;assert.equal(c.result,true);assert.equal(c.items.length,1);});
 test(file+' both compound operands',()=>{const c=liveComparison(fixture(file),condition('i < n '+(python?'and':'&&')+' arr[i] < b'))!;assert.equal(c.result,true);assert.equal(c.items.length,2);});
 test(file+' no unavailable or side effects',()=>{for(const exp of ['foo(a) < b','arr[i++] < b','a << b','a >> b','missing == b','arr[10] < b'])assert.equal(liveComparison(fixture(file),condition(exp)),undefined,exp);});
 test(file+' no card on ordinary/completed steps',()=>{const s=fixture(file);assert.equal(liveComparison(s,python?'a = 5':'a = 5;'),undefined);s.event='completed';assert.equal(liveComparison(s,condition('a < b')),undefined);});
 test(file+' nested matrix element',()=>{const s=fixture(file,{grid:ref('g')});s.objects.g=arr('g',[ref('row')]);s.objects.row=arr('row',[p(7),p(40)]);assert.equal(liveComparison(s,condition('grid[i][j] > b'))?.result,true);});
 test(file+' unknown snapshots never changed',()=>{const s=fixture(file);const before=JSON.stringify(s);liveComparison(s,condition('a < b'));assert.equal(JSON.stringify(s),before);});
}
test('else-if with closing brace and Python elif',()=>{assert.equal(liveComparison(fixture('main.c'),'} else if (a < b) {')?.result,true);assert.equal(liveComparison(fixture('main.py'),'elif a < b:')?.result,true);});
test('Python membership and chains',()=>{const s=fixture('main.py');assert.equal(liveComparison(s,'if a in arr:')?.result,true);assert.equal(liveComparison(s,'if b not in arr:')?.result,false);assert.equal(liveComparison(s,'if 0 <= i < n:')?.items.length,2);assert.equal(liveComparison(s,'if 9 < i < arr[999]:')?.skipped,true);});
test('Python string membership and length',()=>{const s=fixture('main.py',{text:p('hello','str')});assert.equal(liveComparison(s,"if 'ell' in text:")?.result,true);assert.equal(liveComparison(s,'if len(arr) == n:')?.result,true);});
test('C and C++ pointers resolve to captured storage',()=>{for(const file of ['main.c','main.cpp']){const s=fixture(file,{p:ref('arr',[0]),q:ref('arr',[1])});const c=liveComparison(s,'if (*p < *q) {')!;assert.equal(c.result,true);assert.equal(c.items[0].right.key,memoryTarget('arr',[1]));}});
test('Java reference identity and Strings',()=>{const s=fixture('Main.java',{alias:ref('arr',undefined,'int[]'),text:p('same','String'),other:p('same','String')});assert.equal(liveComparison(s,'if (alias == arr) {')?.result,true);assert.equal(liveComparison(s,'if (text == other) {'),undefined);});
test('objects and pointer null checks',()=>{const s=fixture('main.cpp',{node:ref('node',undefined,'Node *')});s.objects.node={...arr('node',[]),kind:'object',fields:{val:p(40)}};assert.equal(liveComparison(s,'if (node->val > b) {')?.result,true);assert.equal(liveComparison(s,'if (node != nullptr) {')?.result,true);});
test('C++ templates and streams are ignored',()=>{for(const code of ['#include <stdio.h>','std::vector<int> a;','cout << a;','Map<String, Integer> m;','auto x = a >> 1;'])assert.equal(liveComparison(fixture('main.cpp'),code),undefined);});
test('boolean assignment, return, multiline conditions',()=>{assert.equal(liveComparison(fixture('main.c'),'bool ok = a < b;')?.result,true);assert.equal(liveComparison(fixture('main.c'),'return a < b;')?.result,true);assert.equal(liveComparison(fixture('main.c'),'if (a <\n b) {')?.result,true);});
test('overflow, unavailable and truncated data are omitted',()=>{const s=fixture('main.c',{a:p(Number.MAX_SAFE_INTEGER+1)});assert.equal(liveComparison(s,'if (a < b) {'),undefined);s.frames[0].locals.a={kind:'uninitialized',type:'int'};assert.equal(liveComparison(s,'if (a < b) {'),undefined);s.objects.arr.truncated=true;s.location!.file='main.py';assert.equal(liveComparison(s,'if a in arr:'),undefined);});
test('native division, Python floor division and negation preserve meaning',()=>{
 assert.equal(liveComparison(fixture('main.c'),'if (a / 5 == 2) {')?.result,true);
 assert.equal(liveComparison(fixture('main.py'),'if a // 5 == 2:')?.result,true);
 const c=liveComparison(fixture('main.c'),'if (!(a < b)) {')!;assert.equal(c.result,false);assert.equal(c.items[0].result,true);
});
test('native characters compare by character value, boxed Java identity is omitted',()=>{
 for(const file of ['main.c','main.cpp','Main.java'])assert.equal(liveComparison(fixture(file,{ch:p('a','char')}),"if (ch < 'z') {")?.result,true);
 assert.equal(liveComparison(fixture('Main.java',{a:p(10,'java.lang.Integer'),b:p(10,'java.lang.Integer')}),'if (a == b) {'),undefined);
 assert.equal(liveComparison(fixture('main.cpp',{a:p('999999999999999999','long long')}),'if (a < b) {'),undefined);
});
test('Python Unicode order and native string literal pointer semantics',()=>{
 assert.equal(liveComparison(fixture('main.py',{a:p('😀','str'),b:p('\uE000','str')}),'if a < b:')?.result,false);
 for(const file of ['main.c','main.cpp'])assert.equal(liveComparison(fixture(file),'if ("a" == "a") {'),undefined);
});
test('ambiguous for header phases are omitted while pure condition headers work',()=>{
 for(const file of ['main.c','main.cpp','Main.java']){
  assert.equal(liveComparison(fixture(file),'for (int i=0;i<n;i++) {'),undefined);
  assert.equal(liveComparison(fixture(file),'for (;i<n;) {')?.result,true);
 }
});
test('parenthesized operands keep their identity in all four languages',()=>{
 for(const file of ['main.py','Main.java','main.c','main.cpp']){
  assert.equal(liveComparison(fixture(file),file.endsWith('.py')?'if ((a)) < (b):':'if (((a)) < (b)) {')?.result,true);
 }
});
test('comparison position cannot push a newly allocated memory card',()=>{
 const f={id:'frame',width:300,height:400,frame:true},a={id:'a',width:600,height:100,frame:false},c={id:'compare',width:260,height:160,frame:false};
 const first=canvasLayout([f,a,c],1000,300,new Map(),new Map());
 const b={id:'b',width:600,height:120,frame:false};
 const next=canvasLayout([f,a,b,c],1000,300,first,new Map());
 const ordinary=canvasLayout([f,a,b],1000,300,first,new Map());
 assert.deepEqual(next.get('b'),ordinary.get('b'));
});

for(const file of ['main.c','main.cpp','Main.java','main.py']){
 test(file+' independent arithmetic regression cases',()=>{
  const cases=file.endsWith('.py')?[['(3 < 2) == False',true],['5 / 2.0 == 2',false],['-3 // 2 == -2',true]]:[['-3 / 2 == -1',true],['5 / 2.0 == 2',false],['010 == 8',true]];
  for(const [expression,expected] of cases)assert.equal(liveComparison(fixture(file),file.endsWith('.py')?'if '+expression+':':'if ('+expression+') {')?.result,expected,String(expression));
 });
}
test('question marks in literals and namespace-qualified integer division',()=>{
 assert.equal(comparisonExpression('bool ok = s == "what?";',1,false),'s == "what?"');
 assert.equal(comparisonExpression("bool ok = ch == '?';",1,false),"ch == '?'");
 assert.equal(comparisonExpression('bool ok = (a < b ? true : false);',1,false),undefined);
 assert.equal(liveComparison(fixture('main.cpp',{a:p(5,'std::size_t')}),'if (a / 2 == 2) {')?.result,true);
});
