import { VAGUE } from "./rules.js";

const NOT_AN_ANSWER = /^(?:not sure|don't know|do not know|idk|maybe|tbd|later|anything|whatever)\b/i;
const vagueWord = (s) => Object.keys(VAGUE).find((w) => new RegExp(`\\b${w}\\b`, "i").test(s));

// Clarity score + expectation gaps, recalculated after every change.
export function addInsights(a) {
  const total = a.confirmed.length + a.unclear.length + a.missing.length;
  a.clarityScore = total ? Math.round((a.confirmed.length / total) * 100) : 0;
  a.expectationGaps = a.unclear.map((u) => ({
    term: u.evidence || u.text,
    risk: "Client and developer may understand this differently",
    ask: u.question || u.text,
  }));
  return a;
}

export function applyAnswers(analysis, answers) {
  const a = structuredClone(analysis);
  for (const q of [...a.questions]) {
    const answer = String(answers[q.id] ?? "").trim();
    if (!answer || NOT_AN_ANSWER.test(answer)) continue;
    const item = [...a.unclear, ...a.missing].find((i) => i.id === q.itemId);
    if (!item) continue;
    if (vagueWord(answer)) {
      // still vague: keep it open and show what the client said
      item.text = `${item.topic || "Detail"}: client said "${answer}", still unclear`;
      continue;
    }
    a.unclear = a.unclear.filter((i) => i.id !== item.id);
    a.missing = a.missing.filter((i) => i.id !== item.id);
    a.questions = a.questions.filter((x) => x.id !== q.id);
    a.confirmed.push({ topic: item.topic, text: `${q.question} → ${answer}`, evidence: answer, from: "client answer" });
  }
  return addInsights(a);
}
