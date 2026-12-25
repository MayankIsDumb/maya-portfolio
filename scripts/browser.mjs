import { createRequire } from "node:module";
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";

export async function browser() {
  const require = createRequire(import.meta.url);
  const { chromium } = require(
    process.env.PORTFOLIO_PLAYWRIGHT || "playwright-core",
  );
  return chromium.launch({
    channel: process.env.CHROMIUM_CHANNEL || "chrome",
    headless: true,
    args: ["--mute-audio"],
  });
}

export async function preview(port = 0) {
  const root = resolve(".");
  const mime = {
    ".css": "text/css",
    ".js": "text/javascript",
    ".html": "text/html",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".mp4": "video/mp4",
  };
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      const pathname = decodeURIComponent(url.pathname);
      if (pathname.split("/").some((s) => s.startsWith("."))) throw Error();
      let file = resolve(
        root,
        "." + pathname + (pathname.endsWith("/") ? "index.html" : ""),
      );
      if (!file.startsWith(root + sep)) throw Error();
      const { size } = await stat(file);
      const type = mime[extname(file)] || "application/octet-stream";
      res.setHeader("Content-Type", type);
      const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      let start = 0,
        end = size - 1;
      if (range) {
        start = Number(range[1]);
        end = range[2] ? Math.min(end, Number(range[2])) : end;
        if (start > end) {
          res.writeHead(416);
          return res.end();
        }
        res.statusCode = 206;
        res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
      }
      res.setHeader("Content-Length", end - start + 1);
      if (req.method === "HEAD") return res.end();
      createReadStream(file, { start, end })
        .on("error", () => res.destroy())
        .pipe(res);
    } catch {
      if (!res.headersSent) res.writeHead(404);
      res.end();
    }
  });
  await new Promise((ok, fail) =>
    server.once("error", fail).listen(port, "127.0.0.1", ok),
  );
  return {
    origin: "http://127.0.0.1:" + server.address().port,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
