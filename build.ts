// Builds dist/codebreaker/index.html: one self-contained file (libraries inlined).
const tpl = await Bun.file("src/index.template.html").text();
const peer = await Bun.file("node_modules/peerjs/dist/peerjs.min.js").text();
const qr = await Bun.file("node_modules/qrcode-generator/qrcode.js").text();
const app = await Bun.file("src/app.js").text();
const sounds = await Bun.file("src/sounds.js").text();
const art = await Bun.file("src/xmas-art.css").text();
const safe = (name: string, s: string) => {
  if (/<!--/.test(s)) throw new Error(name + " contains <!--");
  return s.replace(/<\/script/gi, "<\\/script").replace(/\/\/# sourceMappingURL=.*$/gm, "");
};
// syntax check the app script before inlining
new Function(app);
const out = tpl
  .replace("/*__PEERJS__*/", () => safe("peerjs", peer))
  .replace("/*__QRCODE__*/", () => safe("qrcode", qr))
  .replace("/*__XART__*/", () => safe("art", art))
  .replace("/*__SOUNDS__*/", () => safe("sounds", sounds))
  .replace("/*__APP__*/", () => safe("app", app));
await Bun.write("dist/codebreaker/index.html", out);
console.log("built dist/codebreaker/index.html", (out.length / 1024).toFixed(1) + " KB");
