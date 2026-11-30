# NEC Prep Nepal

Static site, no build step. Deploy the folder on Vercel (Framework Preset: Other).

- `index.html`, `assets/style.css`, `assets/app.js` - the site
- `assets/data.js` - syllabus (10 chapters, 60 topics) and the 1-mark MCQ bank, embedded in code
- `assets/theory/<topic>.js` - theory notes with figures, one file per topic (1.4, 2.1, 2.2, 2.3, 2.4 so far)

Question format in `assets/data.js` -> `questions.computer`:
`{ "id":"2.1-1m-5", "s":"2.1", "q":"...", "o":["A","B","C","D"], "a":0, "e":"explanation" }`
(`a` is the index of the correct option, 0 to 3. Use `{^n}` for superscript and `{_n}` for subscript.)

Copyright (c) Bikram Chapagain.
