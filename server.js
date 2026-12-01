import http from "node:http";
import { readFile } from "node:fs/promises";

const types = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/demo.js", ["demo.js", "text/javascript; charset=utf-8"]],
  ["/vagas-exemplo.js", ["vagas-exemplo.js", "text/javascript; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/logo.svg", ["logo.svg", "image/svg+xml"]],
  ["/assets/biblioteca.webp", ["assets/biblioteca.webp", "image/webp"]],
]);

const port = Number(process.env.PORT || 3000);
const server = http.createServer(async (request, response) => {
  if (!["GET", "HEAD"].includes(request.method)) {
    return response.writeHead(405, { Allow: "GET, HEAD" }).end();
  }
  const pathname = new URL(request.url, "http://localhost").pathname;
  const item = types.get(pathname);
  if (!item) return response.writeHead(404).end();
  const [file, type] = item;
  try {
    const content = await readFile(new URL(`./dist/${file}`, import.meta.url));
    return response.writeHead(200, { "Content-Type": type, "X-Content-Type-Options": "nosniff" })
      .end(request.method === "GET" ? content : undefined);
  } catch (error) {
    return response.writeHead(error.code === "ENOENT" ? 404 : 500).end();
  }
});
server.listen(port, "127.0.0.1", () => console.log(`LunoJob em http://localhost:${port}/`));
