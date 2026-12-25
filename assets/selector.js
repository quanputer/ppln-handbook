(() => {
  const { $, t, plot, setup, report } = Lab;
  const num = (id) => $(id).valueAsNumber;
  const fmt = (v) => Number(v.toPrecision(4));
  const select = (id) => $(id).selectedOptions[0].textContent;
  let pinned = null;
  function render() {
    for (const id of ["length", "base", "delta", "goal"])
      $(id + "-value").textContent = $(id).value + $(id).dataset.unit;
    const pulse = $("mode").value === "pulse";
    $("pulse-inputs").hidden = !pulse;
    $("pulse-inputs")
      .querySelectorAll("input")
      .forEach((input) => (input.disabled = !pulse));
    const invalid = $("selection").querySelector(":invalid");
    $("selection-error").textContent = invalid
      ? t("Check this field • ", "请检查参数 · ") +
        invalid.parentElement.firstChild.textContent
      : "";
    if (invalid) {
      $("result").hidden = true;
      report("");
      return;
    }
    $("result").hidden = false;
    const length = num("length"),
      base = num("base"),
      delta = num("delta"),
      goal = num("goal") / 100;
    const { width, retained, limit } = temperatureBudget(
      length,
      base,
      delta,
      goal,
    );
    const wave = num("pump"),
      period = shgPeriod(wave, num("dn"));
    const spec = wave + " → " + wave / 2 + " nm";
    $("outputs").textContent = spec;
    $("period").textContent = period
      ? "Λ ≈ " + period.toFixed(3) + " μm"
      : t("Supply Δn for a period estimate", "估算周期需补充 Δn");
    $("width").textContent = fmt(width) + " °C";
    $("relative").textContent = (100 * retained).toFixed(1) + "%";
    $("limit").textContent =
      (retained + 1e-10 >= goal
        ? t("Meets target", "达到目标")
        : t("Below target", "低于目标")) +
      t(" · Allowable temperature offset ≈ ±", " · 模型温差容限约 ±") +
      fmt(limit) +
      " °C";
    const route = pulse
      ? t(
          "Check peak intensity, pulse shape, spectrum and damage limits before choosing a device.",
          "先核对峰值强度、脉形、光谱和损伤阈值，再选器件。",
        )
      : $("port").value === "fiber"
        ? t(
            "Evaluate a fiber-coupled waveguide. Verify mode overlap, coupling loss and power limits.",
            "优先评估光纤耦合波导，核对模式匹配、耦合损耗和功率限制。",
          )
        : t(
            "Evaluate a bulk crystal. Verify focusing, aperture and coatings.",
            "优先评估体晶体，核对聚焦、孔径和镀膜。",
          );
    $("route").textContent = route;
    const compare = pinned || { length: 20, width: base };
    const span = Math.max(
      Math.abs(delta) * 1.1,
      1.4 * Math.max(width, compare.width),
    );
    const curve = (w) =>
      Array.from({ length: 801 }, (_, i) => {
        const x = (i / 400 - 1) * span;
        return [x, 100 * response(x, w)];
      });
    const marker = [delta, retained * 100];
    $("selected").textContent = length + " mm · " + fmt(width) + " °C";
    $("baseline").textContent =
      (pinned ? t("Pinned", "已固定") : t("Baseline", "基准")) +
      " · " +
      compare.length +
      " mm · " +
      fmt(compare.width) +
      " °C";
    plot($("curve"), {
      xmin: -span,
      xmax: span,
      ymin: 0,
      ymax: 100,
      xTitle: "ΔT / °C",
      yTitle: t("Relative output / %", "相对输出 / %"),
      xs: [-1, -0.5, 0, 0.5, 1].map((x) => [
        x * span,
        Number((x * span).toPrecision(2)),
      ]),
      ys: [0, 25, 50, 75, 100],
      series: [curve(width), curve(compare.width)],
      band: [-limit, limit],
      marker,
      dots: [marker],
    });
    $("curve").setAttribute(
      "aria-label",
      [
        $("relative").textContent,
        $("limit").textContent,
        $("baseline").textContent,
      ].join(" · "),
    );
    const fields = Array.from(
      $("requirements").querySelectorAll("input:enabled"),
    ).map(
      (input) =>
        input.parentElement.firstChild.textContent +
        " = " +
        (input.value || t("TBD", "待补充")),
    );
    report(
      [
        "SHG · " + spec + " · " + select("mode") + " · " + select("port"),
        ...fields,
        t("Requested peak retention ≥ ", "目标保留峰值 ≥ ") +
          num("goal") +
          "% · ΔT = " +
          delta +
          " °C · L = " +
          length +
          " mm",
        t("Model only · 20 mm FWHM = ", "模型假设 · 20 mm 半高全宽 = ") +
          base +
          " °C" +
          (period
            ? " · Δn = " + num("dn") + " · Λ ≈ " + period.toFixed(3) + " μm"
            : ""),
        route,
        t(
          "Please confirm the tuning curve, optical limits and matching temperature.",
          "请确认调谐曲线、光功率限制和匹配温度。",
        ),
      ].join("\n"),
    );
  }
  $("preset").onchange = () => {
    const [pump, dn] = $("preset").value.split(",");
    if (pump) {
      $("pump").value = pump;
      $("dn").value = dn;
      render();
    }
  };
  $("pump").oninput = () => {
    $("preset").value = "";
    $("dn").value = "";
  };
  $("dn").oninput = () => {
    $("preset").value = "";
  };
  $("pin").onclick = () => {
    pinned = pinned
      ? null
      : { length: num("length"), width: (20 * num("base")) / num("length") };
    $("pin").textContent = pinned
      ? t("Clear comparison", "取消固定")
      : t("Pin this curve", "固定当前曲线");
    render();
  };
  setup();
  $("selection").oninput = render;
  window.addEventListener("resize", render);
  render();
})();
