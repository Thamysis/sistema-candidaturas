import { copyFile, mkdir } from "node:fs/promises";

const root = new URL("./", import.meta.url);
const dist = new URL("dist/", root);
await mkdir(new URL("assets/", dist), { recursive: true });
for (const file of ["index.html", "app.js", "demo.js", "vagas-exemplo.js", "styles.css", "logo.svg", "assets/biblioteca.webp"]) {
  await copyFile(new URL(file, root), new URL(file, dist));
}
