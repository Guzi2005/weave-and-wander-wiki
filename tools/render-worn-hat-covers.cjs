// Run against a local Wiki server with Playwright available on NODE_PATH.
const { chromium } = require("@playwright/test");
const fs = require("fs"),
  path = require("path");
(async () => {
  const b = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage();
    await p.route("**/hat-capture", (r) =>
      r.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
    );
    await p.goto(
      new URL("/hat-capture", process.env.WIKI_URL || "http://127.0.0.1:4327")
        .href,
    );
    const images = await p.evaluate(async () => {
      const T = await import("/vendor/three/build/three.module.js"),
        { GLTFLoader } = await import(
          "/vendor/three/addons/loaders/GLTFLoader.js"
        );
      const fetchPart = async (name) =>
        fetch("/experience/papercut/pleated-avatar/" + name);
      const m = await (await fetchPart("manifest.json")).json(),
        buf = new Float32Array(
          await (await fetchPart("frames.bin")).arrayBuffer(),
        ),
        pos = buf.subarray(
          m.actions.stand.frames[0].offset,
          m.actions.stand.frames[0].offset + m.vertexCount * 3,
        ),
        geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.BufferAttribute(pos, 3));
      const col = new Float32Array(
        m.colors.map(
          (v) =>
            T.ColorManagement.toWorkingColorSpace(
              new T.Color(v, v, v),
              T.SRGBColorSpace,
            ).r,
        ),
      );
      geo.setAttribute("color", new T.BufferAttribute(col, 3));
      geo.setIndex(m.indices);
      const avatar = new T.Mesh(
        geo,
        new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
      );
      const scene = new T.Scene(),
        cam = new T.OrthographicCamera(-0.925, 0.925, 0.87, -0.87, 0.01, 20),
        ren = new T.WebGLRenderer({
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
        });
      ren.setSize(510, 480);
      scene.add(avatar);
      scene.add(new T.HemisphereLight(0xfff9ef, 0xbac5c4, 2.0));
      const key = new T.DirectionalLight(0xffffff, 2);
      key.position.set(-2, 4, 4);
      scene.add(key);
      const items = [
        ["yi_adu_hat", "yi-adu-hat", 0, 0.995, 0, 2.412, 0.010, false],
        ["yi_liberation_cap_plain", "yi-liberation-cap-plain", 0.392, 0.99, 0, 2.412, 0.012, false],
        ["beret", "beret", 0.44, 0.975, -0.06, 2.415, 0.012, false],
        ["doctorate", "doctorate", 0.44, 0.985, 0, 2.42, 0.014, true],
      ];
      const basePos = pos.slice();
      const out = {};
      for (const [file, slug, base, scale, px, py, pz, tuckCrown] of items) {
        for (let i = 0; i < basePos.length; i += 3) {
          let x = basePos[i], y = basePos[i + 1], z = basePos[i + 2];
          if (tuckCrown && y > 2.49) {
            y -= 0.68 * (y - 2.49);
          }
          geo.attributes.position.setXYZ(i / 3, x, y, z);
        }
        geo.attributes.position.needsUpdate = true;
        const hat = (
          await new GLTFLoader().loadAsync("/assets/models/" + file + ".glb")
        ).scene;
        hat.scale.setScalar(scale);
        hat.position.set(px, py - base * scale, pz);
        scene.add(hat);
        cam.position.set(1.7, 3.16, 4.3);
        cam.lookAt(0, 2.3, 0);
        ren.render(scene, cam);
        out[slug] = ren.domElement.toDataURL("image/webp", 0.96).split(",")[1];
        scene.remove(hat);
      }
      const row = document.createElement("canvas");
      row.width = 1420;
      row.height = 352;
      const ctx = row.getContext("2d");
      for (const [index, [, slug]] of items.entries()) {
        const image = new Image();
        image.src = "data:image/webp;base64," + out[slug];
        await image.decode();
        ctx.drawImage(image, index * 355, 0, 374, 352);
      }
      out["hats-family"] = row.toDataURL("image/webp", 0.95).split(",")[1];
      return out;
    });
    for (const [name, data] of Object.entries(images))
      fs.writeFileSync(
        path.join(__dirname, "../public/assets/node-styles", name + ".webp"),
        Buffer.from(data, "base64"),
      );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
