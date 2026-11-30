/*
 * Objection grounds and practice scenes.
 * All people, cases, and facts are made up for practice.
 * Rule numbers are the Federal Rules of Evidence.
 */
(function (root) {
  "use strict";

  var GROUNDS = {
    hearsay: { label: "Hearsay", rule: "FRE 801(c), 802" },
    leading: { label: "Leading", rule: "FRE 611(c)" },
    relevance: { label: "Relevance", rule: "FRE 401, 402" },
    prejudice: { label: "Unfair prejudice", rule: "FRE 403" },
    character: { label: "Improper character evidence", rule: "FRE 404" },
    speculation: { label: "Speculation / no personal knowledge", rule: "FRE 602" },
    opinion: { label: "Improper lay opinion", rule: "FRE 701" },
    remedial: { label: "Subsequent remedial measure", rule: "FRE 407" },
    insurance: { label: "Liability insurance", rule: "FRE 411" },
    compound: { label: "Compound question", rule: "FRE 611(a)" },
    asked: { label: "Asked and answered", rule: "FRE 611(a)" },
    argumentative: { label: "Argumentative", rule: "FRE 611(a)" },
  };

  var SCENES = [
    {
      id: "harlow-direct",
      type: "objection",
      title: "Harlow v. Pratt: the eyewitness",
      caseName: "Harlow v. Pratt (civil, made up)",
      setup:
        "A blue pickup hit Sam Harlow's car at 4th and Maple. Harlow sued the driver, Jordan Pratt. Everyone agrees Pratt was driving the pickup. Harlow claims Pratt ran a red light and that his brakes were worn.",
      youAre: "Pratt's lawyer. Plaintiff's counsel, Ms. Okafor, is on direct examination of an eyewitness. Object when you should.",
      speakers: {
        J: { name: "The Court", voice: 0, pitch: 0.8 },
        PC: { name: "Ms. Okafor (plaintiff's counsel)", voice: 1, pitch: 1.1 },
        W: { name: "Dana Reyes (witness)", voice: 2, pitch: 1.25 },
      },
      lines: [
        { who: "J", text: "Ms. Okafor, call your next witness." },
        { who: "PC", text: "Plaintiff calls Dana Reyes." },
        { who: "PC", text: "Ms. Reyes, where were you on the afternoon of March 4th?" },
        { who: "W", text: "At the corner of 4th and Maple, waiting to cross." },
        {
          who: "PC",
          text: "And you saw the defendant run the red light, didn't you?",
          objection: "leading",
          explain:
            "This is direct examination of plaintiff's own witness, and the question supplies the answer. FRE 611(c) says leading questions should not be used on direct except as necessary to develop the testimony.",
          answer: [{ who: "W", text: "Yes, I did." }],
          afterSustained: [{ who: "PC", text: "I'll rephrase. What did you see the blue pickup do?" }, { who: "W", text: "It went through after the light turned red and hit Mr. Harlow's car." }],
        },
        { who: "PC", text: "Did anyone say anything right after the crash?" },
        {
          who: "W",
          text: "Yes. The pickup driver got out and said, \"I was looking at my phone. I never saw the light.\"",
          trap:
            "Good instinct, but overruled. The driver is the defendant, Pratt, and plaintiff is offering his own words against him. That is an opposing party's statement, which is not hearsay under FRE 801(d)(2)(A).",
        },
        { who: "PC", text: "Did you talk to anyone else about the crash?" },
        {
          who: "W",
          text: "A man walking his dog told me the next day that the pickup had been weaving for blocks.",
          objection: "hearsay",
          isAnswer: true,
          explain:
            "The dog walker's statement was made out of court and is offered to prove the truck was weaving. That is hearsay (FRE 801(c)), barred by FRE 802. He said it the next day, so it is not a present sense impression (803(1)) or an excited utterance (803(2)). Because it came out in the answer, you object and move to strike.",
        },
        {
          who: "PC",
          text: "What did Mr. Pratt do about his brakes the week after the crash?",
          objection: "remedial",
          explain:
            "Plaintiff is setting up evidence that Pratt fixed his brakes after the crash, to prove he was negligent. FRE 407 bars evidence of later safety measures offered to prove negligence or culpable conduct.",
          wrongGround: {
            speculation: "The question asks what the witness saw, so personal knowledge can be laid. That is not the main problem.",
          },
          answer: [{ who: "W", text: "He took it to the shop and had the brakes replaced." }],
          afterSustained: [{ who: "PC", text: "Moving on." }],
        },
        { who: "PC", text: "How fast was the pickup going?" },
        {
          who: "W",
          text: "Maybe 45. A lot faster than the other cars.",
          trap:
            "Overruled. A lay witness may estimate speed from what she saw. That opinion is rationally based on her perception and helpful to the jury, so FRE 701 allows it. Attack it on cross instead.",
        },
        {
          who: "PC",
          text: "What was Mr. Pratt thinking about when he went through the light?",
          objection: "speculation",
          alsoOk: ["opinion"],
          explain:
            "The witness cannot know what was in Pratt's head. FRE 602 requires personal knowledge, and a guess about someone else's thoughts is not a proper lay opinion under FRE 701 either.",
          answer: [{ who: "W", text: "Probably his phone." }],
          afterSustained: [{ who: "PC", text: "Withdrawn." }],
        },
        { who: "PC", text: "What else did Mr. Pratt say to you at the scene?" },
        {
          who: "W",
          text: "He told me not to worry, his insurance would cover everything.",
          objection: "insurance",
          isAnswer: true,
          explain:
            "Evidence that a person was insured is not admissible to prove he acted negligently (FRE 411). Plaintiff has no other purpose for it here, such as bias, agency, ownership, or control.",
          wrongGround: {
            hearsay: "Hearsay fails here: these are Pratt's own words offered against him, so FRE 801(d)(2)(A) takes them out of hearsay.",
          },
        },
        { who: "PC", text: "Thank you, Ms. Reyes. Nothing further." },
        { who: "J", text: "Cross-examination, counsel?" },
      ],
    },

    {
      id: "calloway-direct",
      type: "objection",
      title: "United States v. Calloway: the postal clerk",
      caseName: "United States v. Calloway (criminal, made up)",
      setup:
        "Eli Calloway is charged with stealing parcels from the back counter of the Riverside post office on June 12th. The government calls a clerk who was working that day.",
      youAre: "Calloway's defense lawyer. The prosecutor, Mr. Lin, is on direct examination. Object when you should.",
      speakers: {
        J: { name: "The Court", voice: 0, pitch: 0.8 },
        P: { name: "Mr. Lin (prosecutor)", voice: 1, pitch: 0.95 },
        W: { name: "Ben Torres (witness)", voice: 2, pitch: 1.1 },
      },
      lines: [
        { who: "P", text: "Mr. Torres, what is your job?" },
        { who: "W", text: "I'm a clerk at the Riverside post office." },
        { who: "P", text: "Did you know the defendant before June 12th?" },
        { who: "W", text: "Yes. He came in a lot." },
        {
          who: "P",
          text: "Isn't it true the defendant was fired from his last job for stealing from the register?",
          objection: "character",
          alsoOk: ["prejudice", "leading"],
          explain:
            "The prosecutor wants the jury to think, he stole before, so he stole this time. FRE 404(b)(1) bars evidence of other acts offered to show action in conformity with character. It is also unfairly prejudicial (FRE 403) and leading on direct (FRE 611(c)), but 404(b) is the strongest ground.",
          answer: [{ who: "W", text: "That's what I heard." }],
          afterSustained: [{ who: "P", text: "Let me move on." }],
        },
        { who: "P", text: "What did you see on June 12th?" },
        { who: "W", text: "A man in a gray hoodie took a stack of parcels off the back counter." },
        { who: "P", text: "Did anyone else react?" },
        {
          who: "W",
          text: "My coworker yelled, \"He's grabbing the packages!\" right as he was doing it.",
          trap:
            "Overruled. The coworker described the event while she was watching it, so it is a present sense impression (FRE 803(1)). It also fits an excited utterance (FRE 803(2)). Either way, the hearsay rule does not keep it out.",
        },
        { who: "P", text: "Do you see that man in the courtroom today?" },
        { who: "W", text: "Yes. The defendant, at the table, in the blue tie." },
        {
          who: "P",
          text: "Did you see his face clearly, and did he look nervous, and did he leave in a car?",
          objection: "compound",
          explain:
            "Three questions in one. A single yes or no would be unclear about which part it answers. Courts control the form of questions under FRE 611(a).",
          answer: [{ who: "W", text: "Yes." }],
          afterSustained: [{ who: "P", text: "One at a time. Did you see his face clearly?" }, { who: "W", text: "Yes, for a few seconds." }],
        },
        { who: "P", text: "How did he seem to you?" },
        {
          who: "W",
          text: "Unsteady. He looked drunk to me.",
          trap:
            "Overruled. Whether someone seemed drunk is a classic lay opinion, rationally based on what the witness saw (FRE 701).",
        },
        {
          who: "P",
          text: "Does the defendant's brother also have a criminal record?",
          objection: "relevance",
          alsoOk: ["prejudice", "character"],
          explain:
            "The brother's record makes no fact of consequence in this case more or less probable (FRE 401), so it is not admissible (FRE 402). It is also unfairly prejudicial (FRE 403).",
          answer: [{ who: "W", text: "I think so, yes." }],
          afterSustained: [{ who: "P", text: "Withdrawn." }],
        },
        { who: "P", text: "Nothing further, Your Honor." },
      ],
    },

    {
      id: "harlow-response",
      type: "response",
      title: "Harlow v. Pratt: answer the objection",
      caseName: "Harlow v. Pratt (civil, made up)",
      setup:
        "Same crash at 4th and Maple. Pratt admits he was driving but says the pickup belonged to his cousin, so the cousin's insurer should pay. You represent Harlow.",
      youAre: "Harlow's lawyer. Defense counsel, Mr. Brandt, will object. When he does, pick the best response.",
      speakers: {
        J: { name: "The Court", voice: 0, pitch: 0.8 },
        YOU: { name: "You (plaintiff's counsel)", voice: 1, pitch: 1.0 },
        DC: { name: "Mr. Brandt (defense counsel)", voice: 2, pitch: 0.9 },
        O: { name: "Officer Dahl (witness)", voice: 3, pitch: 1.15 },
        D: { name: "Jordan Pratt (defendant)", voice: 2, pitch: 1.05 },
      },
      lines: [
        { who: "J", text: "Proceed, counsel." },
        { who: "YOU", text: "Officer Dahl, when did you get to the crash?" },
        { who: "O", text: "About four minutes after the 911 call." },
        { who: "YOU", text: "What was Mr. Harlow doing when you arrived?" },
        { who: "O", text: "Shaking and crying, holding his arm. It was bleeding." },
        {
          who: "YOU",
          text: "What did Mr. Harlow say to you?",
          objectedBy: "DC",
          ground: "hearsay",
          options: [
            {
              text: "Excited utterance, Your Honor. He was still shaking and bleeding from the crash four minutes earlier.",
              correct: true,
              why: "You laid the foundation: a startling event and a declarant still under its stress. FRE 803(2) admits the statement.",
            },
            {
              text: "It's not hearsay. Mr. Harlow is a party.",
              correct: false,
              why: "FRE 801(d)(2) covers a party's statement only when it is offered against that party. You are offering your own client's statement, so it does not apply.",
            },
            {
              text: "Hearsay is allowed in civil cases.",
              correct: false,
              why: "The hearsay rule applies in civil and criminal cases alike (FRE 1101(b), 802).",
            },
          ],
          answer: [{ who: "O", text: "He said, \"That truck never even slowed down.\"" }],
        },
        { who: "J", text: "Call your next witness." },
        { who: "YOU", text: "Plaintiff calls the defendant, Jordan Pratt." },
        {
          who: "YOU",
          text: "Mr. Pratt, you were looking at your phone when you entered the intersection, weren't you?",
          objectedBy: "DC",
          ground: "leading",
          options: [
            {
              text: "Your Honor, Mr. Pratt is the adverse party. Leading is allowed.",
              correct: true,
              why: "FRE 611(c)(2) says the court should ordinarily allow leading questions when a party calls an adverse party.",
            },
            {
              text: "This is cross-examination.",
              correct: false,
              why: "You called him, so this is direct. You still win, but under FRE 611(c)(2), not 611(c)(1).",
            },
            {
              text: "I'll rephrase.",
              correct: false,
              why: "You don't have to give up the question. FRE 611(c)(2) lets you lead an adverse party.",
            },
          ],
          answer: [{ who: "D", text: "I glanced at it, yes." }],
        },
        {
          who: "YOU",
          text: "Two days before the crash, your mechanic told you your brakes were worn, correct?",
          objectedBy: "DC",
          ground: "hearsay",
          options: [
            {
              text: "It's not offered for its truth. It shows Mr. Pratt was on notice about his brakes.",
              correct: true,
              why: "A statement is hearsay only if offered to prove the truth of the matter asserted (FRE 801(c)(2)). Offered to show notice, it is not hearsay.",
            },
            {
              text: "It's a statement against interest.",
              correct: false,
              why: "FRE 804(b)(3) requires an unavailable declarant and a statement against the declarant's own interest. Neither fits the mechanic.",
            },
            {
              text: "It's a business record.",
              correct: false,
              why: "FRE 803(6) covers records kept in the course of regular business, with a foundation. An oral comment from the mechanic is not a record.",
            },
          ],
          answer: [{ who: "D", text: "He said they were getting low." }],
        },
        {
          who: "YOU",
          text: "After the crash, you told Ms. Reyes your insurance would cover everything, didn't you?",
          objectedBy: "DC",
          ground: "insurance",
          options: [
            {
              text: "It's offered to prove Mr. Pratt owned the truck, which he disputes. It's not offered to prove negligence.",
              correct: true,
              why: "FRE 411 bars insurance evidence to prove negligence, but the court may admit it for another purpose, such as proving ownership or control. Pratt disputes ownership, so that purpose is live. Expect a limiting instruction.",
            },
            {
              text: "It shows he was careless. People with insurance take more risks.",
              correct: false,
              why: "That is exactly the purpose FRE 411 forbids.",
            },
            {
              text: "It shows the witness is biased.",
              correct: false,
              why: "Bias is a permitted purpose under FRE 411, but nothing here suggests Pratt is biased because of insurance. The ownership dispute is your real purpose.",
            },
          ],
          answer: [{ who: "D", text: "I said something like that." }],
        },
        { who: "YOU", text: "Nothing further." },
      ],
    },
  ];

  var api = { GROUNDS: GROUNDS, SCENES: SCENES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else {
    root.GROUNDS = GROUNDS;
    root.SCENES = SCENES;
  }
})(this);
