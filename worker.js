const canonical = "ppln.shop";
const aliases = new Set(["ppln-handbook.quanpute.workers.dev"]);
for (const domain of ["ppln.shop", "ppln.online", "ppln.store"]) {
  if (domain !== canonical) aliases.add(domain);
  aliases.add("www." + domain);
}

const legacy = new Map([["/index.html", "/"], ["/en.html", "/"], ["/en", "/"], ["/en/", "/"]]);
for (const page of ["zh", "period-calculator", "waveguide-vs-bulk", "acceptance-bandwidth",
                    "zh-period-calculator", "zh-waveguide-vs-bulk", "zh-acceptance-bandwidth"]) {
  legacy.set("/" + page + ".html", "/" + page);
  legacy.set("/" + page + "/", "/" + page);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (["GET", "HEAD"].includes(request.method) &&
        (aliases.has(url.hostname) || (url.hostname === canonical &&
          (legacy.has(url.pathname) || url.protocol === "http:")))) {
      const target = new URL("https://" + canonical);
      target.pathname = legacy.get(url.pathname) ?? url.pathname;
      target.search = url.search;
      return Response.redirect(target.href, 301);
    }
    return env.ASSETS.fetch(request);
  }
};
