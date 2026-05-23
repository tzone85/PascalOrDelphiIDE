#!/usr/bin/env bash
# Fake Free Pascal Compiler for tests.
# Modes:
#   fpc -h               -> prints version line, exits 0
#   fpc -oFOO path.pas   -> writes an executable shell script to FOO that
#                           echoes back lines found in the .pas (between
#                           writeln(' and ');) and reads stdin when readln
#                           appears. Exits non-zero if the source contains
#                           the literal token "SYNTAX_ERROR".

set -euo pipefail

if [[ "${1:-}" == "-h" ]]; then
  echo "Free Pascal Compiler version 3.fake.0 [fake-fpc]"
  echo "Compiler for educational tests"
  exit 0
fi

OUT=""
SRC=""
for arg in "$@"; do
  case "$arg" in
    -o*) OUT="${arg#-o}" ;;
    *.pas) SRC="$arg" ;;
  esac
done

if [[ -z "$OUT" || -z "$SRC" ]]; then
  echo "fake-fpc: missing -oOUT or source" >&2
  exit 2
fi

if grep -q "SYNTAX_ERROR" "$SRC"; then
  echo "$SRC(1,1) Error: Syntax error (injected by fake-fpc)" >&2
  exit 1
fi

# Build a runnable shell script that emulates the program's writelns + readln.
{
  echo "#!/usr/bin/env bash"
  echo "set -e"
  # extract writeln('...'); literals
  grep -oE "writeln\('[^']*'\)" "$SRC" | sed -E "s/writeln\('(.*)'\)/echo '\\1'/" || true
  # marker LOOP_FOREVER -> hang so we can test run timeout
  if grep -q "LOOP_FOREVER" "$SRC"; then
    echo "while true; do sleep 1; done"
  fi
  # if program uses readln, echo each stdin line prefixed
  if grep -qi "readln" "$SRC"; then
    echo "while IFS= read -r line; do echo \"got: \$line\"; done"
  fi
} > "$OUT"
chmod +x "$OUT"

echo "Free Pascal Compiler version 3.fake.0 [fake-fpc]"
echo "Compiling $SRC"
echo "Linking $OUT"
exit 0
