import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const uint = (n, b = Math.max(1, Math.ceil(Math.log2(n + 1) / 8))) => {
  const a = Buffer.alloc(b);
  a.writeUIntBE(n, 0, b);
  return a;
};
const cat = (...a) => Buffer.concat(a);
const eb = (id, ...d) => {
  const val = cat(...d);
  const width = val.length < 127 ? 1 : val.length < 16383 ? 2 : 4;
  return cat(
    Buffer.from(id, "hex"),
    uint(val.length + 2 ** (width * 7), width),
    val,
  );
};
const str = (s) => Buffer.from(s);
const width = 1280,
  height = 640,
  fps = 24,
  n = 120;
function mux(frames) {
  if (frames.length !== n) throw Error("incomplete film");
  const header = eb(
    "1a45dfa3",
    eb("4286", uint(1)),
    eb("42f7", uint(1)),
    eb("42f2", uint(4)),
    eb("42f3", uint(8)),
    eb("4282", str("webm")),
    eb("4287", uint(2)),
    eb("4285", uint(2)),
  );
  const duration = Buffer.alloc(8);
  duration.writeDoubleBE((n * 1000) / fps);
  const info = eb(
    "1549a966",
    eb("2ad7b1", uint(1000000)),
    eb("4489", duration),
    eb("4d80", str("Lumina")),
    eb("5741", str("WebCodecs")),
  );
  const tracks = eb(
    "1654ae6b",
    eb(
      "ae",
      eb("d7", uint(1)),
      eb("73c5", uint(1)),
      eb("83", uint(1)),
      eb("86", str("V_VP8")),
      eb("23e383", uint(Math.round(1e9 / fps))),
      eb("e0", eb("b0", uint(width)), eb("ba", uint(height))),
    ),
  );
  const groups = [];
  frames.forEach(({ data, time, key }) => {
    if (key) groups.push({ time, blocks: [] });
    const g = groups.at(-1);
    g.blocks.push(
      eb(
        "a3",
        uint(129),
        uint(time - g.time, 2),
        uint(key ? 128 : 0),
        Buffer.from(data, "base64"),
      ),
    );
  });
  const clusters = groups.map((g) =>
    eb("1f43b675", eb("e7", uint(g.time)), ...g.blocks),
  );
  function cues(pos) {
    return eb(
      "1c53bb6b",
      ...groups.map((g, i) => {
        const a = eb(
          "bb",
          eb("b3", uint(g.time)),
          eb("b7", eb("f7", uint(1)), eb("f1", uint(pos, 4))),
        );
        pos += clusters[i].length;
        return a;
      }),
    );
  }
  return cat(
    header,
    eb(
      "18538067",
      info,
      tracks,
      cues(info.length + tracks.length + cues(0).length),
      ...clusters,
    ),
  );
}

const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
});
const path = "docs/v3/";
const checks =
  process.argv.length > 2 && fs.existsSync(path + "recordings.json")
    ? JSON.parse(fs.readFileSync(path + "recordings.json"))
    : {};
const cases = [
  ["B1", "inc", 40, 58],
  ["B2", "inc", 41, 59],
  ["B3", "twist", 18, 0],
  ["B4", "sun", 0, 52],
  ["B5", "impact", 0.84, 0.98],
  ["B6", "concentration", 0, 100],
  ["C1", "clock", -450, 350],
  ["C2", "clock", -350, 450],
  ["C3", "heat", 0, 54],
  ["C4", "jump", 0, 16],
  ["C5", "strength", 0, 100],
  ["C6", "size", 0, 60],
  ["C7", "sun", 60, -8],
];
const ids = process.argv.slice(2);
try {
  for (const [id, key, lo, hi] of cases) {
    if (ids.length && !ids.includes(id)) continue;
    await p.goto("http://127.0.0.1:4173/#" + id);
    await p.waitForFunction(
      (id) =>
        document.title.startsWith(id) &&
        document.querySelector("#area canvas").dataset.version,
      id,
    );
    await p.click("[data-act=restart]");
    if (id === "B5") await p.click("[data-act=view1]");
    if (id === "C4") {
      await p.click("[data-act=invert]");
      await p.click("[data-act=more]");
    }
    if (id === "C6") await p.click("[data-act=scope]");
    await p.waitForTimeout(475);
    const out = await p.evaluate(
      async ({ id, key, lo, hi, width, height, n, fps }) => {
        const cv = document.querySelector("#area canvas");
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const c = canvas.getContext("2d"),
          frames = [],
          stats = [],
          pixels = [];
        const encoder = new VideoEncoder({
          error: (e) => {
            throw e;
          },
          output: (chunk) => {
            const b = new Uint8Array(chunk.byteLength);
            chunk.copyTo(b);
            let str = "";
            for (let j = 0; j < b.length; j += 20000)
              str += String.fromCharCode(...b.subarray(j, j + 20000));
            frames.push({
              time: Math.round(chunk.timestamp / 1000),
              key: chunk.type === "key",
              data: btoa(str),
            });
          },
        });
        encoder.configure({
          codec: "vp8",
          width,
          height,
          framerate: fps,
          bitrate: 3200000,
          latencyMode: "quality",
        });

        const tick = () =>
          new Promise((resolve) => requestAnimationFrame(resolve));
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1);
          if (id === "B1" && (i === 0 || i === 60))
            document
              .querySelector('[data-position="' + (i < 60 ? 1 : 2) + '"]')
              .click();
          const slider =
            document.querySelector("#dialog-f-" + key) ??
            document.querySelector("#f-" + key);
          slider.value = lo + (hi - lo) * t;
          slider.dispatchEvent(new Event("input", { bubbles: true }));
          await tick();
          await tick();
          if (!document.querySelector("#retry").hidden)
            throw Error("missing imagery");
          c.fillStyle = "#181623";
          c.fillRect(0, 0, width, height);
          const k = Math.min(width / cv.width, (height - 105) / cv.height),
            W = k * cv.width,
            H = k * cv.height;
          c.drawImage(cv, (width - W) / 2, (height - 105 - H) / 2, W, H);
          c.fillStyle = "#ffe0e9";
          c.font = "600 23px Inter";
          c.fillText(
            document.querySelector("#choose").textContent +
              "    /    " +
              slider.getAttribute("aria-label") +
              "    " +
              slider.value,
            34,
            height - 69,
          );
          c.fillStyle = "#ffffff";
          c.font = "17px Inter";
          c.fillText(
            document.querySelector("#result").textContent +
              "    " +
              document.querySelector("#detail").textContent,
            34,
            height - 34,
            width - 60,
          );
          const x = 830,
            L = 406;
          c.fillStyle = "#554455";
          c.fillRect(x, height - 82, L, 5);
          c.fillStyle = "#efa0b6";
          const v =
            (L * (slider.value - slider.min)) / (slider.max - slider.min);
          c.fillRect(x, height - 82, v, 5);
          c.beginPath();
          c.arc(x + v, height - 80, 8, 0, 2 * Math.PI);
          c.fill();
          stats.push(document.querySelector("#feedback>div").textContent);
          if (/^C[127]$/.test(id)) {
            const ctx = cv.getContext("2d");
            pixels.push(
              [0.18, 0.54, 0.76].map((y) =>
                [
                  ...ctx.getImageData(
                    Math.round(0.32 * cv.width),
                    Math.round(y * cv.height),
                    1,
                    1,
                  ).data,
                ].slice(0, 3),
              ),
            );
          }
          const frame = new VideoFrame(canvas, {
            timestamp: Math.round((i * 1e6) / fps),
          });
          encoder.encode(frame, { keyFrame: i % 24 === 0 });
          frame.close();
          if (encoder.encodeQueueSize > 7) await encoder.flush();
        }
        await encoder.flush();
        encoder.close();
        return { frames, stats, pixels };
      },
      { id, key, lo, hi, width, height, n, fps },
    );
    fs.writeFileSync(path + id + ".webm", mux(out.frames));
    const file = fs.readFileSync(path + id + ".webm").toString("base64");
    const result = await p.evaluate(async (file) => {
      const v = document.createElement("video");
      v.src = "data:video/webm;base64," + file;
      v.muted = true;
      await new Promise((r, j) => {
        v.onloadeddata = r;
        v.onerror = j;
      });
      await new Promise((r, j) => {
        v.onseeked = r;
        v.onerror = j;
        v.currentTime = 4.85;
      });
      return [v.duration, v.videoWidth, v.videoHeight];
    }, file);
    assert.deepEqual(result, [5, 1280, 640]);
    const distinct = new Set(out.stats).size;
    checks[id] = {
      key,
      lo,
      hi,
      result,
      distinct,
      first: out.stats[0],
      last: out.stats.at(-1),
    };
    if (id === "B1") {
      assert.match(checks[id].first, /Deviation 40.0/);
      assert.match(checks[id].last, /Deviation -39.5/);
    }
    if (out.pixels.length)
      checks[id].sampleCounts = [0, 1, 2].map(
        (i) => new Set(out.pixels.map((a) => a[i].join())).size,
      );
    fs.writeFileSync(path + "recordings.json", JSON.stringify(checks, null, 2));
    console.log(id, distinct, checks[id].sampleCounts);
    assert.ok(distinct > 1, id);
  }
} finally {
  await b.close();
}
