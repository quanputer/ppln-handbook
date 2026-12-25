(() => {
  const { $, t, plot } = Lab;
  let scans, temperatures, peak;
  const header = "pump_nm,temperature_C,output_mW";
  function parse(text) {
    const lines = text.trim().split(/\r?\n/);
    if (
      lines.shift().trim() !== header ||
      !lines.length ||
      lines.length > 20000
    )
      throw Error();
    const data = new Map(),
      temps = new Set();
    let max = 0;
    for (const line of lines) {
      const values = line.split(",").map((v) => v.trim());
      if (values.length !== 3 || values.some((v) => !v || !Number.isFinite(+v)))
        throw Error();
      const [wave, temp, power] = values.map(Number);
      if (
        wave <= 0 ||
        wave > 1e6 ||
        temp < -273.15 ||
        temp > 5000 ||
        power < 0 ||
        power > 1e9
      )
        throw Error();
      if (!data.has(wave)) data.set(wave, new Map());
      if (data.get(wave).has(temp)) throw Error();
      data.get(wave).set(temp, power);
      temps.add(temp);
      max = Math.max(power, max);
    }
    if (data.size > 200 || temps.size > 1000) throw Error();
    scans = new Map([...data].sort(([a], [b]) => a - b));
    temperatures = Array.from(temps).sort((a, b) => a - b);
    peak = max;
  }
  function draw() {
    if (!scans) return;
    const waves = Array.from(scans.keys()),
      wave = +$("slice").value;
    const map = $("heatmap");
    map.hidden = waves.length < 2;
    if (!map.hidden) {
      const dpr = window.devicePixelRatio || 1;
      const w = map.clientWidth,
        h = map.clientHeight;
      map.width = w * dpr;
      map.height = h * dpr;
      const ctx = map.getContext("2d");
      ctx.scale(dpr, dpr);
      const dx = w / temperatures.length,
        dy = h / waves.length;
      waves.forEach((key, j) => {
        temperatures.forEach((temp, i) => {
          const power = scans.get(key).get(temp);
          if (power === undefined) return;
          const ratio = peak ? power / peak : 0;
          ctx.fillStyle =
            "hsl(" + (175 - 135 * ratio) + " 76% " + (23 + 40 * ratio) + "%)";
          ctx.fillRect(i * dx, j * dy, dx + 0.25, dy + 0.25);
        });
        if (key === wave) {
          ctx.strokeStyle = "#18343b";
          ctx.strokeRect(0.5, j * dy + 0.5, w - 1, Math.max(1, dy - 1));
        }
      });
      map.onpointerdown = (e) => {
        const j = Math.floor(e.offsetY / dy),
          i = Math.floor(e.offsetX / dx);
        if (waves[j] === undefined || temperatures[i] === undefined) return;
        $("slice").value = waves[j];
        draw();
        const val = scans.get(waves[j]).get(temperatures[i]);
        $("sample").textContent =
          waves[j] +
          " nm · " +
          temperatures[i] +
          " °C · " +
          (val === undefined ? t("No sample", "缺测") : val + " mW");
      };
    }
    $("sample").textContent = "";
    $("scale").hidden = map.hidden;
    $("scale").textContent =
      t("Top to bottom", "从上到下") +
      " " +
      waves[0] +
      " – " +
      waves.at(-1) +
      " nm · " +
      t("Left to right", "从左到右") +
      " " +
      temperatures[0] +
      " – " +
      temperatures.at(-1) +
      " °C · " +
      t("Teal to gold", "青绿至金色") +
      " 0 – " +
      peak +
      " mW";
    const pts = [...scans.get(wave)].sort(([a], [b]) => a - b);
    const best = pts.reduce((a, b) => (a[1] > b[1] ? a : b));
    const xmin = pts[0][0] - (pts.length === 1 ? 1 : 0),
      xmax = pts.at(-1)[0] + (pts.length === 1 ? 1 : 0);
    const ymax = best[1] || 1;
    $("scan-result").textContent =
      t("Highest sample", "最高采样点") +
      " · " +
      best[1] +
      " mW @ " +
      best[0] +
      " °C";
    plot($("scan-curve"), {
      xmin,
      xmax,
      ymin: 0,
      ymax,
      xTitle: "T / °C",
      yTitle: t("Output / mW", "输出 / mW"),
      xs: [xmin, (xmin + xmax) / 2, xmax].map((v) => [v, +v.toFixed(3)]),
      ys: [0, ymax / 2, ymax],
      series: [pts],
      dots: pts,
    });
    $("scan-curve").setAttribute("aria-label", $("scan-result").textContent);
    $("samples").textContent = pts
      .map((p) => p.join(" °C → ") + " mW")
      .join(" · ");
  }
  $("scan-file").onchange = async (event) => {
    const input = event.target,
      file = input.files[0];
    if (!file) return;
    try {
      if (file.size > 1e6) throw Error();
      parse(await file.text());
      $("scan-error").textContent = "";
      $("scan-view").hidden = false;
      $("slice").replaceChildren(
        ...Array.from(scans.keys(), (key) => new Option(key + " nm", key)),
      );
      draw();
    } catch {
      scans = null;
      $("scan-view").hidden = true;
      $("scan-error").textContent = t(
        "Check the header, numeric values and duplicate pump/temperature pairs.",
        "请检查表头、数据格式和重复波长温度组合。",
      );
    } finally {
      input.value = "";
    }
  };
  $("slice").onchange = draw;
  $("scan-box").ontoggle = draw;
  window.addEventListener("resize", draw);
})();
