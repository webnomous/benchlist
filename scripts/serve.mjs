import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

function startModel() {
  if (!process.env.BENCHLIST_MODEL) return null;
  const worker = spawn(
    process.env.BENCHLIST_PYTHON || "python3",
    ["-u", fileURLToPath(new URL("local_model.py", import.meta.url))],
    { stdio: ["pipe", "pipe", "inherit"] },
  );
  const model = { ready: false, loading: true, response: null };
  function finish(ok) {
    if (model.response) {
      if (!ok && !model.response.headersSent) model.response.statusCode = 503;
      model.response.end();
      model.response = null;
    }
  }
  function done() {
    model.loading = false;
    model.ready = false;
    finish(false);
  }
  process.on("exit", () => worker.kill());
  worker.on("exit", done);
  worker.on("error", done);
  worker.stdin.on("error", done);
  const reader = createInterface({ input: worker.stdout });
  reader.on("line", (line) => {
    try {
      const part = JSON.parse(line);
      if (part.ready) {
        model.loading = false;
        model.ready = true;
        console.log("Local model ready");
      } else if (part.error || part.done) finish(Boolean(part.done));
      else if (part.chunk) model.response?.write(part.chunk);
    } catch {
      finish(false);
    }
  });
  model.run = (brief, res) => {
    if (!model.ready || model.response) return res.writeHead(503).end();
    model.response = res;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    worker.stdin.write(JSON.stringify({ brief }) + "\n");
  };
  model.close = () => worker.kill();
  return model;
}

export async function serve(html, { port = 4176 } = {}) {
  const origin = "http://127.0.0.1:" + port;
  const model = startModel();
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    if (req.headers.host !== "127.0.0.1:" + port) return res.writeHead(403).end();
    if (req.method === "GET" && req.url === "/")
      return res
        .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
        .end(typeof html === "function" ? await html() : html);
    if (req.method === "GET" && req.url === "/capabilities")
      return res
        .writeHead(200, { "Content-Type": "application/json" })
        .end(JSON.stringify({ model: !!model?.ready, loading: !!model?.loading }));
    if (req.method !== "POST" || req.headers.origin !== origin) return res.writeHead(403).end();
    if (req.url !== "/brief" || !model?.ready) return res.writeHead(404).end();
    if (req.headers["content-type"] !== "application/json") return res.writeHead(415).end();
    try {
      req.setEncoding("utf8");
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 2048) return res.writeHead(413).end();
      }
      const { brief } = JSON.parse(raw);
      if (
        typeof brief !== "string" ||
        brief.trim().length < 1 ||
        brief.length > 240 ||
        brief.includes("<|")
      )
        return res.writeHead(400).end();
      model.run(brief, res);
    } catch {
      res.writeHead(400).end();
    }
  });
  server.on("close", () => model?.close());
  server.listen(port, "127.0.0.1", () => console.log("Benchlist is available at " + origin));
  return server;
}
