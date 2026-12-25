// sinc² response for a uniform, undepleted crystal near the matching temperature.
function response(delta, width) {
  const u = (2.7831147565 * delta) / width;
  return u === 0 ? 1 : (Math.sin(u) / u) ** 2;
}
function temperatureBudget(length, base, delta, goal) {
  if (
    ![length, base, delta, goal].every(Number.isFinite) ||
    length <= 0 ||
    base <= 0 ||
    goal <= 0 ||
    goal > 1
  )
    throw new RangeError("Invalid crystal or target");
  const width = (base * 20) / length;
  let lo = 0,
    hi = (width * Math.PI) / 2.7831147565;
  for (let i = 0; i < 54; i++) {
    const mid = (lo + hi) / 2;
    if (response(mid, width) >= goal) lo = mid;
    else hi = mid;
  }
  return { width, retained: response(delta, width), limit: lo };
}
function shgPeriod(wave, dn, order = 1) {
  if (!(
    wave > 0 &&
    dn > 0 &&
    dn < 1 &&
    Number.isSafeInteger(order) &&
    order > 0 &&
    order % 2
  ))
    return null;
  return (wave * order) / (2000 * dn);
}
if (typeof module !== "undefined")
  module.exports = { response, temperatureBudget, shgPeriod };
