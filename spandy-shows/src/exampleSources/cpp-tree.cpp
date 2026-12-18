#include <iostream>

struct Node {
    int value;
    Node* left;
    Node* right;
};

int sum_tree(const Node* node) {
    if (node == nullptr) {
        return 0;
    }
    int left_sum = sum_tree(node->left);
    int right_sum = sum_tree(node->right);
    return node->value + left_sum + right_sum;
}

int main() {
    Node left{2, nullptr, nullptr};
    Node right{3, nullptr, nullptr};
    Node root{1, &left, &right};
    std::cout << sum_tree(&root) << '\n';
}
