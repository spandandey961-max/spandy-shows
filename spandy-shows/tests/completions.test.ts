import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog,indexSource,inLiteral,suggestions} from '../src/completions.ts';
const get=(source:string,lang:'python'|'java'|'c'|'cpp')=>suggestions(indexSource(source,lang),lang,source.length).entries;
test('four catalogs have unique labels and exclude prose from file symbols',()=>{
 for(const lang of ['python','java','c','cpp'] as const){assert.equal(new Set(catalog[lang].map(x=>x.label)).size,catalog[lang].length);const s=lang==='python'?'value=1\n# prose\ntext="secret"\nvalue\nva':'int value=1; // prose\n/* hidden */ char *s="secret";\nvalue;\nva';const labels=get(s,lang).map(x=>x.label);assert.ok(labels.includes('value'));assert.ok(!labels.includes('va'));for(const x of ['prose','hidden','secret'])assert.ok(!labels.includes(x));assert.equal(new Set(labels).size,labels.length);}
});
test('lists maps strings arrays and STL members are selected by receiver',()=>{
 for(const [lang,source,yes,no] of [
 ['python','items = []\nitems.','append','keys'],['python','items = dict()\nitems.','keys','append'],['python','text="hello"\ntext.','split','append'],
 ['java','ArrayList<Integer> items = new ArrayList<>();\nitems.','add','put'],['java','HashMap<String,Integer> items = new HashMap<>();\nitems.','put','charAt'],['java','int[] values = {1,2};\nvalues.','length','size'],
 ['cpp','std::vector<int> items;\nitems.','push_back','substr'],['cpp','std::map<int,int> items;\nitems.','find','push_back'],['cpp','std::string text;\ntext.','substr','push_back']
 ] as const){const labels=get(source,lang).map(e=>e.label);assert.ok(labels.includes(yes),source+': missing '+yes);assert.ok(!labels.includes(no),source+': unexpected '+no);for(const w of ['if','while','return'])assert.ok(!labels.includes(w));}
});
test('user fields belong to their class and pointer access works',()=>{
 for(const lang of ['c','cpp'] as const){const labels=get('struct Node { int val; struct Node *next; }; struct Other { int unrelated; };\nstruct Node *p;\np->',lang).map(e=>e.label);assert.ok(labels.includes('val'));assert.ok(labels.includes('next'));assert.ok(!labels.includes('unrelated'));}
 const labels=get('class Node:\n    def __init__(self):\n        self.val = 1\nnode = Node()\nnode.','python').map(e=>e.label);assert.ok(labels.includes('val'));
});
test('qualified completions do not repeat namespaces or receivers',()=>{
 for(const [lang,source,label,insert] of [['cpp','std::','vector','std::'],['java','System.out.','println','System.out.'],['java','Arrays.','sort','Arrays.'],['python','import heapq\nheapq.','heappush','heapq.']] as const){const item=get(source,lang).find(e=>e.label===label);assert.ok(item);assert.ok(!item.insertText.startsWith(insert));}
});
test('lexing handles triple strings, raw strings, escaped quotes and hash in C',()=>{
 for(const [lang,source] of [['python','s="""hidden\nsecret"""\nx=1'],['cpp','auto s=R"tag(hidden " secret)tag"; int x=1;'],['java','String s="""\nhidden secret\n"""; int x=1;'],['c','char*s="hidden"; int x=1;']] as const){const index=indexSource(source,lang);assert.ok(!index.counts.has('hidden'));assert.ok(index.counts.has('x'));}
 assert.ok(indexSource('#include <stdio.h>','c').counts.has('include'));
 const index=indexSource('x="hello"','python');assert.ok(inLiteral(index,5));assert.ok(!inLiteral(index,9));
});
test('operators do not trigger a global member list and unfinished literals are recognized',()=>{
 assert.equal(get('int x=3; x >','c').length,0);assert.equal(get('double x=1.','cpp').length,0);
 for(const source of ['# prose','s="hello','s="""hello'])assert.ok(inLiteral(indexSource(source,'python'),source.length));
 assert.ok(indexSource("int n=1'000; int remaining=2;",'cpp').counts.has('remaining'));
});

test('Python set literals and local names shadowing built-ins are preserved',()=>{
 const entries=get('items={1,2}\nitems.','python');assert.ok(entries.some(e=>e.label==='add'));assert.ok(!entries.some(e=>e.label==='keys'));
 const locals=get('print = 3\npri','python').filter(e=>e.label==='print');assert.equal(locals.length,1);assert.equal(locals[0].kind,'Variable');
});
test('digit members and pointer declarations retain their context',()=>{
 const source='struct Node { int v2; }; struct Node *p; p->v2';const entries=get(source,'c');assert.ok(entries.some(e=>e.label==='v2'));assert.ok(!entries.some(e=>e.label==='return'));
 assert.equal(indexSource('int *p;','c').declared.get('p'),'Variable');
 const s='axb = []\na.b.';assert.ok(get(s,'python').some(e=>e.label==='keys'));
});
