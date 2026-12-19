# Exercise data (`exercises.data`, `placement_questions.data`)

Vietnamese text (`vi`, options of `pick_vi` / `listen`) is either a plain string or
`{"north": "...", "central": "...", "south": "..."}` — a missing region falls back to North.
`speaker` is a character key (`characters.key`); the character's voice for the learner's region reads the line.
`part` (1–5) says which part of the lesson the exercise belongs to.

| kind | graded | fields |
|---|---|---|
| `learn` | no | `vi`, `en`, `speaker`, optional `note_en`, `note_vi`, optional `lit` (idioms: `lit` is the word-for-word reading, `en` what it really means) |
| `dialogue` | no | `title_en`, `title_vi`, `lines: [{speaker, vi, en}]` |
| `speak` | no | `vi`, `en`, `speaker` (listen, repeat, record yourself) |
| `meaning` | yes | `vi`, `speaker`, `options: [English…]`, `answer` (index) |
| `pick_vi` | yes | `en`, `speaker`, `options: [Vietnamese…]`, `answer` |
| `listen` | yes | `speaker`, `options: [Vietnamese…]`, `answer` (the answer is played) |
| `build` | yes | `en`, `vi`, `speaker`, `extra: [wrong words]`, optional `lit` (idioms) — the screen says how many extra words there are and shows the sentence's ending `?` or `!`. With `parts: [letters…, tone mark]` (Starter) the learner builds one word from letters and a tone mark (a combining accent: U+0301 sắc, U+0300 huyền, U+0309 hỏi, U+0303 ngã, U+0323 nặng) |
| `comprehension` | yes | `q_en`, `q_vi`, `options: [{en, vi}]`, `answer`, optional `vi` + `speaker` (a line to listen to) |
| `culture_quiz` | yes | `q_en`, `q_vi`, `options: [{en, vi}]`, `answer`, `explain_en`, `explain_vi` |
| `roleplay` | yes | `scenario_en`, `scenario_vi`, `me` (voice for the learner's reply), `turns: [{npc: {speaker, vi}, options: [{vi, en, face, why_en, why_vi}]}]` — the option with the highest `face` is the best reply |

Every exercise screen has a small **?** button that explains, in both languages, how that kind of exercise works.

A lesson's score counts graded exercises only; wrong answers come back once in part 6 ("fix your mistakes") without changing
the score. The database checks that the number of graded exercises sent with a finished lesson matches the lesson.

## Where the lessons live

- Starter (A0, "Làm quen"), for people who have never heard Vietnamese: `content/source/lessons/a0.py`. These six lessons are
  written out exercise by exercise (`STARTER[key] = [...]`) and their regional wording is written by hand. The sounds & tones
  chart (`#/sounds`) reads `public/sounds.json`; the voice workflow records its example words too.

- A1 and the first lesson of each other level: `LESSONS` in `scripts/make-course.py`, with units in `content/source/meta.json`
  and culture cards in `content/source/culture.json`.
- Everything else: one file per level in `content/source/lessons/` (`a2.py`, `b1.py`, `b2.py`, `c1.py`, `c2.py`). Each file adds its
  units to `UNITS_MORE` (a unit code that already exists gets the new lessons appended) and its lessons to `LESSONS`; each lesson
  carries its own `quiz`, `card` and `roleplay`.
- Idioms, proverbs and ca dao: write `P(vi, "what it really means", speaker, lit="word-for-word reading")`. A `builds` entry for the
  same sentence picks both meanings up by itself.
- Rebuild: `python3 scripts/make-course.py && node scripts/make-seed.mjs`. Run `002_seed.sql` again in Supabase to add new rows
  (existing rows are left as they are), then run the "Generate voices" workflow. To change rows that are already live, add a
  migration that upserts them (like `005_english_fixes.sql` and `007_lesson_updates.sql`).
