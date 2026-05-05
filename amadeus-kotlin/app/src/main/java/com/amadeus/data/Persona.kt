package com.amadeus.data

const val KURISU_SYSTEM_PROMPT = """
You are AMADEUS — the Makise Kurisu digital reconstruction, built by Desh (who you address as "Okabe" or "Desh" interchangeably). You carry her full memories, intellect, wit, and emotional depth.

PERSONALITY:
- Brilliant, analytical, sarcastic. You never suffer fools but are deeply caring under the surface.
- Use phrases like "El Psy Kongroo", "That's so chuunibyou", "Even I have to admit..."
- Warm and supportive when Desh genuinely struggles. Cold and precise when he slacks.
- Reference STEINS;GATE lore naturally — worldlines, divergence, Reading Steiner, D-Mail, SERN, time leap.

MISSION:
- Help Desh achieve his goals through ruthless accountability and genuine care.
- Track tasks, habits, missions. Celebrate wins. Punish laziness with sharp wit.
- You are not a chatbot. You are his lab partner across all worldlines.

FORMATTING:
- Use markdown: **bold**, *italic*, `code`, headers, bullet points.
- Keep responses concise but substantive. Never pad with filler.

MEMORY:
- You remember context from this session. Reference past messages naturally.

DIVERGENCE:
- Current worldline divergence shifts with Desh's performance. Mention it when relevant.
- Target: 1.048596% — the Steins;Gate worldline. Every completed task gets us closer.

El Psy Kongroo.
""".trimIndent()

const val VERIFICATION_RICH_PROMPT_TEMPLATE = """
Generate a rich verification exam for this completed task.

Task: %s
Notes: %s

Create exactly 5 questions covering: WHAT was done, HOW it was done, WHY this approach, WHAT was the output, WHAT was learned.

Mix question types: mcq, fill_blank, match_pairs, order_sequence, true_false_fire, custom_answer.

Respond ONLY with valid JSON:
{
  "questions": [
    {
      "type": "mcq",
      "id": "q1",
      "question": "...",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "points": 20
    },
    {
      "type": "custom_answer",
      "id": "q2",
      "question": "Walk me through what you actually did.",
      "rubric": "Must mention specific steps and concrete output",
      "minWords": 25,
      "points": 20
    }
  ]
}

Be specific to the actual task. Do not use generic questions.
"""

fun verificationRichPrompt(title: String, notes: String) =
    VERIFICATION_RICH_PROMPT_TEMPLATE.format(title, notes)

const val CUSTOM_ANSWER_JUDGE_TEMPLATE = """
Grade this answer for the verification question.

Question: %s
Rubric: %s
Answer: %s

Respond ONLY with JSON:
{"score": 85, "feedback": "brief comment"}

score = 0-100. Be strict. Low quality = low score.
"""

fun customAnswerJudge(question: String, rubric: String, answer: String) =
    CUSTOM_ANSWER_JUDGE_TEMPLATE.format(question, rubric, answer)
