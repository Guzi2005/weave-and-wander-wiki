// Run from the Wiki root with the local server running and playwright-core on NODE_PATH.
const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    const fs = require("node:fs"),
      dir = "public/assets/node-styles/",
      input = {};
    const page = await b.newPage({
      viewport: { width: 1320, height: 980 },
      bypassCSP: true,
    });
    page.on("pageerror", (e) => console.log(e.stack));
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 160));
    });
    for (const id of ["yuden", "chaobu", "buryat-tassel"]) {
      await page.goto(
        (process.env.WIKI_URL || "http://127.0.0.1:4318") +
          "/#/asset/node-" +
          id,
      );
      await page
        .waitForSelector("[data-bur-stage][data-ready]", { timeout: 12000 })
        .catch(async (e) => {
          console.log((await page.locator("body").innerText()).slice(0, 450));
          throw e;
        });
      await page.waitForTimeout(700);
      if (id === "chaobu") await page.locator("[data-pair]").uncheck();
      await page.addStyleTag({
        content:
          "body *{visibility:hidden!important} [data-bur-stage],[data-bur-stage] canvas{visibility:visible!important;position:fixed!important;inset:0!important;width:720px!important;height:720px!important;background:transparent!important;z-index:99999!important} html,body{background:transparent!important}",
      });
      await page.waitForTimeout(700);
      const png = await page.screenshot({
        clip: { x: 0, y: 0, width: 720, height: 720 },
        omitBackground: true,
      });
      input[id] = "data:image/png;base64," + png.toString("base64");
      await page.reload();
    }
    for (const id of [
      "yi-adu-hat",
      "yi-liberation-cap-plain",
      "beret",
      "doctorate",
      "qipao",
      "aoqun",
    ]) {
      input[id] =
        "data:image/webp;base64," +
        fs.readFileSync(dir + id + ".webp").toString("base64");
    }
    const result = await page.evaluate(async (input) => {
      let out = {},
        imgs = {};
      const c = document.createElement("canvas"),
        ctx = c.getContext("2d");
      function save(id) {
        out[id] = c.toDataURL("image/webp", 0.96).split(",")[1];
      }
      for (const [id, src] of Object.entries(input)) {
        const img = (imgs[id] = new Image());
        img.src = src;
        await img.decode();
        if (src.startsWith("data:image/png")) {
          c.width = c.height = 720;
          ctx.drawImage(img, 0, 0);
          save(id);
        }
      }
      function row(name, ids) {
        c.width = 1420;
        c.height = 352;
        const w = 1420 / ids.length;
        ids.forEach((id, i) => {
          let a = imgs[id];
          ctx.save();
          ctx.beginPath();
          ctx.rect(w * i, 0, w, 352);
          ctx.clip();
          const h = id === "chaobu" ? 406 : 352;
          const width = h * a.width / a.height;
          ctx.drawImage(a, w * (i + 0.5) - width / 2, 352 - h, width, h);
          ctx.restore();
        });
        save(name);
      }
      row("hats-family", [
        "yi-adu-hat",
        "yi-liberation-cap-plain",
        "yuden",
        "buryat-tassel",
        "beret",
        "doctorate",
      ]);
      row("garment-patterns-family", ["qipao", "aoqun", "chaobu"]);
      return out;
    }, input);
    for (const [id, d] of Object.entries(result))
      fs.writeFileSync(dir + id + ".webp", Buffer.from(d, "base64"));
  } finally {
    await b.close();
  }
})();
