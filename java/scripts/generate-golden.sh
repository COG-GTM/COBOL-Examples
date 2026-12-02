#!/usr/bin/env bash
# Regenerates the golden outputs under src/test/resources/golden by compiling
# and running the original COBOL programs with GnuCOBOL (cobc).
#
# Requirements: cobc (GnuCOBOL 3.x, built with libxml2 and ncurses), python3
# with pyte (pip install pyte) for the screen-mode programs.
#
# Not generated here (see README.md "Golden outputs"):
#   json_generate  - needs GnuCOBOL built with libjson-c; golden is the output
#                    documented in json_generate/README.md
#   sql            - needs esqlOC + unixODBC; golden derived from sql_example.cbl
#   mouse, display_timing - interactive / time dependent, covered by unit tests
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
SRC="$(cd "$HERE/../.." && pwd)"
GOLDEN="$HERE/../src/test/resources/golden"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
export COB_EXIT_WAIT=N

build() { # name, sources...
  local name=$1; shift
  (cd "$WORK" && cobc -x -o "$name" "$@")
}

out() { mkdir -p "$GOLDEN/$1"; rm -f "$GOLDEN/$1/$2"; echo "$GOLDEN/$1/$2"; }

screen() { # topic, file, size, env, steps, program args...
  local topic=$1 file=$2 size=$3 env=$4 steps=$5; shift 5
  (cd "$WORK" && python3 "$HERE/ptyrun.py" "$size" "$env" "$steps" -- "$@") > "$WORK/screen.out"
  mv "$WORK/screen.out" "$(out "$topic" "$file")"
}

build comp_test "$SRC/comp_test/comp_test.cbl"
printf '42\n' | "$WORK/comp_test" > "$(out comptest comp_test.txt)"

build is_numeric "$SRC/is_numeric/is_numeric.cbl"
printf '123\n123\n 12 \n' | "$WORK/is_numeric" > "$(out isnumeric digits.txt)"
printf '0123456789\n12a\n1 2\n' | "$WORK/is_numeric" > "$(out isnumeric mixed.txt)"

build numval_test "$SRC/numval_test/numval_test.cbl"
printf '12.5\n30\n' | "$WORK/numval_test" > "$(out numvaltest decimal.txt)"
printf ' -3.25 \n7\n' | "$WORK/numval_test" > "$(out numvaltest negative.txt)"

build read_cmd_line_args "$SRC/read_command_args/read_cmd_line_args.cbl"
"$WORK/read_cmd_line_args" --TEST foo > "$(out readcommandargs full_with_test.txt)"
"$WORK/read_cmd_line_args" > "$(out readcommandargs full_no_args.txt)"
build read_specific "$SRC/read_command_args/read_specific_cmd_line_args.cbl"
"$WORK/read_specific" one two three > "$(out readcommandargs specific.txt)"

build accept_from "$SRC/accept/accept_from.cbl"
(cd "$WORK" && printf 'value\n' | env -u TERM -u COB_TEST_ENV_KEY ./accept_from "this is one cmd arg" these are) \
  > "$(out accept accept_from_line_mode.txt)" 2>/dev/null || true
screen accept accept_from_screen.txt 24x80 - '["value\r", "\r", "<snap>", "\r"]' ./accept_from aa bb
build accept "$SRC/accept/accept.cbl"
screen accept accept_screen.txt 24x80 - '["test\r", "x", "\r", "abc\r", "1234567890123456", "secret\r", "mixed\r"]' ./accept
build accept_secure "$SRC/accept/accept-secure.cbl"
screen accept accept_secure_screen.txt 24x80 - '["password", "\r"]' ./accept_secure

build display_test "$SRC/display_test/display-test.cbl"
screen displaytest display_test_screen.txt 24x80 - '["<snap>", "\r"]' ./display_test

build screen_size "$SRC/screen_size/get_screen_size.cbl"
screen screensize screen_size_80x24.txt 24x80 - '["<snap>", "\r", "\r", "\r", "<snap>", "\r", "\r", "\r"]' ./screen_size

build trim "$SRC/trim/trim.cbl"
"$WORK/trim" > "$(out trim trim.txt)"

build unstring "$SRC/unstring/unstring.cbl"
"$WORK/unstring" > "$(out unstring unstring.txt)"

build search "$SRC/search/search.cbl"
printf '2\n3\n0103\n0498\n1\n' | "$WORK/search" > "$(out search found.txt)"
printf '9\n1\n0101\n0499\n7\n' | "$WORK/search" > "$(out search not_found.txt)"

build redefines "$SRC/redifines/redefines.cbl"
"$WORK/redefines" > "$(out redefines redefines.txt)"

build merge_sort "$SRC/merge_sort/merge_sort_test.cbl"
mkdir -p "$WORK/ms" && (cd "$WORK/ms" && ../merge_sort) > "$(out mergesort stdout.txt)"
for f in "$WORK/ms/"*.txt; do cp "$f" "$(out mergesort "$(basename "$f")")"; done

build report_test "$SRC/report_writer/report_test.cbl"
mkdir -p "$WORK/rw" && cp "$SRC/report_writer/input.txt" "$WORK/rw/"
(cd "$WORK/rw" && ../report_test) > "$(out reportwriter stdout.txt)"
cp "$WORK/rw/report.txt" "$(out reportwriter report.txt)"

build main_app "$SRC/sub_program/main_app.cbl" "$SRC/sub_program/sub.cbl"
printf 'aaa\nbbb\n' | "$WORK/main_app" > "$(out subprogram aaa_bbb.txt)"
printf 'hello\nworld\n' | "$WORK/main_app" > "$(out subprogram hello_world.txt)"

build xml_generate "$SRC/xml_generate/xml_generate.cbl"
"$WORK/xml_generate" > "$(out xmlgenerate xml_generate.txt)"

echo "Golden files written to $GOLDEN"
