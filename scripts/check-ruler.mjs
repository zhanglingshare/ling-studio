import fs from "node:fs";

const rootHtml = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const cityHtml = fs.readFileSync(new URL("../v3.2/index.html", import.meta.url), "utf8");
const rulerJs = fs.readFileSync(new URL("../v3.2/ruler.js", import.meta.url), "utf8");

const sentences = [
  "不替人思考，而是拓展人的思考边界。",
  "不替人判断，而是改善人的判断条件。",
  "不迎合人的认知，而是持续发现和矫正认知偏差。",
  "不依附任何AI，而是让所有AI为人的认知服务。",
  "不只是记录已经发生的世界，而是帮助人提前看见正在形成的世界。",
];

const failures = [];
const fail = (message) => failures.push(message);

if (!rootHtml.includes('location.replace("./v3.2/")')) {
  fail("root index.html no longer redirects into v3.2");
}
if (!cityHtml.includes('src="ruler.js"') || !cityHtml.includes('href="ruler.css"')) {
  fail("v3.2/index.html does not load the ruler");
}
for (const sentence of sentences) {
  if (!rulerJs.includes(sentence)) fail("missing exact sentence: " + sentence);
}
if (!rulerJs.includes("这是在替人下判断，还是在改善判断条件？")) {
  fail("missing the judgement question");
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("check-ruler: five sentences exact, root still redirects to v3.2");
