"""Source mapping for explicit standard input expressions, never their values."""
import re

def with_input_header(source, header):
    """Keep a leading bits include eligible for GCC's native PCH validation.

    No user macro or other include is moved. Other sources retain the original
    layout and are independently syntax-checked before instrumentation.
    """
    prefix=re.match(r'\A(?:\s|//[^\n]*(?:\n|$)|/\*[\s\S]*?\*/)*#\s*include\s*<bits/stdc\+\+\.h>[^\n]*(?:\n|$)',source)
    if prefix:
        end=prefix.end();line=source.count('\n',0,end)+1
        return '#line 1 "main.cpp"\n'+source[:end]+'\n#include '+header+'\n#line '+str(line)+' "main.cpp"\n'+source[end:]
    return '#include '+header+'\n#line 1 "main.cpp"\n'+source

def instrument(source):
    if re.search(r'(?m)^\s*#\s*define\s+(?:cin|scanf|fscanf|vscanf|vfscanf|getchar|fgetc|fgets|fread|fopen|fclose|fprintf|fputs|fputc|fwrite|fseek|rewind|fflush)\b', source):
        return source  # Preserve user macro semantics; no direct stream mapping.
    # Mask complete raw strings as well as ordinary strings and comments before
    # looking for stream names. Preserve offsets and all original line numbers.
    literal = r'R"(?P<delimiter>[^ ()\\\t\r\n]{0,16})\([\s\S]*?\)(?P=delimiter)"|/\*[\s\S]*?\*/|//[^\n]*|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\''
    code = re.sub(literal, lambda m: re.sub(r'[^\n]', ' ', m[0]), source)
    code = re.sub(r'(?m)^[ \t]*#(?:[^\n\\]|\\[^\n]|\\\n)*(?:\n|$)',
                  lambda m: re.sub(r'[^\n]', ' ', m[0]), code)
    # Unqualified names are resolved by the compiler. Leave them alone when a
    # local declaration could shadow std::cin rather than guessing scope.
    imported = bool(re.search(r'\busing\s+(?:namespace\s+std\s*;|std\s*::\s*cin\s*;)', code))
    shadow = bool(re.search(r'\b\w+(?:::\w+)*(?:<[^;{}\n]+>)?\s+[*&]*\s*cin\b|\b\w+[*&]+\s*cin\b', code))
    edits = []
    for match in re.finditer(r'\bstd\s*::\s*cin\b|\bcin\b', code):
        prefix = code[:match.start()].rstrip()
        statement = re.split(r'[;{}\n]', prefix)[-1]
        if re.search(r'\busing\b', statement):
            continue
        if not match[0].startswith('std') and (not imported or shadow or prefix.endswith(('.', '->', '::'))):
            continue
        line = source.count('\n', 0, match.start()) + 1
        edits.append((match.start(), match.end(), f'::spandy_cpp::input({line})'))
    # Explicit standard-library C readers keep the same real libc semantics.
    # Bare names and member methods can be shadowed, so leave those untouched.
    for match in re.finditer(r'\bstd\s*::\s*(scanf|fscanf|vscanf|vfscanf|getchar|fgetc|fgets|fread|fopen|fclose|fprintf|fputs|fputc|fwrite|fseek|rewind|fflush)\s*\(', code):
        name = match[1]
        line = source.count('\n', 0, match.start()) + 1
        edits.append((match.start(), match.end(), f'::spandy_{name}({line}' + ('' if name == 'getchar' else ', ')))
    for start, end, replacement in sorted(edits, reverse=True):
        source = source[:start] + replacement + source[end:]
    return source
