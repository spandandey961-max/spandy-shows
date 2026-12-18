#include <iostream>
#include <bitset>

int main() {
    std::bitset<8> flags(10);
    flags.set(0);
    flags.flip(3);
    std::cout << flags << " count=" << flags.count() << '\n';
}
