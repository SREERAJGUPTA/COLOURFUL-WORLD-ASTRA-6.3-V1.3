import { chromium } from "playwright";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { lessons } from "../src/lessons.ts";
import assert from "node:assert/strict";
const report = { clips: {}, errors: [], comparisonPairs: 0, details: 0 };
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({ viewport: { width: 1336, height: 820 } });
  page.on("pageerror", (e) => report.errors.push(e.message));
  await page.goto("http://127.0.0.1:4173/#B2");
  for (const id in lessons) {
    report.clips[id] = await page.evaluate(async (id) => {
      const bytes = new Uint8Array(
        await (await fetch("./motion-" + id + ".webm")).arrayBuffer(),
      );
      const data = new DataView(bytes.buffer);
      // Only the finite-width EBML elements emitted by scripts/films.mjs.
      function elements(at, end, handler) {
        function word(keep) {
          let n = bytes[at++],
            mask = 128;
          while (mask && !(n & mask)) mask >>= 1;
          if (!mask) throw Error("EBML");
          if (!keep) n ^= mask;
          for (; mask < 128; mask *= 2) n = 256 * n + bytes[at++];
          return n;
        }
        while (at < end) {
          const tag = word(true),
            length = word(false);
          if (at + length > end) throw Error("Length exceeds container");
          handler(tag, at, length);
          at += length;
        }
      }
      let seen = 0,
        count = 0,
        time = 0,
        low = 255,
        high = 0,
        changes = 0,
        previous;
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 64;
      const c = canvas.getContext("2d", { willReadFrequently: true });
      let failure;
      const decoder = new VideoDecoder({
        output(frame) {
          if (frame.displayWidth !== 1280 || frame.displayHeight !== 640)
            failure = "frame size";
          c.drawImage(frame, 0, 0, 128, 64);
          frame.close();
          const pix = c.getImageData(0, 0, 128, 64).data;
          let total = 0,
            delta = 0;
          for (let i = 0; i < pix.length; i += 4) {
            total += pix[i] + pix[i + 1] + pix[i + 2];
            if (previous) delta += Math.abs(previous[i + 1] - pix[i + 1]);
          }
          const mean = total / (3 * 128 * 64);
          low = Math.min(low, mean);
          high = Math.max(high, mean);
          if (delta > 0) changes++;
          previous = pix;
          seen++;
        },
        error(e) {
          failure = e.message;
        },
      });
      decoder.configure({ codec: "vp8", codedWidth: 1280, codedHeight: 640 });
      const chunks = [];
      function parse(tag, at, length) {
        if ([0x18538067, 0x1f43b675].includes(tag))
          elements(at, at + length, parse);
        if (tag === 0xe7)
          time = bytes.slice(at, at + length).reduce((a, b) => a * 256 + b, 0);
        if (tag !== 0xa3) return;
        const k = time + data.getInt16(at + 1);
        if (k !== Math.round((count * 1000) / 24))
          throw Error(id + " presentation timestamp");
        chunks.push(
          new EncodedVideoChunk({
            type: bytes[at + 3] & 128 ? "key" : "delta",
            timestamp: k * 1000,
            data: bytes.subarray(at + 4, at + length),
          }),
        );
        count++;
      }
      elements(0, bytes.length, parse);
      for (const chunk of chunks) {
        decoder.decode(chunk);
        if (decoder.decodeQueueSize > 12)
          await new Promise((resolve) =>
            decoder.addEventListener("dequeue", resolve, { once: true }),
          );
      }
      await decoder.flush();
      decoder.close();
      if (failure) throw Error(failure);
      return {
        seen,
        count,
        changes,
        low: +low.toFixed(2),
        high: +high.toFixed(2),
      };
    }, id);
    const clip = report.clips[id];
    assert.equal(clip.count, 144);
    assert.equal(clip.seen, 144);
    assert.ok(
      clip.low > 1 && clip.high < 255 && clip.changes > 4,
      id + JSON.stringify(clip),
    );
    console.log(id, clip);
  }

  await page.goto(pathToFileURL("docs/v3/Review.html").href);
  for (const [i, id] of Object.keys(lessons).entries()) {
    await page.click('[data-k="' + i + '"]');
    for (let m = 0; m < 6; m++) {
      await page.click('[data-m="' + m + '"]');
      if (m === 4) {
        await page.waitForFunction(
          () => document.querySelector("video").readyState >= 1,
        );
        assert.equal(
          await page.locator("video").evaluate((v) => v.duration),
          5,
        );
      } else if (m === 5) {
        await page.locator("#pair img").evaluate((el) => el.decode());
        report.details++;
      } else {
        await page.evaluate(() =>
          Promise.all(Array.from(document.images, (im) => im.decode())),
        );
        assert.ok(
          await page
            .locator("img")
            .evaluateAll(
              (imgs) =>
                imgs.length === 2 && imgs.every((a) => a.naturalWidth > 300),
            ),
        );
        report.comparisonPairs++;
      }
      if (m === 0 && id === "B5")
        await page.screenshot({ path: "docs/v3/review.jpg", quality: 91 });
    }
  }
  assert.equal(report.comparisonPairs, 52);
  assert.equal(report.details, 13);
  if (process.argv.includes("--portable")) {
    await page.goto(pathToFileURL("Lumina-V3-Review.html").href + "#B4");
    assert.match(await page.innerText("h2"), /^B4/);
    report.portable = 0;
    for (let i = 0; i < 13; i++) {
      await page.click('[data-k="' + i + '"]');
      for (let mode = 0; mode < 6; mode++) {
        await page.click('[data-m="' + mode + '"]');
        if (mode === 4) {
          await page.waitForFunction(
            () => document.querySelector("video").readyState >= 1,
          );
          assert.equal(
            await page.locator("video").evaluate((el) => el.duration),
            5,
          );
        } else {
          await page
            .locator("#pair img")
            .evaluateAll((images) =>
              Promise.all(images.map((el) => el.decode())),
            );
        }
        report.portable++;
      }
    }
  }
  assert.deepEqual(report.errors, []);
} finally {
  fs.writeFileSync("docs/v3/films.json", JSON.stringify(report, null, 2));
  await b.close();
}
