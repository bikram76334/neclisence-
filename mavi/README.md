# Ma Vi Teacher License

Secondary level (माध्यमिक तह) teaching license written exam, Teacher Service Commission, syllabus 2078.
Everything is in `assets/data.js`: units/topics, `exam`, `config.mock`, and `questions.secondary` (units 1, 2 and 3 have MCQs so far).

Add MCQs as:
`{ "id": "11.5-1m-1", "s": "11.5", "q": "...", "o": ["A","B","C","D"], "a": 2, "e": "explanation" }`
`s` = topic id, `a` = index (0 to 3) of the correct option. Counts and menus update automatically.
