#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

int main() {
    using Entry = std::pair<int, int>;
    std::vector<std::vector<Entry>> graph = {{{1, 2}, {2, 7}}, {{2, 1}}, {}};
    std::vector<int> distance(3, 999);
    std::priority_queue<Entry, std::vector<Entry>, std::greater<Entry>> pending;
    distance[0] = 0;
    pending.push({0, 0});
    while (!pending.empty()) {
        auto [cost, node] = pending.top();
        pending.pop();
        if (cost != distance[node]) {
            continue;
        }
        for (auto [neighbor, weight] : graph[node]) {
            if (distance[neighbor] > cost + weight) {
                distance[neighbor] = cost + weight;
                pending.push({distance[neighbor], neighbor});
            }
        }
    }
    std::cout << distance[2] << '\n';
}
