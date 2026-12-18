#include <iostream>
#include <vector>
#include <algorithm>

int main() {
    std::vector<int> values = {2, 1, 5, 1, 3, 2};
    int sum = 0, best = 0, left = 0;
    for (int right = 0; right < (int)values.size(); ++right) {
        sum += values[right];
        if (right - left + 1 == 3) {
            best = std::max(best, sum);
            sum -= values[left];
            ++left;
        }
    }
    std::cout << "Best window: " << best << '\n';
}
