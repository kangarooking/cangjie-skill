import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../dist/", import.meta.url));
const text = (path) => readFileSync(join(root, path), "utf8");
const base =
  process.env.GITHUB_ACTIONS && process.env.GITHUB_REPOSITORY
    ? "/" + process.env.GITHUB_REPOSITORY.split("/")[1]
    : "";
const registry = JSON.parse(text("registry.json"));
const routes = [
  "/",
  "/skills/",
  "/learn/",
  "/submit/",
  "/about/",
  "/faq/",
  ...registry.packs.map(({ slug }) => "/skills/" + slug + "/"),
];
const contacts = [
  ["personal", "联系我们", "wechat-personal-qr.jpg"],
  ["group", "交流群", "wecom-cangjie-group-qr.png"],
].map(([id, label, filename]) => {
  const original = readFileSync(new URL("../../assets/" + filename, import.meta.url));
  const path = "/contact/" + filename;
  assert.ok(readFileSync(join(root, path)).equals(original), filename + " differs from the README image");
  const version = createHash("sha256").update(original).digest("hex").slice(0, 12);
  return { id, label, href: base + path + "?v=" + version };
});
const htmlTag = (html, tag) =>
  Array.from(html.matchAll(new RegExp("<" + tag + "\\b[^>]*>", "g")), (m) => m[0]);
const sitemap = text("sitemap.xml");
for (const route of [...routes, "/404.html"]) {
  const html = text(route.endsWith("/") ? route + "index.html" : route);
  if (route !== "/404.html") {
    const url = "https://www.cangjie-skill.com" + route;
    assert.ok(sitemap.includes("<loc>" + url + "</loc>"), "Missing sitemap URL " + url);
    assert.ok(html.includes('rel="canonical" href="' + url + '"'), "Missing canonical on " + route);
  } else assert.match(html, /noindex/);
  assert.equal(htmlTag(html, "dialog").filter((tag) => tag.includes('id="contact-card"')).length, 1);
  const anchors = htmlTag(html, "a");
  for (const { id, label, href } of contacts) {
    const links = anchors.filter((tag) => tag.includes('data-contact="' + id + '"'));
    assert.ok(
      links.length >= 2 && links.every((tag) => tag.includes('href="' + href + '"')),
      route + " missing " + label,
    );
    const section = html.split('data-card="' + id + '"')[1]?.split("</section>")[0] ?? "";
    assert.ok(
      section.includes('src="' + href + '"') && section.includes('href="' + href + '"'),
      route + " mismatched " + label + " QR",
    );
  }
}
for (const file of ["llms.txt", "llms-full.txt", "robots.txt", "install/cangjie-skill.md"])
  assert.ok(text(file).trim());
console.log("Verified", routes.length, "public pages, 404 page, discovery files and both contact codes.");
