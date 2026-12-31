const DEFAULTS = {
  Deliverable: "What exactly should we build?",
  Features: "Which features must it have?",
  Pages: "Which pages or screens do you need?",
  Deadline: "What is your exact deadline?",
  Budget: "What is your budget?",
  Content: "Who will provide the text and images?",
  "Definition of done": "How will we know the work is finished?",
};
const HIGH = ["Deliverable", "Features", "Deadline"];

// Gives every open item an id so an answer can be matched back to it.
export function generateQuestions(analysis) {
  const open = [...analysis.unclear, ...analysis.missing];
  return open
    .map((item, n) => {
      item.id = `i${n + 1}`;
      return {
        id: `q${n + 1}`,
        itemId: item.id,
        question: item.question || DEFAULTS[item.topic] || `Can you clarify: ${item.text}?`,
        priority: HIGH.includes(item.topic) ? "High" : "Medium",
      };
    })
    .sort((a, b) => (a.priority === "High" ? 0 : 1) - (b.priority === "High" ? 0 : 1));
}
