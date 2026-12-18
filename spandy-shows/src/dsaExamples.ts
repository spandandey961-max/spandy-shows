import type {Example,Language} from './types';
export const dsaExamples:Record<Language,Example[]>={
  "python": [
    {
      "id": "studio-bfs",
      "title": "Grid breadth-first search",
      "category": "Graphs",
      "source": "from collections import deque\ngrid = [[0, 0, 1], [1, 0, 0], [0, 0, 0]]\nqueue = deque([(0, 0)])\nseen = {(0, 0)}\nwhile queue:\n    row, col = queue.popleft()\n    for dr, dc in [(0, 1), (1, 0), (0, -1), (-1, 0)]:\n        nr, nc = row + dr, col + dc\n        if 0 <= nr < 3 and 0 <= nc < 3 and grid[nr][nc] == 0 and (nr, nc) not in seen:\n            seen.add((nr, nc))\n            queue.append((nr, nc))\nprint(len(seen))\n",
      "description": "A small offline example. Step through its actual runtime state."
    },
    {
      "id": "studio-list",
      "title": "Linked nodes and aliases",
      "category": "Linked Lists",
      "source": "class Node:\n    def __init__(self, value, next_node=None):\n        self.value = value\n        self.next = next_node\nhead = Node(10, Node(20, Node(30)))\ncurr = head\nwhile curr is not None:\n    print(curr.value)\n    curr = curr.next\n",
      "description": "A small offline example. Step through its actual runtime state."
    },
    {
      "id": "studio-tree",
      "title": "Binary tree traversal",
      "category": "Trees",
      "source": "class Node:\n    def __init__(self, value, left=None, right=None):\n        self.value, self.left, self.right = value, left, right\ndef visit(node):\n    if node is None:\n        return\n    visit(node.left)\n    print(node.value)\n    visit(node.right)\nroot = Node(2, Node(1), Node(3))\nvisit(root)\n",
      "description": "A small offline example. Step through its actual runtime state."
    },
    {
      "id": "studio-dp",
      "title": "0/1 knapsack",
      "category": "DP",
      "source": "weights = [1, 2, 3]\nvalues = [6, 10, 12]\ncapacity = 5\ndp = [[0] * (capacity + 1) for _ in range(4)]\nfor i in range(1, 4):\n    for w in range(capacity + 1):\n        dp[i][w] = dp[i-1][w]\n        if weights[i-1] <= w:\n            dp[i][w] = max(dp[i][w], values[i-1] + dp[i-1][w-weights[i-1]])\nprint(dp[3][capacity])\n",
      "description": "A small offline example. Step through its actual runtime state."
    },
    {
      "id": "studio-files",
      "title": "Write and read a text file",
      "category": "File Handling",
      "source": "with open(\"report.txt\", \"w\") as file:\n    file.write(\"Spandy Shows\\n\")\nwith open(\"report.txt\") as file:\n    print(file.read(), end=\"\")\n",
      "description": "A small offline example. Step through its actual runtime state."
    },
    {
      "id": "studio-queue",
      "title": "Stack and queue operations",
      "category": "Stacks/Queues",
      "source": "from collections import deque\nstack = [1, 2]\nstack.append(3)\nprint(stack.pop())\nqueue = deque([1, 2])\nqueue.append(3)\nprint(queue.popleft())\n",
      "description": "A small offline example. Step through its actual runtime state."
    }
  ],
  "java": [
    {
      "id": "studio-dp",
      "title": "0/1 knapsack table",
      "category": "DP",
      "source": "\nclass Main {\n    public static void main(String[] args) throws Exception {\n        int[] weights = {1, 2, 3}, values = {6, 10, 12};\n        int capacity = 5;\n        int[][] dp = new int[4][6];\n        for (int i = 1; i <= 3; i++) {\n            for (int w = 0; w <= capacity; w++) {\n                dp[i][w] = dp[i-1][w];\n                if (weights[i-1] <= w) {\n                    dp[i][w] = Math.max(dp[i][w], values[i-1] + dp[i-1][w-weights[i-1]]);\n                }\n            }\n        }\n        System.out.println(dp[3][capacity]);\n    }\n}\n",
      "description": "A small offline example. Step through its actual runtime state."
    },
    {
      "id": "studio-list",
      "title": "Linked nodes",
      "category": "Linked Lists",
      "source": "class Node {\n    int value;\n    Node next;\n    Node(int value, Node next) { this.value = value; this.next = next; }\n}\nclass Main {\n    public static void main(String[] args) {\n        Node head = new Node(10, new Node(20, null));\n        Node curr = head;\n        while (curr != null) {\n            System.out.println(curr.value);\n            curr = curr.next;\n        }\n    }\n}\n",
      "description": "A small offline example. Step through its actual runtime state."
    },
    {
      "id": "studio-queue",
      "title": "Queue and stack operations",
      "category": "Stacks/Queues",
      "source": "\nclass Main {\n    public static void main(String[] args) throws Exception {\n        java.util.ArrayDeque<Integer> queue = new java.util.ArrayDeque<>();\n        queue.add(1);\n        queue.add(2);\n        System.out.println(queue.remove());\n        java.util.Stack<Integer> stack = new java.util.Stack<>();\n        stack.push(3);\n        stack.push(4);\n        System.out.println(stack.pop());\n    }\n}\n",
      "description": "A small offline example. Step through its actual runtime state."
    },
    {
      "id": "studio-bfs",
      "title": "Graph breadth-first search",
      "category": "Graphs",
      "source": "\nclass Main {\n    public static void main(String[] args) throws Exception {\n        int[][] graph = {{1, 2}, {3}, {3}, {}};\n        boolean[] seen = new boolean[4];\n        java.util.Queue<Integer> queue = new java.util.ArrayDeque<>();\n        queue.add(0);\n        seen[0] = true;\n        while (!queue.isEmpty()) {\n            int u = queue.remove();\n            System.out.println(u);\n            for (int v : graph[u]) {\n                if (!seen[v]) { seen[v] = true; queue.add(v); }\n            }\n        }\n    }\n}\n",
      "description": "A small offline example. Step through its actual runtime state."
    },
    {
      "id": "studio-files",
      "title": "Write and read a text file",
      "category": "File Handling",
      "source": "\nclass Main {\n    public static void main(String[] args) throws Exception {\n        java.nio.file.Path path = java.nio.file.Path.of(\"report.txt\");\n        java.nio.file.Files.writeString(path, \"Spandy Shows\\n\");\n        System.out.print(java.nio.file.Files.readString(path));\n    }\n}\n",
      "description": "A small offline example. Step through its actual runtime state."
    }
  ],
  "c": [
    {
      "id": "studio-dp",
      "title": "0/1 knapsack table",
      "category": "DP",
      "source": "#include <stdio.h>\nint main(void) {\n    int weights[] = {1, 2, 3}, values[] = {6, 10, 12};\n    int dp[4][6] = {{0}};\n    for (int i = 1; i <= 3; i++) {\n        for (int w = 0; w <= 5; w++) {\n            dp[i][w] = dp[i-1][w];\n            if (weights[i-1] <= w) {\n                int take = values[i-1] + dp[i-1][w-weights[i-1]];\n                if (take > dp[i][w]) dp[i][w] = take;\n            }\n        }\n    }\n    printf(\"%d\\n\", dp[3][5]);\n    return 0;\n}\n",
      "description": "A small offline example. Step through its actual runtime state."
    },
    {
      "id": "studio-bfs",
      "title": "Graph breadth-first search",
      "category": "Graphs",
      "source": "#include <stdio.h>\nint main(void) {\n    int graph[4][4] = {{0,1,1,0},{0,0,0,1},{0,0,0,1},{0,0,0,0}};\n    int queue[4] = {0}, seen[4] = {1,0,0,0};\n    int front = 0, back = 1;\n    while (front < back) {\n        int u = queue[front++];\n        printf(\"%d\\n\", u);\n        for (int v = 0; v < 4; v++) {\n            if (graph[u][v] && !seen[v]) {\n                seen[v] = 1;\n                queue[back++] = v;\n            }\n        }\n    }\n    return 0;\n}\n",
      "description": "A small offline example. Step through its actual runtime state."
    },
    {
      "id": "studio-queue",
      "title": "An array-backed stack",
      "category": "Stacks/Queues",
      "source": "#include <stdio.h>\nint main(void) {\n    int stack[4], top = 0;\n    stack[top++] = 10;\n    stack[top++] = 20;\n    int value = stack[--top];\n    printf(\"%d\\n\", value);\n    return 0;\n}\n",
      "description": "A small offline example. Step through its actual runtime state."
    },
    {
      "id": "studio-files",
      "title": "Write and read a text file",
      "category": "File Handling",
      "source": "#include <stdio.h>\nint main(void) {\n    FILE *file = fopen(\"report.txt\", \"w\");\n    if (!file) return 1;\n    fprintf(file, \"Spandy Shows\\n\");\n    fclose(file);\n    file = fopen(\"report.txt\", \"r\");\n    if (!file) return 1;\n    char line[80];\n    while (fgets(line, sizeof line, file)) printf(\"%s\", line);\n    fclose(file);\n    return 0;\n}\n",
      "description": "A small offline example. Step through its actual runtime state."
    }
  ],
  "cpp": [
    {
      "id": "studio-files",
      "title": "Write and read a text file",
      "category": "File Handling",
      "source": "#include <fstream>\n#include <iostream>\n#include <string>\nint main() {\n    { std::ofstream file(\"report.txt\"); file << \"Spandy Shows\\n\"; }\n    std::ifstream file(\"report.txt\");\n    std::string line;\n    while (std::getline(file, line)) std::cout << line << '\\n';\n}\n",
      "description": "A small offline example. Step through its actual runtime state."
    }
  ]
};
