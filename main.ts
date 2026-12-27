// Balanced brackets checker.
//
// Reads the single /input/<id>.in file (or $MAKEFUN_INPUT_DIR under
// grade-local) and writes /output/<id>.out with one lowercase
// "true"/"false" line per input line.
//
// The scan works on raw bytes. The six bracket characters are ASCII,
// and no byte of a multi-byte UTF-8 sequence can equal an ASCII byte,
// so every other character (any script, emoji, BOM, NUL, control or
// separator characters) is ignored automatically. A line ends only
// at an LF byte (10); nothing else splits lines.
const fs = require("fs");
const path = require("path");

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const names = fs.readdirSync(inputDir).filter((n) => n.endsWith(".in"));
if (names.length !== 1) {
  throw new Error("expected exactly one .in file, found " + names.length);
}
const id = names[0].slice(0, -3);
const data = fs.readFileSync(path.join(inputDir, names[0]));

// Matching opener byte for each closer byte; 0 for non-closers.
const openerFor = new Uint8Array(128);
openerFor[41] = 40; // ) matches (
openerFor[93] = 91; // ] matches [
openerFor[125] = 123; // } matches {

const stack = [];
const out = [];
let ok = true;

for (let i = 0; i < data.length; i++) {
  const b = data[i];
  if (b === 10) {
    // End of a line: balanced only if nothing failed and no opener
    // is left unclosed.
    out.push(ok && stack.length === 0 ? "true\n" : "false\n");
    stack.length = 0;
    ok = true;
    continue;
  }
  if (!ok) continue; // already unbalanced; just scan to the LF
  if (b === 40 || b === 91 || b === 123) {
    stack.push(b);
  } else if (b === 41 || b === 93 || b === 125) {
    if (stack.length === 0 || stack[stack.length - 1] !== openerFor[b]) {
      ok = false;
    } else {
      stack.pop();
    }
  }
  // Every other byte is ignored entirely.
}

// The brief promises one trailing LF, so the loop above has already
// emitted every line. If a file ever lacked it, emit the final line.
if (data.length > 0 && data[data.length - 1] !== 10) {
  out.push(ok && stack.length === 0 ? "true\n" : "false\n");
}

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(path.join(outputDir, id + ".out"), out.join(""));
