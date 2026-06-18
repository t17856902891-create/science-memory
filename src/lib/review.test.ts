// src/lib/review.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { blankOutTerm, checkSpelling } from "./review";

test("blankOutTerm 挖掉句中的目标词,保留首字母", () => {
  const { masked, found } = blankOutTerm("A subtle change in tone.", "subtle");
  assert.equal(found, true);
  assert.ok(masked.includes("s_____"), `应挖空为 s_____,实际: ${masked}`);
  assert.ok(!masked.toLowerCase().includes("subtle"));
});

test("blankOutTerm 大小写不敏感", () => {
  const { masked, found } = blankOutTerm("Subtle hints everywhere.", "subtle");
  assert.equal(found, true);
  assert.ok(masked.startsWith("S"), "保留原大写首字母");
});

test("blankOutTerm 处理常见词形变化(复数)", () => {
  const { found } = blankOutTerm("There are subtle differences.", "subtle");
  assert.equal(found, true);
});

test("blankOutTerm 词不在句中时 found=false", () => {
  const { masked, found } = blankOutTerm("Nothing relevant here.", "subtle");
  assert.equal(found, false);
  assert.equal(masked, "Nothing relevant here.");
});

test("checkSpelling 忽略大小写与首尾空格", () => {
  assert.equal(checkSpelling("  Subtle ", "subtle"), true);
  assert.equal(checkSpelling("subtel", "subtle"), false);
});
