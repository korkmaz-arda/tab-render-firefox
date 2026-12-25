# Supported file types

## Markdown

Rendered as a page: `.md`, `.markdown`, `.mdown`, `.mkd`

## Code

Shown as a file view with line numbers. 194 languages from highlight.js 11.13.0.

The language comes from the file extension. Files without an extension match by name, so `Dockerfile` and `Makefile` work too. Anything that doesn't match is shown with a best guess, or as plain text.

Firefox has to show the file as plain text first:

- Local `.sh`, `.yaml` and `.toml` files are offered as a download instead, so they can't be rendered.
- `.json` opens in Firefox's JSON viewer, which add-ons can't read. To render JSON, set `devtools.jsonview.enabled` to `false` in `about:config`.
- HTML, XML and SVG files are shown as pages, so they're left alone.

| Language | Extensions |
|---|---|
| 1C:Enterprise | `.1c` |
| ActionScript | `.actionscript`, `.as` |
| Ada | `.ada` |
| AngelScript | `.angelscript`, `.asc` |
| Apache Access Log | `.accesslog` |
| Apache config | `.apache`, `.apacheconf` |
| AppleScript | `.applescript`, `.osascript` |
| ArcGIS Arcade | `.arcade` |
| Arduino | `.arduino`, `.ino` |
| ARM Assembly | `.armasm`, `.arm` |
| AsciiDoc | `.asciidoc`, `.adoc` |
| AspectJ | `.aspectj` |
| Augmented Backus-Naur Form | `.abnf` |
| AutoHotkey | `.autohotkey`, `.ahk` |
| AutoIt | `.autoit` |
| AVR Assembly | `.avrasm` |
| Awk | `.awk` |
| Backus\u2013Naur Form | `.bnf` |
| Bash | `.bash`, `.sh`, `.zsh` |
| BASIC | `.basic` |
| Batch file (DOS) | `.dos`, `.bat`, `.batch`, `.cmd` |
| Brainfuck | `.brainfuck`, `.bf` |
| C | `.c`, `.h` |
| C# | `.csharp`, `.cs`, `.c#` |
| C++ | `.cpp`, `.cc`, `.c++`, `.h++`, `.hpp`, `.hh`, `.hxx`, `.cxx` |
| C/AL | `.cal` |
| Cach\xe9 Object Script | `.cos`, `.cls` |
| Cap\u2019n Proto | `.capnproto`, `.capnp` |
| Ceylon | `.ceylon` |
| Clean | `.clean`, `.icl`, `.dcl` |
| Clojure | `.clojure`, `.clj`, `.edn` |
| Clojure REPL | `.clojure-repl` |
| CMake | `.cmake`, `.cmake.in` |
| CoffeeScript | `.coffeescript`, `.coffee`, `.cson`, `.iced` |
| Coq | `.coq` |
| crmsh | `.crmsh`, `.crm`, `.pcmk` |
| Crystal | `.crystal`, `.cr` |
| CSP | `.csp` |
| CSS | `.css` |
| D | `.d` |
| Dart | `.dart` |
| Delphi | `.delphi`, `.dpr`, `.dfm`, `.pas`, `.pascal` |
| Device Tree | `.dts` |
| Diff | `.diff`, `.patch` |
| Django | `.django`, `.jinja` |
| DNS Zone | `.dns`, `.bind`, `.zone` |
| Dockerfile | `.dockerfile`, `.docker` |
| dsconfig | `.dsconfig` |
| Dust | `.dust`, `.dst` |
| Elixir | `.elixir`, `.ex`, `.exs` |
| Elm | `.elm` |
| ERB | `.erb` |
| Erlang | `.erlang`, `.erl` |
| Erlang REPL | `.erlang-repl` |
| Excel formulae | `.excel`, `.xlsx`, `.xls` |
| Extended Backus-Naur Form | `.ebnf` |
| F# | `.fsharp`, `.fs`, `.f#` |
| FIX | `.fix` |
| Flix | `.flix` |
| Fortran | `.fortran`, `.f90`, `.f95` |
| FreeDesktop config | `.freedesktop`, `.desktop`, `.systemd` |
| G-code (ISO 6983) | `.gcode`, `.nc` |
| GAMS | `.gams`, `.gms` |
| GAUSS | `.gauss`, `.gss` |
| Gherkin | `.gherkin`, `.feature` |
| GLSL | `.glsl` |
| GML | `.gml` |
| Go | `.go`, `.golang` |
| Golo | `.golo` |
| Gradle | `.gradle` |
| GraphQL | `.graphql`, `.gql` |
| Groovy | `.groovy` |
| HAML | `.haml` |
| Handlebars | `.handlebars`, `.hbs`, `.html.hbs`, `.html.handlebars`, `.htmlbars` |
| Haskell | `.haskell`, `.hs` |
| Haxe | `.haxe`, `.hx` |
| HSP | `.hsp` |
| HTML, XML | `.xml`, `.html`, `.xhtml`, `.rss`, `.atom`, `.xjb`, `.xsd`, `.xsl`, `.plist`, `.wsf`, `.svg` |
| HTTP | `.http`, `.https` |
| Hy | `.hy`, `.hylang` |
| Inform 7 | `.inform7`, `.i7` |
| Intel x86 Assembly | `.x86asm` |
| IRPF90 | `.irpf90` |
| ISBL | `.isbl` |
| Java | `.java`, `.jsp` |
| JavaScript | `.javascript`, `.js`, `.jsx`, `.mjs`, `.cjs` |
| JBoss CLI | `.jboss-cli`, `.wildfly-cli` |
| JSON | `.json`, `.jsonc`, `.json5` |
| Julia | `.julia` |
| Julia REPL | `.julia-repl`, `.jldoctest` |
| Kotlin | `.kotlin`, `.kt`, `.kts`, `.ktm`, `.ktx` |
| Lasso | `.lasso`, `.ls`, `.lassoscript` |
| LaTeX | `.latex`, `.tex` |
| LDIF | `.ldif` |
| Leaf | `.leaf` |
| Less | `.less` |
| Lisp | `.lisp` |
| LiveCode | `.livecodeserver` |
| LiveScript | `.livescript`, `.ls` |
| LLVM IR | `.llvm` |
| LSL (Linden Scripting Language) | `.lsl` |
| Lua | `.lua`, `.pluto` |
| Makefile | `.makefile`, `.mk`, `.mak`, `.make` |
| Mathematica | `.mathematica`, `.mma`, `.wl` |
| Matlab | `.matlab` |
| Maxima | `.maxima` |
| MEL | `.mel` |
| Mercury | `.mercury`, `.m`, `.moo` |
| MikroTik RouterOS script | `.routeros`, `.mikrotik` |
| MIPS Assembly | `.mipsasm`, `.mips` |
| Mizar | `.mizar` |
| Mojolicious | `.mojolicious` |
| Monkey | `.monkey` |
| MoonScript | `.moonscript`, `.moon` |
| N1QL | `.n1ql` |
| Nested Text | `.nestedtext`, `.nt` |
| Nginx config | `.nginx`, `.nginxconf` |
| Nim | `.nim` |
| Nix | `.nix`, `.nixos` |
| Node REPL | `.node-repl` |
| NSIS | `.nsis` |
| Objective-C | `.objectivec`, `.mm`, `.objc`, `.obj-c`, `.obj-c++`, `.objective-c++` |
| OCaml | `.ocaml`, `.ml` |
| Odin | `.odin`, `.odinlang` |
| OpenSCAD | `.openscad`, `.scad` |
| Oracle Rules Language | `.ruleslanguage` |
| Oxygene | `.oxygene` |
| Packet Filter config | `.pf`, `.pf.conf` |
| Parser3 | `.parser3` |
| Perl | `.perl`, `.pl`, `.pm` |
| PHP | `.php` |
| PHP template | `.php-template` |
| Plain text | `.plaintext`, `.text`, `.txt` |
| Pony | `.pony` |
| PostgreSQL | `.pgsql`, `.postgres`, `.postgresql` |
| PowerShell | `.powershell`, `.pwsh`, `.ps`, `.ps1` |
| Processing | `.processing`, `.pde` |
| Prolog | `.prolog` |
| .properties | `.properties` |
| Protocol Buffers | `.protobuf`, `.proto` |
| Puppet | `.puppet`, `.pp` |
| PureBASIC | `.purebasic`, `.pb`, `.pbi` |
| Python | `.python`, `.py`, `.gyp`, `.ipython` |
| Python profiler | `.profile` |
| Python REPL | `.python-repl`, `.pycon` |
| Q | `.q`, `.k`, `.kdb` |
| QML | `.qml`, `.qt` |
| R | `.r` |
| ReasonML | `.reasonml`, `.re` |
| RenderMan RIB | `.rib` |
| RenderMan RSL | `.rsl` |
| Roboconf | `.roboconf`, `.graph`, `.instances` |
| Ruby | `.ruby`, `.rb`, `.gemspec`, `.podspec`, `.thor`, `.irb` |
| Rust | `.rust`, `.rs` |
| SAS | `.sas` |
| Scala | `.scala` |
| Scheme | `.scheme`, `.scm` |
| Scilab | `.scilab`, `.sci` |
| SCSS | `.scss` |
| Shell Session | `.shell`, `.console`, `.shellsession` |
| Smali | `.smali` |
| Smalltalk | `.smalltalk`, `.st` |
| SML (Standard ML) | `.sml`, `.ml` |
| SQF | `.sqf` |
| SQL | `.sql` |
| Stan | `.stan`, `.stanfuncs` |
| Stata | `.stata`, `.do`, `.ado` |
| STEP Part 21 | `.step21`, `.p21`, `.step`, `.stp` |
| Stylus | `.stylus`, `.styl` |
| SubUnit | `.subunit` |
| Swift | `.swift` |
| Tagger Script | `.taggerscript` |
| Tcl | `.tcl`, `.tk` |
| Test Anything Protocol | `.tap` |
| Thrift | `.thrift` |
| TOML, also INI | `.ini`, `.toml` |
| TP | `.tp` |
| Twig | `.twig`, `.craftcms` |
| TypeScript | `.typescript`, `.ts`, `.tsx`, `.mts`, `.cts` |
| Vala | `.vala` |
| VBScript | `.vbscript`, `.vbs` |
| VBScript in HTML | `.vbscript-html` |
| Verilog | `.verilog`, `.v`, `.sv`, `.svh` |
| VHDL | `.vhdl` |
| Vim Script | `.vim` |
| Visual Basic .NET | `.vbnet`, `.vb` |
| WebAssembly | `.wasm` |
| Wren | `.wren` |
| X++ | `.axapta`, `.x++` |
| XL | `.xl`, `.tao` |
| XQuery | `.xquery`, `.xpath`, `.xq`, `.xqm` |
| YAML | `.yaml`, `.yml` |
| Zephir | `.zephir`, `.zep` |
