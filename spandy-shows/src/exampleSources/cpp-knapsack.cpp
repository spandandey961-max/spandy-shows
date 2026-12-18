#include <iostream>
#include <vector>
#include <algorithm>

int main() {
    std::vector<int> weight = {1, 2, 3};
    std::vector<int> value = {6, 10, 12};
    int capacity = 5;
    std::vector<std::vector<int>> dp(4, std::vector<int>(capacity + 1));
    for (int i = 1; i <= 3; ++i) {
        for (int w = 0; w <= capacity; ++w) {
            dp[i][w] = dp[i - 1][w];
            if (weight[i - 1] <= w) {
                dp[i][w] = std::max(dp[i][w], dp[i - 1][w - weight[i - 1]] + value[i - 1]);
            }
        }
    }
    std::cout << "Best value: " << dp[3][capacity] << '\n';
}
