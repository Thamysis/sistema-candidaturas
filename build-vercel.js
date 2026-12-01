import { copyFile, mkdir } from "node:fs/promises";

const site = new URL("./dist/site/", import.meta.url);
await mkdir(site, { recursive: true });
for (const file of ["index.html", "app.js", "styles.css", "logo.svg"]) {
  await copyFile(new URL(file, import.meta.url), new URL(file, site));
}
