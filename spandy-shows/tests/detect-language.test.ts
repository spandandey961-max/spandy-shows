import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {detectLanguage,executionLanguage} from '../src/detectLanguage.ts';

test('C++ headers and qualified names select C++, while C-compatible code respects the C++ tab',()=>{
 assert.equal(detectLanguage('#include <vector>\nint main(){}'),'cpp');
 assert.equal(detectLanguage('int main(){std::cout<<1;}'),'cpp');
 assert.equal(executionLanguage('int main(){return 0;}','cpp'),'cpp');
 assert.equal(detectLanguage('const char* s="std::vector<int>";'),null);
 assert.equal(detectLanguage('class Node { public: int value; }; int main() {}'),'cpp');
 assert.equal(executionLanguage('class Node {};','cpp'),'cpp');
 assert.equal(executionLanguage('class Main { public static void main(String[] args) {} }','cpp'),'java');
});

test('DSA headers and using namespace std select C++ from another tab',()=>{
 for(const header of ['queue','stack','deque','list','unordered_map','unordered_set','numeric','bitset','memory','tuple','utility','cmath','cstdio','cstring','functional','iomanip','sstream']) {
  assert.equal(executionLanguage(`#include <${header}>\nusing namespace std;\nint main(){}`, 'python'),'cpp',header);
  assert.equal(detectLanguage(`#include <${header}>\nint main(){}`),'cpp',header);
 }
 assert.equal(detectLanguage('using namespace std;\nint main(){}'),'cpp');
 assert.equal(detectLanguage('// using namespace std;\nint main(){}'),'c');
});

test('pasted Java utility uses Java even when Python or C is selected',()=>{
 const source=readFileSync(new URL('./fixtures/utility-menu.java',import.meta.url),'utf8');
 assert.equal(executionLanguage(source,'python'),'java');
 assert.equal(executionLanguage(source,'c'),'java');
 assert.equal(source.includes('public class Main'),true);
});
test('Java declarations allow the opening brace on another line',()=>{
 assert.equal(detectLanguage('public final class UtilityProgram\n{\n public static void main(String[] args) {}\n}'),'java');
 assert.equal(detectLanguage('package example;\nimport java.util.Scanner;'),'java');
 assert.equal(detectLanguage('public enum App { READY; public static void main(String[] args) {} }'),'java');
 assert.equal(detectLanguage('enum App { READY; public static void main(String[] args) {} }'),'java');
});
test('C main and C enums stay with the C compiler',()=>{
 assert.equal(executionLanguage('#include <stdio.h>\nenum Choice { YES, NO };\nint main(void) { return 0; }','java'),'c');
 assert.equal(detectLanguage('#include "local.h"\nint main() { return 0; }'),'c');
});
test('Python declarations and imports use Python',()=>{
 assert.equal(executionLanguage('class Counter:\n    def increment(self):\n        pass','java'),'python');
 assert.equal(detectLanguage('from math import sqrt\nprint(sqrt(9))'),'python');
 assert.equal(detectLanguage('async def calculate(n) -> int:\n    return n'),'python');
 assert.equal(executionLanguage('import math\nprint(math.sqrt(9))','java'),'python');
});
test('comments and literals do not trigger language switches',()=>{
 for(const source of [
  '# public class Fake {}\nvalue = 1',
  '// public class Fake {}\nvalue = 1;',
  '/* int main() {} */\nvalue = 1;',
  'message = "public class Fake {}"',
  "message = '''\npublic class Fake {}\ndef fake():\n'''",
 ])assert.equal(detectLanguage(source),null,source);
});
test('ambiguous code retains the language selected by the user',()=>{
 for(const language of ['python','java','c'] as const)assert.equal(executionLanguage('value = 1',language),language);
 for(const language of ['java','c'] as const)assert.equal(executionLanguage('void main() {}',language),language);
 assert.equal(executionLanguage('static public void main(String[] args) {}','c'),'java');
 assert.equal(executionLanguage('public record App() { void main() {} }','c'),'java');
});
