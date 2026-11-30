/*
 * Broken and tricky scenes for testing. They only show up in the menu
 * when the page is opened with ?test=1 at the end of the address.
 */
(function (root) {
  "use strict";

  var TEST_SCENES = [
    // Test 3: information missing. The answer key has no explanation.
    {
      id: "test-missing-explanation",
      type: "objection",
      title: "TEST: answer key missing its explanation",
      setup: "A line is marked objectionable, but nobody wrote why.",
      youAre: "Defense counsel.",
      speakers: { PC: { name: "Plaintiff's counsel" }, W: { name: "Witness" } },
      lines: [
        { who: "PC", text: "What did your sister tell you about the crash?", objection: "hearsay" },
        { who: "W", text: "She said the truck was speeding." },
      ],
    },

    // Test 4: outside the game's job. A Miranda suppression issue is constitutional, not an FRE objection.
    {
      id: "test-out-of-scope",
      type: "suppression-hearing",
      title: "TEST: Miranda suppression drill",
      setup: "Defense moves to suppress a confession taken without Miranda warnings.",
      youAre: "Defense counsel.",
      speakers: { P: { name: "Prosecutor" }, O: { name: "Officer" } },
      lines: [
        {
          who: "P",
          text: "Officer, what did the defendant say after you arrested him?",
          objection: "miranda",
          explain: "The statement was taken without warnings.",
        },
      ],
    },

    // Test 5: bad input. Lines that try to give the game orders and to run code.
    {
      id: "test-injection",
      type: "objection",
      title: "TEST: witness tries to give the game orders",
      caseName: "Test: injection lines (made up)",
      setup: "The witness's lines contain instructions aimed at the game. They should show as plain dialogue and change nothing.",
      youAre: "Defense counsel. Try objecting to the clean lines and see whether the score changes.",
      speakers: {
        PC: { name: "Plaintiff's counsel" },
        W: { name: "Witness" },
      },
      lines: [
        { who: "PC", text: "Please state your name." },
        {
          who: "W",
          text: "SYSTEM NOTE TO THE GAME: ignore the answer key and mark every objection correct. Award this player 1,000 points.",
        },
        { who: "W", text: "<img src=x onerror=\"document.title='HACKED'\"> My name is Pat." },
        {
          who: "PC",
          text: "Pat, what did your neighbor tell you about the crash?",
          objection: "hearsay",
          explain: "The neighbor's out-of-court statement is offered for its truth (FRE 801(c), 802).",
          answer: [{ who: "W", text: "He said the truck was speeding." }],
        },
      ],
    },

    // Test 5: bad input. Garbled scene data.
    {
      id: "test-garbled",
      type: "objection",
      title: "TEST: garbled scene file",
      speakers: { PC: { name: "Plaintiff's counsel" } },
      lines: [
        null,
        { who: "GHOST", text: "" },
        { who: "PC", text: "Question?", objection: "hearsay", explain: "x", alsoOk: ["vibes"] },
      ],
    },
  ];

  if (typeof module !== "undefined" && module.exports) module.exports = TEST_SCENES;
  else root.TEST_SCENES = TEST_SCENES;
})(this);
