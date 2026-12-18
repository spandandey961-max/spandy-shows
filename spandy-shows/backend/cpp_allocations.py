"""G++ link wrappers that observe allocations while delegating to the runtime.

Only used for Visualize. Custom allocator pools and other translation units'
internal runtime calls may not pass through these wrappers.
"""

def wrappers(windows):
    size_code = 'y' if windows else 'm'  # Bundled Windows x64 / Linux LP64 ABI.
    declarations = ['#include <new>', '#include <cstdint>',
                    'extern "C" void spandy_allocated(void*, std::size_t);',
                    'extern "C" void spandy_released(std::uintptr_t);']
    flags = []
    index = 0
    for array in (False, True):
        for aligned in (False, True):
            for nothrow in (False, True):
                symbol = ('_Zna' if array else '_Znw') + size_code
                params, args = ['std::size_t size'], ['size']
                if aligned:
                    symbol += 'St11align_val_t'; params += ['std::align_val_t alignment']; args += ['alignment']
                if nothrow:
                    symbol += 'RKSt9nothrow_t'; params += ['const std::nothrow_t& tag']; args += ['tag']
                exception = ' noexcept' if nothrow else ''
                name = f'spandy_new_{index}'; index += 1
                signature = ', '.join(params)
                declarations += [f'extern "C" void* real_{name}({signature}){exception} asm("__real_{symbol}");',
                                 f'extern "C" void* {name}({signature}){exception} asm("__wrap_{symbol}");',
                                 f'extern "C" void* {name}({signature}){exception} {{ auto p=real_{name}({", ".join(args)}); spandy_allocated(p,size); return p; }}']
                flags += [f'-Wl,--wrap={symbol}']
        for sized in (False, True):
            for aligned in (False, True):
                symbol = '_ZdaPv' if array else '_ZdlPv'
                params, args = ['void* p'], ['p']
                if sized:
                    symbol += size_code; params += ['std::size_t size']; args += ['size']
                if aligned:
                    symbol += 'St11align_val_t'; params += ['std::align_val_t alignment']; args += ['alignment']
                name=f'spandy_delete_{index}'; index += 1
                signature=', '.join(params)
                declarations += [f'extern "C" void real_{name}({signature}) noexcept asm("__real_{symbol}");',
                                 f'extern "C" void {name}({signature}) noexcept asm("__wrap_{symbol}");',
                                 f'extern "C" void {name}({signature}) noexcept {{ spandy_released(reinterpret_cast<std::uintptr_t>(p)); real_{name}({", ".join(args)}); }}']
                flags += [f'-Wl,--wrap={symbol}']
    return '\n'.join(declarations), flags
