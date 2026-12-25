const assert = require("node:assert/strict");
const {
  temperatureBudget,
  response,
  shgPeriod,
} = require("../assets/thermal.js");
assert.equal(shgPeriod(1560, 0.04), 19.5);
assert.equal(shgPeriod(1064, 0.07688).toFixed(3), "6.920");
for (const m of [0, -1, 1.1, 2]) assert.equal(shgPeriod(1560, 0.04, m), null);
assert.equal(shgPeriod(1560, NaN), null);
assert.equal(response(0, 1), 1);
assert.equal(response(-0.25, 1), response(0.25, 1));
for (const length of [20, 40]) {
  const { retained, limit, width } = temperatureBudget(length, 1, 0.25, 0.8);
  assert.equal((100 * retained).toFixed(1), length === 20 ? "84.9" : "50.0");
  assert.equal(limit.toFixed(3), length === 20 ? "0.291" : "0.145");
  assert.ok(Math.abs(response(limit, width) - 0.8) < 1e-9);
}
assert.throws(() => temperatureBudget(20, 0, 0, 0.8));
assert.throws(() => temperatureBudget(-20, 1, 0, 0.8));
console.log("Thermal tests passed");
