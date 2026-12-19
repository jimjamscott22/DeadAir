const fs = require("fs");
const bundle = require("esbuild").buildSync({
  entryPoints: ["game.js"],
  bundle: true,
  minify: true,
  write: false,
  legalComments: "inline",
}).outputFiles[0].text;
fs.mkdirSync("dist", { recursive: true });
const html = fs
  .readFileSync("menu.html", "utf8")
  .replace(
    /FILE\((.*?)\)/g,
    (_, file) =>
      "data:" +
      (file.endsWith("png") ? "image/png" : "font/woff2") +
      ";base64," +
      fs.readFileSync(file).toString("base64"),
  )
  .replace("/*game*/", () => bundle);
const credits = ["three", "@fontsource/anton", "@fontsource/space-mono"]
  .map((name) => fs.readFileSync("node_modules/" + name + "/LICENSE", "utf8"))
  .join("\n");
fs.writeFileSync("dist/index.html", html + "<!--" + credits + "-->");
