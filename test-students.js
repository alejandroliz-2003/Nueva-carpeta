const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const server = require("child_process").spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    PORT: "3120",
    STUDENT_PORT: "3121",
    DB_FILE: ":memory:",
    DEMO: "1",
    OPENAI_API_KEY: "",
  },
  windowsHide: true,
});
server.stderr.pipe(process.stderr);
(async () => {
  let browser;
  try {
    await require("node:events").once(server.stdout, "data");
    browser = await chromium.launch();
    const p = await browser.newPage({ viewport: { width: 375, height: 812 } }),
      t = await browser.newPage();
    for (let page of [p, t]) {
      page.setDefaultTimeout(4500);
      page.on("pageerror", (e) => console.error(e.message));
    }
    await t.goto("http://127.0.0.1:3120");
    await t.click("#publish");
    for (let k of ["title", "subject", "prompt"])
      await t.fill("[name=" + k + "]", "Demo " + k);
    await t.click("#edit .primary");
    await t.waitForSelector("dialog", { state: "hidden" });
    await p.goto("http://127.0.0.1:3121");
    async function login(user) {
      await p.fill("[name=user]", user);
      await p.fill("[name=password]", "aula123");
      await p.click("#access button");
      await p.waitForSelector("#tasks button");
    }
    await login("sofia");
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= 375));
    await p.click("#tasks article:first-child button");
    await p.fill("textarea", "Solo Sofia");
    await p.setInputFiles("[type=file]", "ejemplos/respuesta.pdf");
    await p.click("dialog .primary");
    await p.waitForSelector("#history article:first-child .pending");
    await t.reload();
    await t.click('button.row:has-text("Demo title")');
    await t.waitForSelector('a:text("respuesta.pdf")');
    await t.fill("[name=score]", "9");
    await t.fill("[name=feedback]", "Excelente prueba");
    await t.click("#edit .primary");
    await t.waitForSelector("dialog", { state: "hidden" });
    await p.reload();
    await p.waitForSelector('#history :text("Excelente prueba")');
    await p.click("#logout");
    await login("diego");
    assert(!(await p.innerText("#history")).includes("Excelente prueba"));
    assert.equal(
      (await p.request.get("http://127.0.0.1:3121/me")).status(),
      401,
    );
    console.log("OK alumnos");
  } finally {
    await browser?.close();
    server.kill();
  }
})();
