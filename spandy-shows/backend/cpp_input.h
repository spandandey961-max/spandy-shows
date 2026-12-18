#pragma once
#include <iostream>
#include <streambuf>
#include <cstdio>

extern "C" void spandy_begin(int, const char *);
extern "C" void spandy_end(void);
extern "C" {
#include "c_input.h"
}

namespace spandy_cpp {
// Delegate to the real stream buffer so formatting, putback and EOF remain
// standard-library operations. No substitute values or source expressions run.
class input_buffer : public std::streambuf {
    std::streambuf *original;
    int line = 1;
    struct read_scope {
        explicit read_scope(int line) { spandy_begin(line, "text"); }
        ~read_scope() { spandy_end(); }
    };
protected:
    int_type underflow() override { read_scope scope(line); return original->sgetc(); }
    int_type uflow() override { read_scope scope(line); return original->sbumpc(); }
    std::streamsize xsgetn(char *data, std::streamsize count) override {
        read_scope scope(line); return original->sgetn(data, count);
    }
    int_type pbackfail(int_type value) override {
        return traits_type::eq_int_type(value, traits_type::eof())
            ? original->sungetc() : original->sputbackc(traits_type::to_char_type(value));
    }
    std::streamsize showmanyc() override { return original->in_avail(); }
    int sync() override { return original->pubsync(); }
public:
    explicit input_buffer(std::streambuf *buffer) : original(buffer) {}
    void reset(std::streambuf *buffer) { original = buffer; }
    void location(int value) { line = value; }
};
struct input_session {
    std::streambuf *original = std::cin.rdbuf();
    input_buffer buffer{original};
    void attach(int line) {
        if (std::cin.rdbuf() != &buffer) {
            original = std::cin.rdbuf();
            buffer.reset(original);
            auto state = std::cin.rdstate();
            std::cin.rdbuf(&buffer);
            std::cin.clear(state);
        }
        buffer.location(line);
    }
    ~input_session() { if (std::cin.rdbuf() == &buffer) std::cin.rdbuf(original); }
};
inline input_session session;
inline std::istream &input(int line) { session.attach(line); return std::cin; }
}
