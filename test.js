const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const server = require("child_process").spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    PORT: "3109",
    DB_FILE: ":memory:",
    OPENAI_API_KEY: "",
    DEMO: "1",
  },
  windowsHide: true,
});
server.stderr.pipe(process.stderr);
(async () => {
  let browser;
  try {
    await require("node:events").once(server.stdout, "data");
    browser = await chromium.launch();
    let p = await browser.newPage({ viewport: { width: 1370, height: 960 } });
    p.setDefaultTimeout(3500);
    p.on("pageerror", (e) => console.log(e.message));
    await p.goto("http://127.0.0.1:3109");
    await p.waitForSelector("button.row");
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: "check.png" });
    await p.click("#prompts button");
    await p.waitForSelector('.reply:text("Revisaste")');
    await p.click("#add");
    for (let k of ["name", "grp", "title", "subject", "rubric", "body"])
      await p.fill("[name=" + k + "]", "Prueba " + k);
    await p.click("dialog .primary");
    await p.waitForSelector("[name=score]");
    await p.fill("[name=score]", "8.5");
    await p.fill("[name=feedback]", "Listo");
    await p.click("dialog .primary");
    await p.waitForSelector("dialog", { state: "hidden" });
    await p.reload();
    await p.click("#tabs button:last-child");
    await p.click('button.row:has-text("Prueba name")');
    assert.equal(await p.inputValue("[name=feedback]"), "Listo");
    await p.keyboard.press("Escape");
    await p.setViewportSize({ width: 375, height: 812 });
    await p.click("nav button:last-child");
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= 375));
    await p.click("#search");
    await p.fill("input[type=search]", "Prueba name");
    assert.equal(await p.locator("button.row").count(), 1);
    console.log("OK");
  } finally {
    await browser?.close();
    server.kill();
  }
})();
