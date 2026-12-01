import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";

const source = (name) => new URL(name, import.meta.url);
const dist = (name = "") => new URL(`dist/${name}`, import.meta.url);

await mkdir(dist("assets"), { recursive: true });
const html = (await readFile(source("index.html"), "utf8"))
  .replace("<html ", "<html data-demo ")
  .replaceAll(/(href|src)="\/(?=[a-z])/g, '$1="./')
  .replace('<script src="./app.js" defer>', '<script src="./demo.js" defer></script><script src="./app.js" defer>');
await writeFile(dist("index.html"), html);
for (const file of ["app.js", "demo.js", "styles.css", "logo.svg", "assets/equipe.webp"]) {
  await copyFile(source(file), dist(file));
}
