# Objection! An evidence drill

A browser game for practicing Federal Rules of Evidence objections. Made-up trial scenes play one line at a time (read aloud if the browser can). In "Make the objection" scenes, you hit OBJECTION when a bad question or answer comes up and pick the ground. You can object to a question before the witness answers, which is the best way to keep hearsay out, for full credit. If you're late and the witness has started answering a bad question, you can still object and move to strike, for half credit. A Pause button (or the P key) stops the scene, and you can still object while paused. In "Answer the objection" scenes, opposing counsel objects to you and you pick the best response. The judge rules and explains why, with the rule number.

Five scenes: three "Make the objection" (a civil direct, a civil cross, a criminal direct) and two "Answer the objection" (one for each side).

Every case, person, and fact in the scenes is made up. Rulings come from a written answer key, not from an AI, so the game can't invent a rule.

## Run it

- On your own computer: double-click `index.html`. No install needed.
- Online: the folder is a plain static site. Vercel hosts it with no settings and no build step.
- Test mode: add `?test=1` to the address to load the broken practice scenes used in the test plan.

## Run the automated tests

Needs Node.js.

```
node tests/run-tests.js
```

## Files

- `index.html`, `style.css`: the page
- `app.js`: the screen, timing, and read-aloud
- `engine.js`: checks scene files and decides rulings (no screen code, so the tests can run it)
- `data.js`: objection grounds and the five scenes
- `test-scenes.js`: deliberately broken scenes for testing
- `tests/run-tests.js`: automated checks

## Add a scene

Copy a scene in `data.js` and change it. A line the player should object to needs `objection` (a ground id from the list at the top) and `explain`. A line that looks objectionable but isn't can have `trap` with the reason. If a scene is missing an explanation or uses a ground the game doesn't know, the menu shows it as "Can't load this scene" and lists the problems.
