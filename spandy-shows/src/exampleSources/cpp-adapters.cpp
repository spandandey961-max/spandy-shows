#include <iostream>
#include <queue>
#include <stack>

int main() {
    std::priority_queue<int> maximums;
    maximums.push(3);
    maximums.push(8);
    std::stack<int> history;
    history.push(2);
    std::cout << maximums.top() + history.top() << '\n';
}
