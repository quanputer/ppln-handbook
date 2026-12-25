// Browser-only helpers shared by this handbook's interactive sections.
const Lab = (() => {
  const $ = (id) => document.getElementById(id);
  const t = (en, zh) =>
    document.documentElement.lang.startsWith("zh") ? zh : en;
  function animate(draw) {
    let active = false,
      playing = !matchMedia("(prefers-reduced-motion: reduce)").matches,
      timer;
    function sync() {
      clearInterval(timer);
      $("play").textContent = playing ? t("Pause", "暂停") : t("Play", "播放");
      if (active && playing && !document.hidden) timer = setInterval(draw, 480);
    }
    $("play").onclick = () => {
      playing = !playing;
      sync();
    };
    $("step").onclick = () => {
      playing = false;
      sync();
      draw();
    };
    document.addEventListener("visibilitychange", sync);
    new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      sync();
    }).observe($("principle"));
    sync();
  }
  function report(value) {
    $("request-text").value = value;
    $("copy-request").disabled = $("draft").disabled = !value;
    $("copy-state").textContent = "";
  }
  function setup() {
    $("copy-request").onclick = async () => {
      try {
        await navigator.clipboard.writeText($("request-text").value);
        $("copy-state").textContent = t("Copied", "已复制");
      } catch {
        $("request-text").select();
        $("copy-state").textContent = t(
          "Selected. Copy manually.",
          "已选中，请手动复制。",
        );
      }
    };
    $("draft").onclick = () => {
      const field = document.querySelector("#contact-form [name=message]"),
        value = $("request-text").value;
      if (value && !field.value.includes(value))
        field.value = [field.value, value].filter(Boolean).join("\n\n");
      $("contact-open").click();
    };
  }
  // Values are already transformed to axis coordinates (e.g. log10 of offset).
  function plot(
    canvas,
    {
      xmin,
      xmax,
      ymin,
      ymax,
      xs,
      ys,
      xTitle,
      yTitle,
      series,
      band,
      marker,
      dots = [],
    },
  ) {
    const width = canvas.clientWidth,
      height = canvas.clientHeight,
      scale = window.devicePixelRatio || 1;
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    const l = 38,
      r = width - 22,
      top = 30,
      b = height - 29;
    const X = (v) => l + ((v - xmin) * (r - l)) / (xmax - xmin),
      Y = (v) => b - ((v - ymin) * (b - top)) / (ymax - ymin);
    const green = "#006f67",
      rust = "#bd480e";
    const text = (s, x, y, align, maxWidth = width) => {
      ctx.textAlign = align;
      ctx.font = "12px system-ui";
      ctx.fillStyle = "#41565b";
      ctx.fillText(s, x, y, maxWidth);
    };
    function line(points, color, size = 1, dash = []) {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.setLineDash(dash);
      ctx.stroke();
    }
    text(yTitle, 0, 14, "left");
    text(xTitle, width, 14, "right");
    if (band) {
      const left = Math.max(l, X(band[0]));
      ctx.fillStyle = "#def1eb";
      ctx.fillRect(left, top, Math.min(r, X(band[1])) - left, b - top);
    }
    for (const y of ys) {
      line(
        [
          [l, Y(y)],
          [r, Y(y)],
        ],
        "#d8dfda",
      );
      text(y, l - 6, Y(y) + 4, "right", l - 7);
    }
    for (const [x, label] of xs) {
      line(
        [
          [X(x), top],
          [X(x), b],
        ],
        "#d8dfda",
      );
      text(label, X(x), b + 19, "center");
    }
    series.forEach((arr, i) =>
      line(
        arr.map(([x, y]) => [X(x), Y(y)]),
        i ? rust : green,
        2,
        i ? [5, 4] : [],
      ),
    );
    if (marker)
      line(
        [
          [X(marker[0]), b],
          [X(marker[0]), Y(marker[1])],
        ],
        green,
        1.5,
        [3, 3],
      );
    for (const [x, y, warn] of dots) {
      ctx.beginPath();
      ctx.arc(X(x), Y(y), warn ? 5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = warn ? rust : green;
      ctx.fill();
      if (warn) {
        ctx.beginPath();
        ctx.arc(X(x), Y(y), 2.5, 0, Math.PI * 2);
        ctx.fillStyle = "white";
        ctx.fill();
      }
    }
  }
  return { $, t, animate, plot, report, setup };
})();
