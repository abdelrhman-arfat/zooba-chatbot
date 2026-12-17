import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 4100);
const AGENT_ORIGIN = (process.env.AGENT_ORIGIN ?? "http://localhost:3000").replace(/\/+$/, "");

const template = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const partnerProgramPath = path.join(__dirname, "..", "partner-program.html");

const WIDGET_SCRIPT = `
    <script
      src="__AGENT_ORIGIN__/agent.js"
      data-api-key="zb_pub_288000d279a67ed16d9e032132a5d721f449f212acad7dbd36b46b7b70619f28"
      data-position="bottom-right"
      async
    ></script>`;

const server = http.createServer((req, res) => {
  const urlPath = (req.url ?? "/").split("?")[0];

  if (urlPath === "/" || urlPath === "/index.html") {
    const html = template.replaceAll("__AGENT_ORIGIN__", AGENT_ORIGIN);
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
    return;
  }

  if (urlPath === "/partner-program" || urlPath === "/partner-program.html") {
    if (!fs.existsSync(partnerProgramPath)) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("partner-program.html not found");
      return;
    }
    const raw = fs.readFileSync(partnerProgramPath, "utf8");
    const scriptTag = WIDGET_SCRIPT.replaceAll("__AGENT_ORIGIN__", AGENT_ORIGIN);
    const html = raw.includes("</body>")
      ? raw.replace("</body>", `${scriptTag}\n</body>`)
      : `${raw}\n${scriptTag}`;
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Widget test app running at http://127.0.0.1:${PORT}`);
  console.log(`Partner program page: http://127.0.0.1:${PORT}/partner-program.html`);
  console.log(`Loading agent.js from ${AGENT_ORIGIN}/agent.js`);
});
