import type {
  RichVerificationAnswer,
  RichVerificationSession,
  VerificationQuestion,
  VQ_FillBlank,
  VQ_MCQ,
  VQ_OrderSequence,
  VQ_TrueFalseFire,
} from "./types";
import { uid } from "./storage";

export function parseRichVerificationJSON(raw: string): VerificationQuestion[] | null {
  try {
    const cleaned = raw
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();
    const obj = JSON.parse(cleaned);
    const qs = (obj.questions ?? obj) as VerificationQuestion[];
    if (!Array.isArray(qs)) return null;
    return qs.map((q, i) => ({ ...q, id: q.id ?? uid() + i }));
  } catch {
    return null;
  }
}

export function totalPoints(questions: VerificationQuestion[]): number {
  return questions.reduce((acc, q) => acc + q.points, 0);
}

export function scoreMCQ(q: VerificationQuestion & { type: "mcq" }, userAnswer: unknown): number {
  if (typeof userAnswer === "number" && userAnswer === q.correctIndex) return q.points;
  return 0;
}

export function scoreFillBlank(q: VerificationQuestion & { type: "fill_blank" }, userAnswer: unknown): number {
  if (typeof userAnswer !== "string") return 0;
  const norm = (s: string) => s.toLowerCase().trim();
  const answer = norm(userAnswer);
  if (norm(q.correctAnswer) === answer) return q.points;
  if ((q as VQ_FillBlank).acceptedAliases?.some((a) => norm(a) === answer)) {
    return Math.floor(q.points * 0.7);
  }
  return 0;
}

export function scoreMatchPairs(q: VerificationQuestion & { type: "match_pairs" }, userAnswer: unknown): number {
  if (!Array.isArray(userAnswer)) return 0;
  let correct = 0;
  const pairs = q.correctPairs;
  for (let i = 0; i < pairs.length; i++) {
    if (userAnswer[i] === pairs[i]) correct++;
  }
  return Math.floor((correct / pairs.length) * q.points);
}

export function scoreOrderSequence(q: VerificationQuestion & { type: "order_sequence" }, userAnswer: unknown): number {
  if (!Array.isArray(userAnswer)) return 0;
  let correct = 0;
  for (let i = 0; i < q.correctOrder.length; i++) {
    if (userAnswer[i] === q.correctOrder[i]) correct++;
  }
  return Math.floor((correct / q.correctOrder.length) * q.points);
}

export function scoreTrueFalseFire(
  q: VerificationQuestion & { type: "true_false_fire" },
  userAnswer: unknown,
  timeBonus = false
): number {
  if (!Array.isArray(userAnswer)) return 0;
  let correct = 0;
  for (let i = 0; i < q.statements.length; i++) {
    if (userAnswer[i] === q.statements[i].answer) correct++;
  }
  const base = Math.floor((correct / q.statements.length) * q.points);
  return timeBonus ? Math.min(q.points, base + 3) : base;
}

export function scoreQuestion(q: VerificationQuestion, userAnswer: unknown, timeBonus = false): number {
  switch (q.type) {
    case "mcq": return scoreMCQ(q as VQ_MCQ, userAnswer);
    case "fill_blank": return scoreFillBlank(q as VQ_FillBlank, userAnswer);
    case "match_pairs": return scoreMatchPairs(q, userAnswer);
    case "order_sequence": return scoreOrderSequence(q as VQ_OrderSequence, userAnswer);
    case "true_false_fire": return scoreTrueFalseFire(q as VQ_TrueFalseFire, userAnswer, timeBonus);
    case "custom_answer": return 0; // AI-graded separately
  }
}

export function buildAnswer(q: VerificationQuestion, userAnswer: unknown, timeBonus = false): RichVerificationAnswer {
  const pts = scoreQuestion(q, userAnswer, timeBonus);
  return { questionId: q.id, userAnswer, pointsEarned: pts, maxPoints: q.points };
}

export function computeFinalScore(session: RichVerificationSession): number {
  if (session.totalPoints === 0) return 0;
  return Math.round((session.earnedPoints / session.totalPoints) * 100);
}

export function verdictMessage(score: number): string {
  if (score >= 90) return "Impressive. Even by my standards. SSS rank confirmed.";
  if (score >= 70) return "Acceptable. The task is verified. Don't let it go to your head.";
  return "That's not a passing score, Okabe. Rejected. Penalty incoming.";
}

export function makeRichSession(
  taskId: string,
  taskTitle: string,
  taskNotes: string | undefined,
  questions: VerificationQuestion[]
): RichVerificationSession {
  return {
    taskId,
    taskTitle,
    taskNotes,
    questions,
    currentQuestion: 0,
    answers: [],
    totalPoints: totalPoints(questions),
    earnedPoints: 0,
    state: "questions",
    startedAt: Date.now(),
  };
}
