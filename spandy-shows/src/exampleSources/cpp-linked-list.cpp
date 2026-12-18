#include <iostream>

struct Node {
    int value;
    Node* next;
};

int main() {
    Node* head = new Node{1, new Node{2, new Node{3, nullptr}}};
    int sum = 0;
    while (head != nullptr) {
        sum += head->value;
        Node* previous = head;
        head = head->next;
        delete previous;
    }
    std::cout << sum << '\n';
}
