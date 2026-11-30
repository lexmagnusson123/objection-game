/* Objection! game screen code. Uses Engine (engine.js) and GROUNDS/SCENES (data.js). */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  // If a script file is missing, stop with a plain message instead of a blank page.
  if (typeof Engine === "undefined" || typeof SCENES === "undefined" || typeof GROUNDS === "undefined") {
    var menu = $("menu");
    menu.innerHTML = "";
    var msg = document.createElement("p");
    msg.className = "banner";
    msg.textContent = "The game files did not load (engine.js or data.js is missing). Nothing to play until they are back.";
    menu.appendChild(msg);
    return;
  }

  var params = new URLSearchParams(window.location.search);
  var testMode = params.get("test") === "1";

  var allScenes = SCENES.slice();
  if (testMode && window.TEST_SCENES) allScenes = allScenes.concat(window.TEST_SCENES);

  var hasSpeech = "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  var voices = [];
  function loadVoices() {
    if (!hasSpeech) return;
    var list = window.speechSynthesis.getVoices() || [];
    var english = list.filter(function (v) { return /^en/i.test(v.lang); });
    voices = english.length ? english : list;
  }
  if (hasSpeech) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  var SPEEDS = { slow: 0.85, normal: 1.0, fast: 1.2 };
  var speechBroken = false;

  var S = null; // game state
  var speakToken = 0;
  var timers = [];

  // ---------- Menu ----------
  function showMenu() {
    stopAudio();
    S = null;
    $("game").hidden = true;
    $("menu").hidden = false;
    var list = $("scene-list");
    list.innerHTML = "";
    allScenes.forEach(function (scene, i) {
      var problems;
      try { problems = Engine.validateScene(scene, GROUNDS); }
      catch (e) { problems = ["The scene file could not be read: " + e.message]; }
      var li = document.createElement("li");
      li.className = "scene-card" + (problems.length ? " broken" : "");
      var title = (scene && scene.title) || "(untitled scene " + (i + 1) + ")";
      var kind = scene && scene.type === "response" ? "Answer the objection" : "Make the objection";
      li.innerHTML =
        "<h3></h3><p class='kind'></p><p class='setup'></p>";
      setItalicCase(li.querySelector("h3"), title, ":");
      li.querySelector(".kind").textContent = problems.length ? "Can't load this scene" : kind;
      if (problems.length) {
        var ul = document.createElement("ul");
        ul.className = "problems";
        problems.forEach(function (p) {
          var item = document.createElement("li");
          item.textContent = p;
          ul.appendChild(item);
        });
        li.querySelector(".setup").remove();
        li.appendChild(ul);
      } else {
        li.querySelector(".setup").textContent = scene.setup;
        var btn = document.createElement("button");
        btn.className = "primary";
        btn.textContent = "Play";
        btn.addEventListener("click", function () { startScene(scene); });
        li.appendChild(btn);
      }
      list.appendChild(li);
    });
    $("speech-note").hidden = hasSpeech;
    $("test-banner").hidden = !testMode;
  }

  // Case names in italics: the part before the separator ("Harlow v. Pratt" in "Harlow v. Pratt: the eyewitness").
  function setItalicCase(el, text, sep) {
    el.textContent = "";
    var i = text.indexOf(sep);
    if (text.indexOf(" v. ") === -1 || i === -1) { el.textContent = text; return; }
    var em = document.createElement("i");
    em.textContent = text.slice(0, i);
    el.appendChild(em);
    el.appendChild(document.createTextNode(text.slice(i)));
  }

  // ---------- Game ----------
  function startScene(scene) {
    S = {
      scene: scene,
      queue: scene.lines.map(function (l) { return { line: l, isAnswerLine: false }; }),
      current: null,
      windowOpen: false,
      busy: false, // dialog or ruling on screen
      score: 0,
      log: [],
      done: false,
      started: false,
    };
    $("menu").hidden = true;
    $("game").hidden = false;
    setItalicCase($("case-name"), scene.caseName || scene.title, " (");
    $("you-are").textContent = scene.youAre || "";
    $("setup").textContent = scene.setup || "";
    $("transcript").innerHTML = "";
    $("notes").innerHTML = "";
    $("review").hidden = true;
    $("score").textContent = "0";
    $("objection-btn").hidden = scene.type !== "objection";
    $("objection-btn").disabled = true;
    $("start-btn").hidden = false;
    $("start-btn").textContent = "Start the scene";
    $("pause-btn").hidden = true;
    $("pause-btn").textContent = "Pause";
    $("paused-note").hidden = true;
    closeDialogs();
  }

  function begin() {
    if (!S || S.started) return;
    S.started = true;
    $("start-btn").hidden = true;
    $("pause-btn").hidden = false;
    $("objection-btn").disabled = false;
    // Unlock speech on a user click (some browsers require this).
    if (hasSpeech && $("voice-on").checked) window.speechSynthesis.cancel();
    playNext();
  }

  function playNext() {
    if (!S || S.busy || S.paused) return;
    if (S.queue.length === 0) return endScene();
    var item = S.queue.shift();
    S.current = item;
    item.resolved = !!item.resolved; // an answer already ruled on early stays ruled on
    S.windowOpen = true;
    addLine(item.line.who, item.line.text);
    speakCurrent();
  }

  // Speak the current line, then leave a short gap before moving on.
  function speakCurrent() {
    var item = S.current;
    S.phase = "speaking";
    speak(item.line.who, item.line.text, function () {
      S.phase = "gap";
      wait(gapMs(), function () { finishLine(); });
    });
  }

  // ---------- Pause ----------
  function togglePause() {
    if (!S || !S.started || S.done || S.busy) return;
    if (!S.paused) {
      S.paused = true;
      stopAudio();
      $("pause-btn").textContent = "Resume";
      $("paused-note").hidden = false;
      return;
    }
    S.paused = false;
    $("pause-btn").textContent = "Pause";
    $("paused-note").hidden = true;
    if (!S.current) return playNext();
    // Paused mid-line: hear the whole line again. Paused in the gap: finish the gap.
    if (S.phase === "speaking") speakCurrent();
    else wait(gapMs(), function () { finishLine(); });
  }

  function clearPause() {
    if (!S) return;
    S.paused = false;
    $("pause-btn").textContent = "Pause";
    $("paused-note").hidden = true;
  }

  function finishLine() {
    if (!S || S.busy || S.paused) return;
    var item = S.current;
    S.windowOpen = false;
    if (!item) return playNext();
    var line = item.line;

    // Response mode: opposing counsel objects after the question.
    if (line.objectedBy && !item.resolved) {
      return opposingObjects(item);
    }

    // Objection mode: a bad question went by. The player still gets one chance
    // while the witness answers (object and move to strike), so don't score a miss yet.
    if (line.objection !== undefined && !item.resolved) {
      if (Array.isArray(line.answer) && line.answer.length) {
        queueFront(line.answer, item);
        return playNext();
      }
      scoreMiss(item);
    }

    // The witness finished answering a bad question and nobody objected.
    if (item.parent && item.lastOfParent && !item.parent.resolved) {
      scoreMiss(item.parent);
    }
    playNext();
  }

  function scoreMiss(item) {
    var miss = Engine.judgeMiss(item.line, GROUNDS);
    record(item, miss, null);
    addNote("Missed", miss.message);
    item.resolved = true;
  }

  function queueFront(lines, parent) {
    var items = lines.map(function (l, i) {
      return { line: l, isAnswerLine: true, parent: parent || null, lastOfParent: !!parent && i === lines.length - 1 };
    });
    S.queue = items.concat(S.queue);
  }

  // ---------- Player objects ----------
  function playerObjects() {
    if (!S || !S.started || S.done || S.busy || S.scene.type !== "objection") return;
    var item = S.current;
    if (!item || !S.windowOpen) return;
    // Objecting during the answer to a bad question counts against that question, but late.
    var target = item, late = false, early = false;
    if (item.parent && !item.parent.resolved) { target = item.parent; late = true; }
    // Objecting to a clean question whose answer is the problem (hearsay, insurance):
    // the objection counts against the coming answer, before the jury hears it.
    var next = S.queue[0];
    if (!late && item.line.objection === undefined && next && next.line.objection !== undefined &&
        next.line.isAnswer && next.line.who !== item.line.who) {
      target = next;
      early = true;
    }
    if (target.resolved) return;
    S.target = target;
    S.late = late;
    S.early = early;
    S.trapNext = !early && next && next.line.trap && item.line.objection === undefined ? next.line.trap : null;
    S.busy = true;
    stopAudio();
    addLine("YOU_OBJ", "Objection!");
    openGrounds();
  }

  function openGrounds() {
    var box = $("grounds-list");
    box.innerHTML = "";
    Object.keys(GROUNDS).forEach(function (id) {
      var label = document.createElement("label");
      label.className = "ground";
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "ground";
      input.value = id;
      label.appendChild(input);
      var span = document.createElement("span");
      span.textContent = GROUNDS[id].label + " ";
      var rule = document.createElement("small");
      rule.textContent = GROUNDS[id].rule;
      label.appendChild(span);
      label.appendChild(rule);
      box.appendChild(label);
    });
    $("grounds-ask").textContent = "";
    $("grounds-dialog").hidden = false;
    $("state-btn").focus();
  }

  function stateObjection() {
    var picked = document.querySelector("input[name=ground]:checked");
    var item = S.target;
    var late = S.late;
    var early = S.early;
    var result = Engine.judgeObjection(item.line, picked ? picked.value : null, GROUNDS, { late: late, early: early });
    // Objecting to a question whose answer is admissible: explain why the answer would come in.
    if (result.kind === "clean-line" && S.trapNext && !item.line.trap) {
      result.message = "The question is fine, and so is the answer it calls for. " + S.trapNext;
    }
    if (result.status === "ask") {
      $("grounds-ask").textContent = "The Court: " + result.message;
      speak("J", result.message, function () {});
      return;
    }
    $("grounds-dialog").hidden = true;
    var g = GROUNDS[picked.value];
    addLine("YOU_OBJ", "Objection, " + g.label.toLowerCase() + ".");
    item.resolved = true;
    record(item, result, g.label);
    showRuling(result, function () {
      var line = item.line;
      if (late) {
        // Answer struck: drop the rest of it. Otherwise the answer just continues.
        if (result.correct) S.queue = S.queue.filter(function (q) { return q.parent !== item; });
        return;
      }
      if (early) {
        if (result.correct) {
          // The answer never gets out. Counsel moves on.
          S.queue = S.queue.filter(function (q) { return q !== item; });
          var asker = S.current.line.who;
          queueFront(Array.isArray(line.afterSustained) ? line.afterSustained : [{ who: asker, text: "I'll move on." }]);
        }
        // Wrong ground: the answer still comes in, and it's already been ruled on.
        return;
      }
      if (result.correct && Array.isArray(line.afterSustained)) queueFront(line.afterSustained);
      else if (!result.correct && Array.isArray(line.answer)) queueFront(line.answer);
    });
  }

  function withdraw() {
    $("grounds-dialog").hidden = true;
    addLine("YOU_OBJ", "Withdrawn.");
    S.busy = false;
    clearPause();
    finishLine();
  }

  // ---------- Opposing counsel objects ----------
  function opposingObjects(item) {
    S.busy = true;
    var line = item.line;
    var g = GROUNDS[line.ground];
    var text = "Objection, " + g.label.toLowerCase() + ".";
    addLine(line.objectedBy, text);
    speak(line.objectedBy, text, function () {
      addLine("J", "Counsel, your response?");
      speak("J", "Counsel, your response?", function () { openResponses(item); });
    });
  }

  function openResponses(item) {
    var box = $("response-list");
    box.innerHTML = "";
    var order = item.line.options.map(function (_, i) { return i; });
    shuffle(order);
    order.forEach(function (i) {
      var b = document.createElement("button");
      b.className = "choice";
      b.textContent = item.line.options[i].text;
      b.addEventListener("click", function () { chooseResponse(item, i); });
      box.appendChild(b);
    });
    $("response-ground").textContent = GROUNDS[item.line.ground].label + " (" + GROUNDS[item.line.ground].rule + ")";
    $("response-dialog").hidden = false;
    var first = box.querySelector("button");
    if (first) first.focus();
  }

  function chooseResponse(item, i) {
    var result = Engine.judgeResponse(item.line, i);
    if (result.status === "ask") return;
    $("response-dialog").hidden = true;
    addLine("YOU", item.line.options[i].text);
    item.resolved = true;
    record(item, result, item.line.options[i].text);
    showRuling(result, function () {
      var opt = item.line.options[i];
      if (result.correct && Array.isArray(opt.then)) queueFront(opt.then);
      else if (result.correct && Array.isArray(item.line.answer)) queueFront(item.line.answer);
    });
  }

  // ---------- Rulings ----------
  function showRuling(result, then) {
    S.score += result.points;
    $("score").textContent = String(S.score);
    if (result.ruling) addLine("J", result.ruling);
    $("ruling-title").textContent = result.ruling || "";
    $("ruling-title").className = result.correct ? "good" : "bad";
    $("ruling-points").textContent = (result.points > 0 ? "+" : "") + result.points + " points";
    $("ruling-text").textContent = result.message;
    $("ruling").hidden = false;
    S.afterRuling = then;
    speak("J", result.ruling || "", function () {});
    $("continue-btn").focus();
  }

  function continueAfterRuling() {
    $("ruling").hidden = true;
    stopAudio();
    if (S.afterRuling) S.afterRuling();
    S.afterRuling = null;
    S.busy = false;
    S.windowOpen = false;
    clearPause();
    playNext();
  }

  function record(item, result, choice) {
    S.log.push({ line: item.line, result: result, choice: choice });
  }

  function endScene() {
    S.done = true;
    S.current = null;
    $("objection-btn").disabled = true;
    $("pause-btn").hidden = true;
    var scored = S.log;
    var hits = scored.filter(function (r) { return r.result.correct; }).length;
    var possible = countScored(S.scene.lines);
    $("review-summary").textContent =
      "Final score: " + S.score + ". You got " + hits + " of " + possible + " scored moments right.";
    var ul = $("review-list");
    ul.innerHTML = "";
    scored.forEach(function (r) {
      var li = document.createElement("li");
      li.className = r.result.correct ? "good" : "bad";
      var q = document.createElement("p");
      q.className = "quote";
      q.textContent = "“" + r.line.text + "”";
      var verdict = document.createElement("p");
      verdict.className = "verdict";
      verdict.textContent = labelFor(r);
      var why = document.createElement("p");
      why.textContent = r.result.message;
      li.appendChild(q);
      li.appendChild(verdict);
      li.appendChild(why);
      ul.appendChild(li);
    });
    $("review").hidden = false;
    $("review").scrollIntoView({ behavior: "smooth" });
  }

  function countScored(lines) {
    var n = 0;
    lines.forEach(function (l) { if (l.objection !== undefined || l.objectedBy !== undefined) n++; });
    return n;
  }

  function labelFor(r) {
    switch (r.result.kind) {
      case "hit": return "Right (" + r.choice + ")";
      case "missed": return "Missed";
      case "late": return "Late, but struck (" + r.choice + ")";
      case "early": return "Right, before the answer (" + r.choice + ")";
      case "clean-line": return "Objected to a clean line (" + r.choice + ")";
      case "wrong-ground": return "Wrong ground (" + r.choice + ")";
      case "wrong-response": return "Weak response";
      default: return "";
    }
  }

  // ---------- Transcript and notes ----------
  function addLine(who, text) {
    var p = document.createElement("p");
    p.className = "line who-" + who;
    var name = document.createElement("strong");
    var speakers = (S && S.scene.speakers) || {};
    name.textContent = who === "YOU_OBJ" ? "You: " : ((speakers[who] && speakers[who].name) || who) + ": ";
    p.appendChild(name);
    p.appendChild(document.createTextNode(text)); // shown as plain text, never run as code
    var t = $("transcript");
    t.appendChild(p);
    t.scrollTop = t.scrollHeight;
  }

  function addNote(title, text) {
    var div = document.createElement("div");
    div.className = "note";
    var b = document.createElement("strong");
    b.textContent = title + ": ";
    div.appendChild(b);
    div.appendChild(document.createTextNode(text));
    $("notes").prepend(div);
  }

  // ---------- Audio and timing ----------
  function speak(who, text, done) {
    var token = ++speakToken;
    var finish = function () {
      if (token !== speakToken) return;
      speakToken++;
      done();
    };
    var speed = SPEEDS[$("speed").value] || 1;
    var estimate = Math.max(1200, (text.length * 55) / speed);
    if (!hasSpeech || speechBroken || !$("voice-on").checked || !text) {
      wait(estimate, finish);
      return;
    }
    try {
      var started = Date.now();
      var u = new SpeechSynthesisUtterance(text);
      var cfg = (S && S.scene.speakers[who]) || { voice: 0, pitch: 1 };
      if (who === "YOU_OBJ") cfg = { voice: 1, pitch: 1 };
      if (voices.length) u.voice = voices[(cfg.voice || 0) % voices.length];
      u.pitch = cfg.pitch || 1;
      u.rate = speed;
      u.onend = finish;
      // Fix from testing: when the browser has no voices, speech fails at once and
      // the scene raced ahead with no time to read. Now a failure switches to text
      // mode and waits out the normal reading time.
      u.onerror = function (ev) {
        if (token !== speakToken) return; // we cancelled it ourselves
        if (ev && (ev.error === "interrupted" || ev.error === "canceled")) return finish();
        speechBroken = true;
        $("speech-fail").hidden = false;
        wait(Math.max(0, estimate - (Date.now() - started)), finish);
      };
      window.speechSynthesis.speak(u);
      // Backup: some browsers never fire onend.
      wait(estimate * 2 + 3000, finish);
    } catch (e) {
      wait(estimate, finish);
    }
  }

  function stopAudio() {
    speakToken++;
    timers.forEach(clearTimeout);
    timers = [];
    if (hasSpeech) window.speechSynthesis.cancel();
  }

  function wait(ms, fn) {
    timers.push(setTimeout(fn, ms));
  }

  function gapMs() {
    var speed = SPEEDS[$("speed").value] || 1;
    return 1400 / speed;
  }

  function closeDialogs() {
    $("grounds-dialog").hidden = true;
    $("response-dialog").hidden = true;
    $("ruling").hidden = true;
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
  }

  // ---------- Wiring ----------
  $("start-btn").addEventListener("click", begin);
  $("pause-btn").addEventListener("click", togglePause);
  $("objection-btn").addEventListener("click", playerObjects);
  $("state-btn").addEventListener("click", stateObjection);
  $("withdraw-btn").addEventListener("click", withdraw);
  $("continue-btn").addEventListener("click", continueAfterRuling);
  $("menu-btn").addEventListener("click", showMenu);
  $("again-btn").addEventListener("click", function () { if (S) startScene(S.scene); });
  $("back-btn").addEventListener("click", showMenu);

  document.addEventListener("keydown", function (e) {
    if (!S || $("game").hidden) return;
    if (e.key === "p" || e.key === "P") { e.preventDefault(); togglePause(); return; }
    if (e.code === "Space" && $("grounds-dialog").hidden && $("response-dialog").hidden && $("ruling").hidden) {
      e.preventDefault();
      if (!S.started) begin();
      else playerObjects();
    }
  });

  // Test hook so the browser tests can read state. Harmless in normal play.
  window.__objection = { state: function () { return S; }, startScene: startScene };

  showMenu();
})();
