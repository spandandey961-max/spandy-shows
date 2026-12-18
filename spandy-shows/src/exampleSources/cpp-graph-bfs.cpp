#include <iostream>
#include <queue>
#include <vector>

int main() {
    std::vector<std::vector<int>> graph = {{1, 2}, {3}, {3}, {}};
    std::vector<bool> visited(4);
    std::queue<int> pending;
    pending.push(0);
    visited[0] = true;
    while (!pending.empty()) {
        int node = pending.front();
        pending.pop();
        std::cout << node;
        for (int neighbor : graph[node]) {
            if (!visited[neighbor]) {
                visited[neighbor] = true;
                pending.push(neighbor);
            }
        }
    }
    std::cout << '\n';
}
