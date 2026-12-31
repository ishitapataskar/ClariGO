export function generateBrief(analysis) {
  const { originalRequest, confirmed, unclear, missing } = analysis;
  const questions = analysis.questions || [];
  const pick = (topic) => confirmed.filter((i) => i.topic === topic).map((i) => i.text).join(", ") || "To be confirmed";
  const tasks = confirmed.filter((i) => ["Deliverable", "Features", "Pages"].includes(i.topic) && !i.excluded);
  const list = (items, fn) => (items.length ? items.map(fn).join("\n") : "- None");

  const brief = {
    originalRequest,
    projectOverview: pick("Deliverable"),
    confirmedRequirements: confirmed,
    unclearRequirements: unclear,
    missingDecisions: missing,
    deliverablesChecklist: tasks.map((i) => ({ task: i.text, completed: false })),
    deadline: pick("Deadline"),
    acceptanceCriteria: pick("Definition of done"),
    clientQuestions: questions,
  };

  // Ready to show in an editable textarea and copy
  brief.text = [
    "PROJECT BRIEF (draft)",
    `\nOriginal request:\n"${originalRequest}"`,
    `\nConfirmed:\n${list(confirmed, (i) => `- ${i.text} (from: "${i.evidence}")`)}`,
    `\nUnclear:\n${list(unclear, (i) => `- ${i.text}`)}`,
    `\nMissing decisions:\n${list(missing, (i) => `- ${i.text}`)}`,
    `\nDeliverables checklist:\n${list(brief.deliverablesChecklist, (i) => `[ ] ${i.task}`)}`,
    `\nDeadline: ${brief.deadline}`,
    `\nQuestions for the client:\n${list(questions, (q, n) => `${n + 1}. ${q.question}`)}`,
  ].join("\n");
  return brief;
}
