const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const puppeteer = require("puppeteer");

const site = path.resolve(__dirname, "../dist/site");
const basePath = "/comeback-blueprint/";
const checks = [];
const check = (name, value) => {
  assert.ok(value, name);
  checks.push(name);
};

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml"
};

(async () => {
  const html = fs.readFileSync(path.join(site, "index.html"), "utf8");
  const standalone = fs.readFileSync(path.resolve(__dirname, "../dist/ComebackBlueprint.html"), "utf8");
  const manifest = JSON.parse(fs.readFileSync(path.join(site, "manifest.webmanifest"), "utf8"));
  check("hosted HTML links manifest and registration script", html.includes('rel="manifest"') && html.includes('src="./pwa.js"'));
  check("standalone file has no hosted-PWA dependency", !standalone.includes('src="./pwa.js"') && !standalone.includes('rel="manifest"'));
  check("manifest is standalone and path-relative", manifest.display === "standalone" && manifest.start_url === "./" && manifest.scope === "./");
  check("manifest icon exists", fs.existsSync(path.join(site, manifest.icons[0].src.replace("./", ""))));

  const server = http.createServer((request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (!url.pathname.startsWith(basePath)) {
      response.writeHead(404).end();
      return;
    }
    const relative = decodeURIComponent(url.pathname.slice(basePath.length)) || "index.html";
    const filename = path.resolve(site, relative);
    if (!filename.startsWith(site + path.sep) && filename !== path.join(site, "index.html")) {
      response.writeHead(403).end();
      return;
    }
    fs.readFile(filename, (error, body) => {
      if (error) {
        response.writeHead(404).end();
        return;
      }
      response.writeHead(200, { "content-type": types[path.extname(filename)] || "application/octet-stream" });
      response.end(body);
    });
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));

  let browser;
  try {
    browser = await puppeteer.launch({ headless: "new", args: ["--no-sandbox", "--disable-setuid-sandbox"] });
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on("request", request => {
      if (request.url().startsWith("http://127.0.0.1:")) request.continue();
      else request.respond({ status: 200, contentType: "text/css", body: "" });
    });
    const address = `http://127.0.0.1:${server.address().port}${basePath}`;
    await page.goto(address, { waitUntil: "load" });
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      return true;
    });
    await page.reload({ waitUntil: "load" });
    const controlled = await page.evaluate(() => ({
      worker: !!navigator.serviceWorker.controller,
      scope: navigator.serviceWorker.controller?.scriptURL.includes("/comeback-blueprint/sw.js"),
      app: typeof DB === "object" && typeof switchView === "function"
    }));
    check("service worker controls project-subpath app", controlled.worker && controlled.scope && controlled.app);

    await page.setOfflineMode(true);
    await page.reload({ waitUntil: "load", timeout: 15000 });
    check("cached app boots offline", await page.evaluate(() => typeof DB === "object" && document.title.includes("Comeback Blueprint")));
    await page.evaluate(() => switchView("lift"));
    check("core app view works offline", (await page.evaluate(() => document.body.innerText)).includes("Pure muscle block"));
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }

  console.log("PWA ALL PASS");
  console.log(`PWA RESULT: ${checks.length}/${checks.length}`);
})().catch(error => {
  console.error("PWA FAIL:", error.stack || error.message);
  process.exitCode = 1;
});
