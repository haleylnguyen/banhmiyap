# Exercise data (`exercises.data`, `placement_questions.data`)

Vietnamese text (`vi`, options of `pick_vi` / `listen`) is either a plain string or
`{"north": "...", "central": "...", "south": "..."}` — a missing region falls back to North.
`speaker` is a character key (`characters.key`); the character's voice for the learner's region reads the line.
`part` (1–5) says which part of the lesson the exercise belongs to.

| kind | graded | fields |
|---|---|---|
| `learn` | no | `vi`, `en`, `speaker`, optional `note_en`, `note_vi` |
| `dialogue` | no | `title_en`, `title_vi`, `lines: [{speaker, vi, en}]` |
| `speak` | no | `vi`, `en`, `speaker` (listen, repeat, record yourself) |
| `meaning` | yes | `vi`, `speaker`, `options: [English…]`, `answer` (index) |
| `pick_vi` | yes | `en`, `speaker`, `options: [Vietnamese…]`, `answer` |
| `listen` | yes | `speaker`, `options: [Vietnamese…]`, `answer` (the answer is played) |
| `build` | yes | `en`, `vi`, `speaker`, `extra: [wrong words]` |
| `comprehension` | yes | `q_en`, `q_vi`, `options: [{en, vi}]`, `answer`, optional `vi` + `speaker` (a line to listen to) |
| `culture_quiz` | yes | `q_en`, `q_vi`, `options: [{en, vi}]`, `answer`, `explain_en`, `explain_vi` |
| `roleplay` | yes | `scenario_en`, `scenario_vi`, `me` (voice for the learner's reply), `turns: [{npc: {speaker, vi}, options: [{vi, en, face, why_en, why_vi}]}]` — the option with the highest `face` is the best reply |

A lesson's score counts graded exercises only; wrong answers come back once in part 6 ("fix your mistakes") without changing
the score. The database checks that the number of graded exercises sent with a finished lesson matches the lesson.
