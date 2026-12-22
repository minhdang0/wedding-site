import { readFileSync, writeFileSync } from "node:fs";
const file = (name) => new URL("./assets/data/" + name, import.meta.url);
const data = JSON.parse(readFileSync(file("wedding.json"), "utf8"));
writeFileSync(
  file("local.js"),
  "window.localWedding = " +
    JSON.stringify(data, null, 2) +
    ";\nwindow.localWishes = " +
    JSON.stringify(JSON.parse(readFileSync(file("wish.json"), "utf8"))) +
    ";\n",
);
