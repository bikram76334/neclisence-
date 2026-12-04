# Ma Vi Teacher License

Secondary level (माध्यमिक तह) teaching license written exam, Teacher Service Commission, syllabus 2078.
Same engine as the NEC app. Everything is in `assets/data.js`:

- `disciplines[0].units` - the 14 units of the syllabus, each with its topics (one topic per syllabus bullet, ids like `3.4`)
- `exam` - marks, time and rules shown on the Exam pattern page
- `config.mock` - 50 questions, 60 minutes, 2 marks, pass mark 50, and the unit-wise `blueprint` (questions per unit)
- `questions.secondary` - the MCQ bank. It is empty for now.

## Adding MCQs

Add objects to `questions.secondary`:

```json
{ "id": "11.5-1m-1", "s": "11.5", "q": "Question text", "o": ["A", "B", "C", "D"], "a": 2, "e": "Why C is correct" }
```

- `s` is the topic id (unit number, dot, topic number). It decides where the question shows up.
- `a` is the index (0 to 3) of the correct option.
- Nothing else to update: the MCQ counts, quiz menu and "MCQs" tags are computed from the question bank.
- A full 50-question mock test follows the official unit-wise counts (`config.mock.blueprint`). Units with too few questions are topped up from other units.
