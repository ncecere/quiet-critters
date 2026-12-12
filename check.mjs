import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { worlds } from "./worlds.js";
import { statSync } from "node:fs";
import sharp from "sharp";
assert.ok(statSync("Quiet Critters.html").size < 16 * 1024 * 1024);
for (const w of worlds) {
  for (const id of [...w.ids, w.secret]) {
    const { width, height } = await sharp(
      "public/friends/" + id + ".webp",
    ).metadata();
    assert.equal(width, 9 * height);
  }
}
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
  ],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err));
  page.setDefaultTimeout(6000);
  await page.goto(process.argv[2] || pathToFileURL("Quiet Critters.html").href);
  await page.evaluate(() =>
    localStorage.setItem(
      "quiet-critters",
      JSON.stringify({ found: [6, 3], theme: 1 }),
    ),
  );
  await page.reload();
  await page.click("#collection");
  assert.equal(await page.locator(".grid .card").count(), 3);
  await page.click("#close");
  for (const [i, w] of worlds.entries()) {
    await page.emulateMedia({
      reducedMotion: i % 2 ? "reduce" : "no-preference",
    });
    await page.click("#theme");
    await page.locator(".choice").nth(i).click();
    await page.locator("#crew").evaluate((img) => img.decode());
    if (i === 0) {
      await page.click("#settings");
      await page.uncheck("#motion");
      assert.ok(await page.locator("#sky b").first().isHidden());
      await page.check("#motion");
      await page.uncheck("#atmosphere");
      await page.click("#done");
    }
    for (let j = 0; j < 3; j++)
      await page.locator("#mascot").dispatchEvent("click");
    assert.ok(await page.locator("#mascot.secret .sprite").isVisible());
    if (i === 0) {
      assert.ok(await page.locator("#sky b").first().isHidden());
      assert.ok(await page.locator(".visitor").isVisible());
      await page.click("#settings");
      await page.check("#atmosphere");
      await page.click("#done");
    }
    assert.equal(await page.locator("#sky b").first().isVisible(), i % 2 === 0);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click("#preview");
    await page.click("#pause");
    assert.ok(await page.isDisabled("#next"));
    await page.click("#pause");
    await page.evaluate(() => {
      for (let n = 0; n < 17; n++) document.querySelector("#next").click();
    });
    assert.equal(await page.locator(".friend").count(), 19);
    assert.ok(await page.locator("#progress").isHidden());
    assert.equal(await page.locator('[role="progressbar"]').count(), 0);
    await page.waitForTimeout(1800);
    await page.click("#theme");
    assert.ok(
      !(await page.locator("article").innerText()).includes(
        "starts a new round",
      ),
    );
    await page.click("#close");
    for (const [width, height] of [
      [390, 844],
      [1024, 768],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => {
        const c = document.querySelector("#habitat");
        if (c.width !== innerWidth || c.height !== innerHeight) return false;
        const data = c
          .getContext("2d")
          .getImageData(0, 0, c.width, c.height).data;
        return data.some((val, i) => i % 4 === 3 && val > 150);
      });
    }
    await page.click("#end");
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.click("#collection");
  assert.equal(await page.locator(".card").count(), 0);
  await page.click("#close");
  await page.click("#settings");
  await page.check("#motion");
  await page.selectOption("#length", "6");
  await page.selectOption("#interval", "5");
  await page.fill("#goal", "95");
  await page.click("#done");
  await page.evaluate(() => {
    window.level = 0;
    AnalyserNode.prototype.getFloatTimeDomainData = function (samples) {
      samples.fill(window.level);
    };
  });
  await page.click("#start");
  await page.waitForSelector('#progress h2:text("Waiting for our first friend")');

  await page.click("#pause");
  await page.waitForSelector('#pause:text("Resume")');
  await page.click("#pause");
  await page.waitForSelector(".friend", { state: "attached", timeout: 5200 });
  assert.ok(await page.locator("#progress").isHidden());
  await page.evaluate(() => (window.level = 1));
  await page.waitForTimeout(800);
  await page.evaluate(() => (window.level = 0));
  await page.waitForTimeout(700);
  assert.ok(await page.locator("#progress").isHidden());
  await page.waitForSelector("#friends .friend:nth-child(7)", {
    state: "attached",
    timeout: 47000,
  });
  await page.evaluate(() => (window.level = 1));
  await page.waitForSelector('#progress h2:text("Let’s use quiet voices")');
  await page.waitForSelector('#pause:text("Restart")', { timeout: 11000 });
  await page.evaluate(() => (window.level = 0));
  await page.waitForTimeout(2400);
  assert.equal(await page.locator(".friend").count(), 0);
  assert.ok(
    await page.evaluate(() => {
      const c = document.querySelector("#habitat");
      return !c
        .getContext("2d")
        .getImageData(0, 0, c.width, c.height)
        .data.some(Boolean);
    }),
  );
  await page.click("#pause");
  await page.waitForSelector('#progress h2:text("Waiting for our first friend")');
  await page.waitForSelector('#pause:text("Pause")');
  await page.click("#end");
  await page.reload();
  await page.click("#collection");
  assert.equal(await page.locator(".grid .card").count(), 6);
  await page.click(".bonus");
  assert.equal(await page.locator("#heading").innerText(), "Galaxy unicorn");
  await page.click("#back");
  assert.equal(await page.locator("#theme span").innerText(), "Outer Space");
  assert.deepEqual(errors, []);
  console.log(
    "All scenes, preview, reduced motion, layouts, legacy saves, microphone round, replay and secret guest passed",
  );
} finally {
  await browser.close();
}
