import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const read = (path) => readFileSync("dist/" + path, "utf8");
function uri(path) {
  const type = path.split(".").pop();
  return (
    "data:" +
    (type.startsWith("woff") ? "font" : "image") +
    "/" +
    type +
    ";base64," +
    readFileSync("dist/" + path).toString("base64")
  );
}
const artwork = {};
for (const file of readdirSync("public", { recursive: true }))
  if (/\.(png|webp)$/.test(file)) artwork[file] = uri(file);
const html = read("index.html")
  .replace(
    /<script .*?src="\/(.*?)"><\/script>/,
    (_, src) =>
      '<script type="module">window.artwork=' +
      JSON.stringify(artwork) +
      ";" +
      read(src) +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet".*?href="\/(.*?)">/,
    (_, src) =>
      "<style>" +
      read(src).replace(
        /url\(\/(.*?)\)/g,
        (_, path) => "url(" + uri(path) + ")",
      ) +
      "</style>",
  );
const notices = readdirSync("dist/licenses")
  .map((file) => read("licenses/" + file))
  .join("\n");
writeFileSync("Quiet Critters.html", html + "\n<!--\n" + notices + "\n-->\n");
