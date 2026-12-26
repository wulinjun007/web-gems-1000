// Zero-dependency preview server for the static export in out/.
// Usage: node scripts/serve.mjs [port] [directory]
// Serves the export under the base path it was built with (NEXT_PUBLIC_BASE_PATH from the
// environment or .env.local), the way GitHub Pages serves a project site.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const port = Number(process.argv[2] || process.env.PORT || 3000);
const directory = path.resolve(process.argv[3] || "out");
const envLine = (key) => {
  const file = path.resolve(".env.local");
  if (!existsSync(file)) return undefined;
  const line = readFileSync(file, "utf8").split("\n").find((l) => l.startsWith(`${key}=`));
  return line ? line.slice(key.length + 1).trim() : undefined;
};
const rawBase = process.env.NEXT_PUBLIC_BASE_PATH ?? envLine("NEXT_PUBLIC_BASE_PATH") ?? "";
const base = rawBase ? `/${rawBase.replace(/^\/+|\/+$/g, "")}` : "";
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8", ".webp": "image/webp", ".jpg": "image/jpeg",
  ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff",
};

if (!existsSync(directory)) {
  console.error(`Directory not found: ${directory}. Run \`npm run build\` first.`);
  process.exit(1);
}

createServer((request, response) => {
  const securityHeaders = {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
  };
  let pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  if (base) {
    if (pathname === base) {
      response.writeHead(301, { ...securityHeaders, Location: `${base}/` }).end();
      return;
    }
    if (pathname !== "/" && !pathname.startsWith(`${base}/`)) {
      response.writeHead(404, securityHeaders).end("Not found");
      return;
    }
    if (pathname === "/") {
      response.writeHead(302, { ...securityHeaders, Location: `${base}/` }).end();
      return;
    }
    pathname = pathname.slice(base.length) || "/";
  }
  let target = path.join(directory, pathname);
  if (!target.startsWith(directory)) {
    response.writeHead(403, securityHeaders).end("Forbidden");
    return;
  }
  // Match the static hosts: /blog serves blog.html unless blog/index.html exists.
  const hasIndex = existsSync(target) && statSync(target).isDirectory() && existsSync(path.join(target, "index.html"));
  if (!hasIndex && !path.extname(target) && existsSync(`${target}.html`)) target = `${target}.html`;
  if (existsSync(target) && statSync(target).isDirectory()) target = path.join(target, "index.html");
  if (!existsSync(target)) {
    // Static hosts answer with the site's own 404 page, with a 404 status.
    const notFound = path.join(directory, "404.html");
    response.writeHead(404, { ...securityHeaders, "Content-Type": existsSync(notFound) ? types[".html"] : "text/plain; charset=utf-8" });
    if (existsSync(notFound)) createReadStream(notFound).pipe(response);
    else response.end("Not found");
    return;
  }
  response.writeHead(200, { ...securityHeaders, "Content-Type": types[path.extname(target)] || "application/octet-stream" });
  createReadStream(target).pipe(response);
}).listen(port, () => {
  console.log(`Previewing ${directory} at http://localhost:${port}${base}/`);
});
