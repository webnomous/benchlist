import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const base = dirname(fileURLToPath(import.meta.url));
const load = (f, enc = "utf8") => readFile(resolve(base, f), enc);
const fonts = [
  ["Public Sans", "@fontsource-variable/public-sans", "public-sans-latin-wght-normal", "100 900"],
  ["Fraunces", "@fontsource-variable/fraunces", "fraunces-latin-wght-normal", "100 900"],
  ["Plex", "@fontsource/ibm-plex-mono", "ibm-plex-mono-latin-500-normal", "500"],
];

export async function page() {
  const result = await build({
    absWorkingDir: base,
    entryPoints: ["src/main.jsx"],
    bundle: true,
    metafile: true,
    plugins: [
      {
        name: "offline-zod",
        setup(builder) {
          // jitless alone still ships the compiler. Omit it from the portable HTML.
          builder.onResolve({ filter: /^\.\/doc\.js$/ }, ({ importer }) => {
            if (/[\\/]zod[\\/]v4[\\/]core[\\/]/.test(importer)) {
              return { path: fileURLToPath(new URL("./src/offline-zod.mjs", import.meta.url)) };
            }
          });
        },
      },
    ],
    minify: true,
    write: false,
    platform: "browser",
    format: "iife",
    target: ["es2022"],
    jsx: "automatic",
    legalComments: "inline",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const inputs = Object.keys(result.metafile.inputs);
  if (!inputs.includes("src/offline-zod.mjs") || inputs.some(p => p.endsWith("/zod/v4/core/doc.js"))) {
    throw new Error("Check the Zod compiler path before publishing this build.");
  }
  let faces = "";
  for (const [family, pkg, name, weight] of fonts) {
    const b = await load("node_modules/" + pkg + "/files/" + name + ".woff2", "base64");
    faces +=
      "@font-face{font-family:'" +
      family +
      "';font-style:normal;font-weight:" +
      weight +
      ";font-display:swap;src:url(data:font/woff2;base64," +
      b +
      ") format('woff2')}\n";
  }
  let licenses = await load("LICENSE");
  for (const name of [
    "react",
    "react-dom",
    "scheduler",
    "zod",
    "@openuidev/react-lang",
    "@openuidev/lang-core",
    "@openuidev/devtools",
    "@openuidev/observability",
    ...fonts.map((f) => f[1]),
  ]) {
    licenses += "\n\n" + name + "\n" + (await load("node_modules/" + name + "/LICENSE"));
  }
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta name="referrer" content="no-referrer"><meta name="color-scheme" content="light"><meta name="theme-color" content="#f8f7f2">' +
    '<title>Benchlist · Compare used Macs</title><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 fill=%22%23fc5626%22 rx=%226%22/%3E%3Ctext x=%227%22 y=%2225%22 font-size=%2225%22 fill=%22white%22%3EB%3C/text%3E%3C/svg%3E">' +
    "<style>" +
    faces +
    (await load("src/layout.css")) +
    "</style></head>" +
    '<body><div id="root"></div><noscript>Enable JavaScript to compare two listings locally.</noscript><script>' +
    result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script") +
    "</script>" +
    "\n<!--\nThird-party notices and license\n" +
    licenses.replaceAll("-->", "-- >") +
    "\n--></body></html>\n"
  );
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const html = await page();
  await mkdir(resolve(base, "dist"), { recursive: true });
  await writeFile(resolve(base, "dist/index.html"), html);
  console.log("Wrote dist/index.html (" + Buffer.byteLength(html) + " bytes)");
  if (process.argv.includes("--serve")) {
    const { serve } = await import("./scripts/serve.mjs");
    await serve(html);
  }
}
