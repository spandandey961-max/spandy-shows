import {dsaExamples} from './dsaExamples';
import cppDsa0 from './exampleSources/cpp-linked-list.cpp?raw';
import cppDsa1 from './exampleSources/cpp-frequency.cpp?raw';
import cppDsa2 from './exampleSources/cpp-adapters.cpp?raw';
import cppDsa3 from './exampleSources/cpp-graph-bfs.cpp?raw';
import cppDsa4 from './exampleSources/cpp-dijkstra.cpp?raw';
import cppDsa5 from './exampleSources/cpp-tree.cpp?raw';
import cppDsa6 from './exampleSources/cpp-knapsack.cpp?raw';
import cppDsa7 from './exampleSources/cpp-window.cpp?raw';
import cppDsa8 from './exampleSources/cpp-bits.cpp?raw';
import type { Example,Language } from './types';
import utilityOnce from './exampleSources/java-utility-once.java?raw';
import pointerAlias from './exampleSources/c-pointer-alias.c?raw';
import pointerOffset from './exampleSources/c-pointer-offset.c?raw';
import matrix from './exampleSources/c-matrix.c?raw';
import cube from './exampleSources/c-cube.c?raw';
import inputMatrix from './exampleSources/c-input-matrix.c?raw';
import cppMatrix from './exampleSources/cpp-matrix.cpp?raw';
export const examples:Record<Language,Example[]>={
cpp:[
{id:'matrix',title:'Matrix multiplication',category:'Matrices',description:'Follow two source cells into each accumulated result cell.',source:cppMatrix},
{id:'sum',title:'A vector and a running total',category:'Arrays',description:'Follow indexed vector elements into a running total.',source:'#include <iostream>\n#include <vector>\nint main() {\n    std::vector<int> numbers = {2, 4, 6};\n    int total = 0;\n    for (int i = 0; i < (int)numbers.size(); ++i) {\n        total += numbers[i];\n    }\n    std::cout << total << "\\n";\n}\n'},
{id:'input',title:'Read until EOF',category:'Input',description:'Enter numbers and use Send EOF to finish.',source:'#include <iostream>\nint main() {\n    int value, total = 0;\n    while (std::cin >> value) {\n        total += value;\n    }\n    std::cout << total << "\\n";\n}\n'},
{id:'pointer',title:'Pointers to array cells',category:'Pointers',description:'Change an array element through a pointer.',source:'#include <iostream>\nint main() {\n    int values[] = {5, 10, 15, 15};\n    int *p = &values[3];\n    *p = 40;\n    int sum = 0;\n    for (int i = 0; i < 4; ++i) {\n        sum += values[i];\n    }\n    std::cout << sum << "\\n";\n}\n'},
{id:'linked-list',title:'Linked list with new and delete',category:'Pointers',description:'Follow allocated nodes and traverse their links.',source:cppDsa0},
{id:'frequency',title:'Character frequencies',category:'Hash maps',description:'Count characters with unordered_map.',source:cppDsa1},
{id:'adapters',title:'Priority queue and stack',category:'Heaps',description:'Inspect the maximum heap element and stack top.',source:cppDsa2},
{id:'graph-bfs',title:'Breadth-first search',category:'Graphs',description:'Follow a queue and visited array through a graph.',source:cppDsa3},
{id:'dijkstra',title:'Shortest paths with Dijkstra',category:'Graphs',description:'Inspect distances and the minimum priority queue.',source:cppDsa4},
{id:'tree',title:'Recursive binary tree',category:'Trees',description:'Follow recursive calls through three tree nodes.',source:cppDsa5},
{id:'knapsack',title:'0/1 knapsack table',category:'Dynamic programming',description:'Build a two-dimensional table of best values.',source:cppDsa6},
{id:'window',title:'Sliding window',category:'Two pointers',description:'Move the left and right boundaries of a fixed-size window.',source:cppDsa7},
{id:'bits',title:'Bit flags',category:'Bitsets',description:'Set, flip and count individual bits.',source:cppDsa8},
],
python:[
{id:'sum',title:'A sum, one step at a time',category:'Functions',description:'Follow a list into a function and watch the running total grow.',source:'def sum_numbers(numbers):\n    total = 0\n    for number in numbers:\n        total = total + number\n    return total\n\nvalues = [2, 4, 6]\nanswer = sum_numbers(values)\nprint("The total is", answer)\n'},
{id:'variables',title:'Changing values',category:'Variables',description:'Watch assignment create a variable and reassignment change it.',source:'score = 10\nbonus = 5\nscore = score + bonus\nprint(score)\n'},
{id:'loop',title:'Building a running total',category:'Loops',description:'See how a loop changes the same variable over time.',source:'total = 0\nfor number in range(1, 5):\n    total += number\nprint(total)\n'},
{id:'recursion',title:'Inside factorial',category:'Recursion',description:'Each recursive call adds its own frame to the stack.',source:'def factorial(n):\n    if n <= 1:\n        return 1\n    return n * factorial(n - 1)\n\nanswer = factorial(4)\nprint(answer)\n'},
{id:'lists',title:'A list that grows',category:'Lists',description:'Mutate a list without changing its object identity.',source:'colors = ["red", "blue"]\ncolors.append("green")\ncolors[0] = "orange"\nprint(colors)\n'},
{id:'alias',title:'Two names, one list',category:'References',description:'Two arrows point to one shared object.',source:'original = [1, 2]\nalias = original\nalias.append(3)\nprint(original)\n'},
{id:'cycle',title:'A list that points to itself',category:'References',description:'A circular reference is a real relationship, not an infinite diagram.',source:'items = []\nitems.append(items)\nalias = items\nprint(len(items))\n'},
{id:'objects',title:'A small object',category:'Objects',description:'Inspect instance fields without calling user-defined representations.',source:'class Counter:\n    def __init__(self, value):\n        self.value = value\n    def increment(self):\n        self.value += 1\n\ncounter = Counter(2)\ncounter.increment()\nprint(counter.value)\n'},
{id:'input',title:'Say hello',category:'Input',description:'Read the standard input you provide below the editor.',source:'name = input("Your name: ")\nmessage = "Hello, " + name\nprint(message)\n',stdin:'Spandy\n'},
{id:'error',title:'When things go wrong',category:'Errors',description:'See the exact state when division by zero raises an exception.',source:'numerator = 10\ndenominator = 0\nresult = numerator / denominator\nprint(result)\n'}],
java:[
{id:'sum',title:'A sum, one step at a time',category:'Functions',description:'Step into a method and follow array references.',source:'public class Main {\n    static int sum(int[] numbers) {\n        int total = 0;\n        for (int number : numbers) {\n            total += number;\n        }\n        return total;\n    }\n    public static void main(String[] args) {\n        int[] values = {2, 4, 6};\n        int answer = sum(values);\n        System.out.println(answer);\n    }\n}\n'},
{id:'utility-once',title:'Java utility — one choice',category:'Input',description:'Choose one operation, enter its input, and finish. The menu is printed once.',source:utilityOnce},
{id:'variables',title:'Changing values',category:'Variables',description:'Observe local primitive variables.',source:'public class Main {\n    public static void main(String[] args) {\n        int score = 10;\n        int bonus = 5;\n        score += bonus;\n        System.out.println(score);\n    }\n}\n'},
{id:'loops',title:'A loop in motion',category:'Loops',description:'Track a loop counter and a running total.',source:'public class Main {\n    public static void main(String[] args) {\n        int total = 0;\n        for (int i = 1; i <= 4; i++) {\n            total += i;\n        }\n        System.out.println(total);\n    }\n}\n'},
{id:'recursion',title:'Inside factorial',category:'Recursion',description:'Inspect distinct recursive method frames.',source:'public class Main {\n    static int factorial(int n) {\n        if (n <= 1) return 1;\n        return n * factorial(n - 1);\n    }\n    public static void main(String[] args) {\n        int answer = factorial(4);\n        System.out.println(answer);\n    }\n}\n'},
{id:'arrays',title:'Two names, one array',category:'Arrays & references',description:'Mutation is visible through both array references.',source:'public class Main {\n    public static void main(String[] args) {\n        int[] original = {1, 2};\n        int[] alias = original;\n        alias[0] = 7;\n        System.out.println(original[0]);\n    }\n}\n'},
{id:'objects',title:'A small object',category:'Objects',description:'See an instance and a static field.',source:'public class Main {\n    static int count = 0;\n    int value;\n    Main(int n) { value = n; count++; }\n    public static void main(String[] args) {\n        Main box = new Main(3);\n        box.value = 5;\n        System.out.println(box.value);\n    }\n}\n'},
{id:'input',title:'Read a number',category:'Input',description:'Read provided input using Scanner.',source:'public class Main {\n    public static void main(String[] args) {\n        java.util.Scanner scanner = new java.util.Scanner(System.in);\n        int number = scanner.nextInt();\n        int doubled = number * 2;\n        System.out.println(doubled);\n    }\n}\n',stdin:'7\n'},
{id:'error',title:'When things go wrong',category:'Errors',description:'Inspect a real JVM arithmetic exception.',source:'public class Main {\n    public static void main(String[] args) {\n        int numerator = 10;\n        int denominator = 0;\n        int result = numerator / denominator;\n        System.out.println(result);\n    }\n}\n'}],
c:[
{id:'pointer-alias',title:'Pointers into an array',category:'Pointers',description:'Follow p and q to the same indexed cell, then watch that cell change.',source:pointerAlias},
{id:'pointer-offset',title:'Pointer plus one',category:'Pointers',description:'Watch p keep pointing at A[1] while *(p + 1) reads and changes A[2].',source:pointerOffset},
{id:'matrix',title:'Rows and columns',category:'Arrays',description:'A 2D array keeps its rows distinct and highlights a changed cell.',source:matrix},
{id:'cube',title:'Inside a 3D array',category:'Arrays',description:'Inspect labelled slices and a pointer to one nested element.',source:cube},
{id:'input-matrix',title:'Build a matrix from input',category:'Input',description:'Enter dimensions and elements when each scanf is actually reached.',source:inputMatrix},
{id:'sum',title:'A sum, one step at a time',category:'Functions',description:'Follow a fixed-size array and a running total.',source:'#include <stdio.h>\n\nint sum(int numbers[3]) {\n    int total = 0;\n    for (int i = 0; i < 3; i++) {\n        total += numbers[i];\n    }\n    return total;\n}\n\nint main(void) {\n    int values[3] = {2, 4, 6};\n    int answer = sum(values);\n    printf("%d\\n", answer);\n    return 0;\n}\n'},
{id:'variables',title:'Changing values',category:'Variables',description:'Observe primitive assignment with GCC and GDB.',source:'#include <stdio.h>\nint main(void) {\n    int score = 10;\n    int bonus = 5;\n    score += bonus;\n    printf("%d\\n", score);\n    return 0;\n}\n'},
{id:'loops',title:'A loop in motion',category:'Loops',description:'Observe the state before each source line.',source:'#include <stdio.h>\nint main(void) {\n    int total = 0;\n    for (int i = 1; i <= 4; i++) {\n        total += i;\n    }\n    printf("%d\\n", total);\n    return 0;\n}\n'},
{id:'recursion',title:'Inside factorial',category:'Recursion',description:'Each function call has its own local n.',source:'#include <stdio.h>\nint factorial(int n) {\n    if (n <= 1) return 1;\n    return n * factorial(n - 1);\n}\nint main(void) {\n    int answer = factorial(4);\n    printf("%d\\n", answer);\n    return 0;\n}\n'},
{id:'arrays',title:'An array that changes',category:'Arrays',description:'Fixed array bounds come from debugger type information.',source:'#include <stdio.h>\nint main(void) {\n    int values[3] = {1, 2, 3};\n    values[1] = 8;\n    printf("%d\\n", values[1]);\n    return 0;\n}\n'},
{id:'structs',title:'A small struct',category:'Structs',description:'Inspect fields of a stack-allocated structure.',source:'#include <stdio.h>\nstruct Point { int x; int y; };\nint main(void) {\n    struct Point point = {2, 3};\n    point.x = 5;\n    printf("%d\\n", point.x);\n    return 0;\n}\n'},
{id:'pointers',title:'Follow a pointer',category:'Pointers',description:'A pointer to an observed local shares its address.',source:'#include <stdio.h>\nint main(void) {\n    int number = 3;\n    int *pointer = &number;\n    *pointer = 7;\n    int *nothing = NULL;\n    printf("%d\\n", number);\n    return 0;\n}\n'},
{id:'heap-list',title:'Follow a heap list',category:'Pointers',description:'Follow two nodes, then see what changes when one is freed.',source:`#include <stdio.h>
#include <stdlib.h>

struct Node {
    int value;
    struct Node *next;
};

int main(void) {
    struct Node *head = calloc(1, sizeof *head);
    struct Node *tail = calloc(1, sizeof *tail);
    if (!head || !tail) {
        free(head);
        free(tail);
        return 1;
    }
    head->value = 3;
    tail->value = 7;
    head->next = tail;
    int second = head->next->value;
    printf("Second value: %d\\n", second);
    head->next = NULL;
    free(tail);
    free(head);
    return 0;
}
`},
{id:'input',title:'Read a number',category:'Input',description:'Read standard input with scanf.',source:'#include <stdio.h>\nint main(void) {\n    int number = 0;\n    scanf("%d", &number);\n    int doubled = number * 2;\n    printf("%d\\n", doubled);\n    return 0;\n}\n',stdin:'7\n'},
{id:'error',title:'When things go wrong',category:'Errors',description:'The debugger records the signal from integer division by zero.',source:'#include <stdio.h>\nint main(void) {\n    volatile int zero = 0;\n    int value = 10 / zero;\n    printf("%d\\n", value);\n    return 0;\n}\n'}]
};

for(const language of ['python','java','c','cpp'] as Language[])examples[language].push(...dsaExamples[language]);
