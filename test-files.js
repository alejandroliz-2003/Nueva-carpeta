const fs = require("node:fs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const live = process.argv.includes("--live");
if (live && !process.env.OPENAI_API_KEY) throw Error("Falta clave");
const server = require("child_process").spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    PORT: "3112",
    DB_FILE: ":memory:",
    DEMO: "0",
    OPENAI_API_KEY: live ? process.env.OPENAI_API_KEY : "",
  },
  windowsHide: true,
});
server.stderr.pipe(process.stderr);
(async () => {
  let browser;
  try {
    await require("node:events").once(server.stdout, "data");
    browser = await chromium.launch();
    let p = await browser.newPage(),
      doc = await browser.newPage({ viewport: { width: 600, height: 200 } });
    p.setDefaultTimeout(6000);
    await doc.setContent("<h1>Ejercicio: 2 + 3</h1><p>Resultado: 5</p>");
    let pdf = await doc.pdf({ width: "600px", height: "200px" }),
      png = await doc.screenshot();
    await doc.setContent(
      "<h2>Criterios de suma</h2>Resultado correcto de 2 + 3: 6 puntos. Explicar el procedimiento paso a paso: 4 puntos. Si falta una parte dale cero en ese criterio.",
    );
    if (process.argv.includes("--samples")) {
      fs.mkdirSync("ejemplos", { recursive: true });
      fs.writeFileSync(
        "ejemplos/criterios.pdf",
        await doc.pdf({ width: "700px", height: "240px" }),
      );
      fs.writeFileSync("ejemplos/respuesta.pdf", pdf);
      fs.writeFileSync("ejemplos/respuesta.png", png);
      fs.writeFileSync("ejemplos/respuesta.txt", "Resultado de 2 + 3: 5");
    }
    await p.goto("http://127.0.0.1:3112");
    p.on("dialog", async (d) => {
      console.log(d.message());
      await d.dismiss();
    });
    await p.click("#library");
    await p.fill("[name=label]", "Suma");
    await p.setInputFiles("[type=file]", {
      name: "criterios.pdf",
      mimeType: "application/pdf",
      buffer: await doc.pdf({ width: "700px", height: "240px" }),
    });
    await p.click("#edit .primary");
    await p.waitForSelector("#edit a");
    await p.keyboard.press("Escape");
    for (let [name, mimeType, buffer] of [
      ["a.txt", "text/plain", Buffer.from("Resultado de 2 + 3: 5")],
      ["a.png", "image/png", png],
      ["a.pdf", "application/pdf", pdf],
    ]) {
      await p.click("#add");
      for (let k of ["name", "grp", "title", "subject"])
        await p.fill("[name=" + k + "]", k + " prueba");
      await p.selectOption("[name=rubricId]", "1");
      await p.setInputFiles("[type=file]", { name, mimeType, buffer });
      await p.click("#edit .primary");
      await p.waitForSelector("#grade");
      assert.equal(await p.locator("#edit a").count(), 2);
      if (live) {
        await p.click("#grade");
        await p.waitForFunction(
          () => !document.querySelector("#grade").disabled,
          null,
          { timeout: 100000 },
        );
        console.log(name, await p.innerText("#output"));
        await p.click("#output button");
        assert.equal(await p.inputValue("[name=score]"), "6");
        await p.click("#edit .primary");
        await p.waitForSelector("dialog", { state: "hidden" });
      } else await p.keyboard.press("Escape");
    }
    console.log("OK");
  } finally {
    await browser?.close();
    server.kill();
  }
})();
