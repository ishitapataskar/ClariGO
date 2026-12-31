// Offline analysis: used when no API key is set or the AI call fails.
export const VAGUE = {
  modern: "Which design style: minimal, bold, or like a reference site?",
  simple: "Simple to use, simple to look at, or few features?",
  professional: "What makes it professional to you? Share an example.",
  attractive: "Which existing design do you find attractive?",
  "user[- ]friendly": "Who are the users and what must be easy for them?",
  fast: "Fast to deliver or fast to load?",
  quickly: "What is the exact delivery date?",
  asap: "What is the exact delivery date?",
  soon: "What is the exact delivery date?",
  cheap: "What is your maximum budget?",
  affordable: "What is your maximum budget?",
  good: "How will we judge that it is good enough?",
};

export const TOPICS = [
  { topic: "Deliverable", find: /\b(?:(?:shopping|e-?commerce|portfolio|business|school|restaurant) )?(?:website|web ?app|mobile app|android app|app|dashboard|landing page|logo|poster)\b/i },
  { topic: "Features", find: /\b(?:log ?in|sign ?up|payments?|cart|search|contact form|booking|chat|admin panel|gallery|notifications?|reviews?)\b/gi },
  { topic: "Pages", find: /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[- ]pages?\b|\b(?:home|about|contact|product) page\b/gi },
  { topic: "Deadline", find: /\b(?:in|within) \d+ (?:days?|weeks?|months?)\b|\bby (?:\d{1,2}(?:st|nd|rd|th)? )?(?:january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?: \d{1,2}(?:st|nd|rd|th)?)?\b/i },
  { topic: "Budget", find: /(?:₹|\brs\.? ?|\binr ?|\$) ?\d[\d,]*|\b\d[\d,]* ?(?:rupees|dollars)\b|\bbudget (?:is|of) [\d,]+k?\b/i },
  { topic: "Content", find: /\b(?:we(?:'ll| will) (?:provide|send|give)|i(?:'ll| will) (?:provide|send|give))[^.,;!?]*/i },
  { topic: "Definition of done", find: /\bdone (?:when|means)[^.;!?]*/i },
];

export function analyzeWithRules(request) {
  const confirmed = [], unclear = [], missing = [];
  const clauses = request.split(/[.!?;,\n]+|\bbut\b/i).map((c) => c.trim()).filter(Boolean);

  for (const { topic, find } of TOPICS) {
    let found = false;
    for (const clause of clauses) {
      const all = new RegExp(find.source, "gi");
      for (const m of clause.matchAll(all)) {
        found = true;
        const before = clause.slice(0, m.index);
        const excluded = /\b(?:no|not|without|don't need|do not need)\b[^]{0,15}$/i.test(before);
        const unsure = /\b(?:maybe|might|perhaps|possibly|if possible)\b/i.test(clause);
        const item = { topic, text: `${excluded ? "Not needed: " : ""}${m[0]}`, evidence: clause, excluded };
        const list = unsure ? unclear : confirmed;
        if (!list.some((i) => i.text.toLowerCase() === item.text.toLowerCase())) list.push(item);
      }
    }
    if (!found) missing.push({ topic, text: `${topic} not specified` });
  }

  for (const word of Object.keys(VAGUE)) {
    const m = request.match(new RegExp(`\\b${word}\\b`, "i"));
    if (!m) continue;
    const topic = ["quickly", "asap", "soon"].includes(word) ? "Deadline" : ["cheap", "affordable"].includes(word) ? "Budget" : "Wording";
    const i = missing.findIndex((x) => x.topic === topic);
    if (i >= 0) missing.splice(i, 1); // ask once, not twice
    if (!unclear.some((u) => u.topic === topic && topic !== "Wording"))
      unclear.push({ topic, text: `"${m[0]}" can be read in different ways`, evidence: m[0], question: VAGUE[word] });
  }
  return { confirmed, unclear, missing };
}
