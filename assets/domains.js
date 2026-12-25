(() => {
  const { $, t, animate } = Lab;
  let step = 10;
  function draw() {
    for (const [row, poled] of [
      [$("uniform"), false],
      [$("poled"), true],
    ]) {
      const sum = poled ? step : step % 2;
      row.querySelector("strong").textContent = sum + " / 10";
      row.querySelector("i").style.width = sum * 10 + "%";
      Array.from(row.querySelectorAll("b")).forEach((b, i) =>
        b.classList.toggle("lit", i < step),
      );
    }
    $("distance").textContent = step + " / 10";
  }
  draw();
  animate(() => {
    step = (step % 10) + 1;
    draw();
  });
  $("laser").onchange = () => {
    $("harmonic").textContent = Number($("laser").value) / 2 + " nm";
  };
})();
