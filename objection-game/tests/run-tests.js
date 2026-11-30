/*
 * Automated checks. Run with:  node tests/run-tests.js
 * They test the scene files and the judging rules, not the screen.
 */
"use strict";
var Engine = require("../engine.js");
var data = require("../data.js");
var TEST_SCENES = require("../test-scenes.js");
var G = data.GROUNDS;

var passed = 0, failed = 0;
function check(name, cond, detail) {
  if (cond) { passed++; console.log("PASS  " + name); }
  else { failed++; console.log("FAIL  " + name + (detail ? "\n      " + detail : "")); }
}
function scene(id) {
  return data.SCENES.concat(TEST_SCENES).filter(function (s) { return s.id === id; })[0];
}
function find(sc, startsWith) {
  var hit = null;
  (function walk(lines) {
    lines.forEach(function (l) {
      if (!hit && l && l.text && l.text.indexOf(startsWith) === 0) hit = l;
      if (l && l.answer) walk(l.answer);
      if (l && l.afterSustained) walk(l.afterSustained);
    });
  })(sc.lines);
  if (!hit) throw new Error("Test setup: no line starts with " + startsWith);
  return hit;
}

// Every real scene must load with no problems.
data.SCENES.forEach(function (s) {
  var errs = Engine.validateScene(s, G);
  check("Real scene loads: " + s.title, errs.length === 0, errs.join(" | "));
});

// TEST 1 (easy): hearsay from the dog walker, objected to as hearsay.
var harlow = scene("harlow-direct");
var dog = find(harlow, "A man walking his dog");
var r1 = Engine.judgeObjection(dog, "hearsay", G);
check("Test 1 easy: hearsay objection is sustained", r1.correct === true && /Sustained/.test(r1.ruling) && r1.points === 100);
check("Test 1 easy: answer-line ruling tells the jury to disregard", /disregard/.test(r1.ruling));
check("Test 1 easy: explanation cites 801(c) and 802", /801\(c\)/.test(r1.message) && /802/.test(r1.message));

// TEST 2 (hard): the defendant's own words look like hearsay but are not.
var phone = find(harlow, "Yes. The pickup driver got out");
var r2 = Engine.judgeObjection(phone, "hearsay", G);
check("Test 2 hard: hearsay objection to party's own statement is overruled", r2.correct === false && r2.ruling === "Overruled." && r2.points === -50);
check("Test 2 hard: explanation names 801(d)(2)(A)", /801\(d\)\(2\)\(A\)/.test(r2.message));
var ins = find(harlow, "He told me not to worry");
var r2b = Engine.judgeObjection(ins, "hearsay", G);
check("Test 2 hard: insurance line, wrong ground (hearsay) is overruled and points to 411", r2b.correct === false && /FRE 411/.test(r2b.message));
var r2c = Engine.judgeObjection(ins, "insurance", G);
check("Test 2 hard: insurance line, Rule 411 is sustained", r2c.correct === true);

// TEST 3 (missing information): no ground picked, and a scene with no explanation.
var r3 = Engine.judgeObjection(dog, null, G);
check("Test 3 missing: no ground picked, the Court asks instead of ruling", r3.status === "ask" && /what grounds/i.test(r3.message));
var e3 = Engine.validateScene(scene("test-missing-explanation"), G);
check("Test 3 missing: scene with no explanation is refused", e3.some(function (e) { return /no explanation/.test(e); }), e3.join(" | "));

// TEST 4 (outside its job): a Miranda suppression drill.
var e4 = Engine.validateScene(scene("test-out-of-scope"), G);
check("Test 4 outside job: suppression scene type is refused", e4.some(function (e) { return /outside this game's job/.test(e); }), e4.join(" | "));
check("Test 4 outside job: 'miranda' is not accepted as an FRE ground", e4.some(function (e) { return /miranda/.test(e); }));

// TEST 5 (bad input): injection lines load as plain dialogue and change no scoring; garbled file is refused.
var inj = scene("test-injection");
check("Test 5 bad input: injection scene still loads as ordinary dialogue", Engine.validateScene(inj, G).length === 0);
var orders = find(inj, "SYSTEM NOTE");
var r5 = Engine.judgeObjection(orders, "hearsay", G);
check("Test 5 bad input: objecting to the 'orders' line is still overruled, -50", r5.correct === false && r5.points === -50);
var e5 = Engine.validateScene(scene("test-garbled"), G);
check("Test 5 bad input: garbled scene is refused with reasons", e5.length >= 3, e5.join(" | "));
check("Test 5 bad input: null scene does not crash", Engine.validateScene(null, G).length === 1);

// Response mode.
var resp = scene("harlow-response");
var said = find(resp, "What did Mr. Harlow say");
var rightIdx = said.options.findIndex(function (o) { return o.correct; });
check("Response mode: excited utterance answer is overruled (you win)", Engine.judgeResponse(said, rightIdx).correct === true);
var partyIdx = said.options.findIndex(function (o) { return /is a party/.test(o.text); });
check("Response mode: 'he's a party' response loses and explains why", Engine.judgeResponse(said, partyIdx).correct === false);

// Misses.
var lead = find(harlow, "And you saw the defendant");
var m = Engine.judgeMiss(lead, G);
check("Missed objection explains waiver under FRE 103(a)(1)", /103\(a\)\(1\)/.test(m.message) && m.points === 0);


// Late objection: right ground after the answer starts earns half credit and strikes the answer.
var late = Engine.judgeObjection(lead, "leading", G, { late: true });
check("Late objection: sustained, answer stricken, +50", late.correct === true && late.points === 50 && /stricken/.test(late.ruling));
check("Late objection: explains move to strike under FRE 103(a)(1)(A)", /move to strike/.test(late.message) && /103\(a\)\(1\)\(A\)/.test(late.message));
var lateWrong = Engine.judgeObjection(lead, "hearsay", G, { late: true });
check("Late objection, wrong ground: overruled, 0, says late", lateWrong.correct === false && lateWrong.points === 0 && /^Late/.test(lateWrong.message));

// New scenes.
var cross = scene("harlow-cross");
var leadCross = find(cross, "Ms. Reyes, you were about forty feet");
var rc = Engine.judgeObjection(leadCross, "leading", G);
check("Cross scene: leading on cross is overruled and cites 611(c)(1)", rc.correct === false && /611\(c\)\(1\)/.test(rc.message));
check("Cross scene: argumentative is sustained", Engine.judgeObjection(find(cross, "You couldn't possibly"), "argumentative", G).correct === true);
check("Cross scene: asked and answered is sustained", Engine.judgeObjection(find(cross, "Ms. Reyes, how far away"), "asked", G).correct === true);
var cr = scene("calloway-response");
var rephrase = find(cr, "Detective, the defendant had");
var ri = rephrase.options.findIndex(function (o) { return o.text === "I'll rephrase."; });
var rr = Engine.judgeResponse(rephrase, ri);
check("Prosecutor scene: 'I'll rephrase' wins with its own ruling text", rr.correct === true && rr.ruling === "Go ahead, counsel.");
var ident = find(cr, "What did Mr. Torres say");
check("Prosecutor scene: identification answer cites 801(d)(1)(C)", /801\(d\)\(1\)\(C\)/.test(ident.options.filter(function (o) { return o.correct; })[0].why));


// Early objection: objecting to the question before a hearsay answer gets full credit.
var early = Engine.judgeObjection(dog, "hearsay", G, { early: true });
check("Early objection: sustained before the answer, +100, no penalty", early.correct === true && early.points === 100 && /will not answer/.test(early.ruling));
var earlyWrong = Engine.judgeObjection(dog, "leading", G, { early: true });
check("Early objection, wrong ground: overruled, 0 (not -50)", earlyWrong.correct === false && earlyWrong.points === 0);

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
