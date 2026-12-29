import { readdirSync } from "node:fs";
import { readFileSync as read, writeFileSync as write } from "node:fs";
import { resolve, dirname } from "node:path";
const html = read("dist/index.html", "utf8");
const embedded = html
  .replace(
    /<script type="module" crossorigin src="([^"]+)"><\/script>/,
    (_, file) => {
      const js = read(resolve("dist", file), "utf8");
      return (
        '<script type="module">' +
        js.replaceAll(/<\/script/gi, "<\\/script") +
        "</script>"
      );
    },
  )
  .replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/, (_, file) => {
    const path = resolve("dist", file);
    return (
      "<style>" +
      read(path, "utf8").replace(/url\(([^)]+)\)/g, (_, url) => {
        if (url.startsWith("data:")) return "url(" + url + ")";
        let mime = url.endsWith(".woff2") ? "font/woff2" : "image/webp";
        return (
          "url(data:" +
          mime +
          ";base64," +
          read(
            resolve(dirname(path), url.replaceAll('"', "").replaceAll("'", "")),
          ).toString("base64") +
          ")"
        );
      }) +
      "</style>"
    );
  });
const notices = readdirSync("dist/licenses")
  .map((f) => read("dist/licenses/" + f, "utf8"))
  .join("\n");
write(
  "dist/Wild-Frontier.html",
  embedded + "<!--" + notices.replaceAll("--", "—") + "-->",
);
