#include <iostream>
#include <string>
#include <unordered_map>

int main() {
    std::string text = "banana";
    std::unordered_map<char, int> frequency;
    for (int i = 0; i < (int)text.size(); ++i) {
        frequency[text[i]]++;
    }
    std::cout << "a: " << frequency['a'] << '\n';
    std::cout << "b: " << frequency['b'] << '\n';
    std::cout << "n: " << frequency['n'] << '\n';
}
