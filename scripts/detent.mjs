import fs from "node:fs";
const rate = 24000;
function down(seconds, start, duration) {
  const b = fs.readFileSync(
    "assets/sound/" +
      fs
        .readdirSync("assets/sound")
        .find((x) => x.includes(seconds + "s-") && x.endsWith("wav")),
  );
  return Float64Array.from({ length: rate * duration }, (_, i) => {
    const k = 44 + 8 * (Math.round(start * rate) + i);
    return (
      (b.readInt16LE(k) +
        b.readInt16LE(k + 2) +
        b.readInt16LE(k + 4) +
        b.readInt16LE(k + 6)) /
      4
    );
  });
}
function write(wav, x, stride = 1) {
  const n = Math.floor(x.length / stride),
    r = rate / stride;
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF");
  b.writeUInt32LE(36 + n * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(r, 24);
  b.writeUInt32LE(2 * r, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(x[i * stride], 44 + 2 * i);
  fs.writeFileSync(wav + ".wav", b);
}

const x = down(6, 0, 6);
write("tmp/foley", x, 3);
const transient = Array.from({ length: 120 }, (_, i) => [
  i * 0.05,
  x
    .slice(i * 1200, (i + 1) * 1200)
    .reduce((a, v) => Math.max(a, Math.abs(v)), 0),
]);
console.log(transient.sort((a, b) => b[1] - a[1]).slice(0, 12));
const hit = down(6, 0.575, 0.155);
write(
  "public/detent",
  hit.map((v, i) =>
    Math.round(v * 2.1 * Math.min(1, i / 180, (hit.length - i) / 500)),
  ),
);
