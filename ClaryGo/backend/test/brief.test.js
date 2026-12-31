import test from "node:test";
import assert from "node:assert/strict";
import { analyzeWithRules } from "../services/rules.js";
import { checkEvidence } from "../services/aiService.js";
import { generateQuestions } from "../services/questionService.js";
import { applyAnswers, addInsights } from "../services/answerService.js";
import { generateBrief } from "../services/briefService.js";

const run = (originalRequest) => {
  const a = { originalRequest, ...analyzeWithRules(originalRequest) };
  a.questions = generateQuestions(a);
  return addInsights(a);
};

test("vague request", () => {
  const a = run("Build a modern website quickly.");
  assert.equal(a.confirmed[0].text, "website");
  assert.equal(a.unclear.length, 2);
  assert.ok(!a.missing.some((m) => m.topic === "Deadline"));
});

test("excluded features stay off the checklist", () => {
  const a = run("I need a shopping website with cart, no chat, within 2 weeks.");
  const tasks = generateBrief(a).deliverablesChecklist.map((t) => t.task);
  assert.deepEqual(tasks, ["shopping website", "cart"]);
});

test("invented requirement is not confirmed", () => {
  const r = checkEvidence("I want a website", { confirmed: [{ text: "Payments", evidence: "payments" }] });
  assert.equal(r.confirmed.length, 0);
  assert.equal(r.unclear.length, 1);
});

test("answers raise the score, vague answers stay open", () => {
  const a = run("Build a modern website quickly.");
  const id = (t) => a.questions.find((q) => a.unclear.concat(a.missing).find((i) => i.id === q.itemId).topic === t).id;
  const b = applyAnswers(a, { [id("Deadline")]: "15 January", [id("Budget")]: "not sure", [id("Wording")]: "something simple" });
  assert.ok(b.clarityScore > a.clarityScore);
  assert.equal(b.questions.length, a.questions.length - 1);
  assert.equal(generateBrief(b).deadline.includes("15 January"), true);
});

test("AI cannot confirm a vague word", () => {
  const s = "Build a modern website quickly";
  const r = checkEvidence(s, {
    confirmed: [{ topic: "Deliverable", text: s, evidence: s }, { topic: "Design", text: "modern", evidence: s }],
    unclear: [{ topic: "Deadline", text: "quickly", evidence: s }],
  });
  assert.deepEqual(r.confirmed.map((i) => i.text), ["Build a website"]);
  assert.deepEqual(r.unclear.map((i) => i.evidence).sort(), ["modern", "quickly"]);
});

test("missing items are never blank", () => {
  const r = checkEvidence("I want a website", { missing: [{ topic: "Budget", text: "" }] });
  assert.equal(r.missing[0].text, "Budget not specified");
});

test("AI result keeps exclusions off the checklist and lists forgotten decisions", () => {
  const s = "I need a shopping website with cart, no chat";
  const r = checkEvidence(s, { confirmed: [
    { topic: "Deliverable", text: "shopping website", evidence: "shopping website" },
    { topic: "Features", text: "cart", evidence: "cart" },
    { topic: "Features", text: "no chat", evidence: "no chat" },
  ] });
  const brief = generateBrief({ originalRequest: s, ...r });
  assert.deepEqual(brief.deliverablesChecklist.map((t) => t.task), ["shopping website", "cart"]);
  assert.ok(["Pages", "Content", "Definition of done"].every((t) => r.missing.some((m) => m.topic === t)));
});
