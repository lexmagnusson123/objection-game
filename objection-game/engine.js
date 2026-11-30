/*
 * Objection! game engine.
 * Pure logic: checks scene files and decides rulings. No screen code here,
 * so the same file runs in the browser and in the Node tests.
 */
(function (root) {
  "use strict";

  var SCENE_TYPES = ["objection", "response"];

  // Check one scene. Returns a list of problems. An empty list means the scene can run.
  // The game never fills in a missing answer key or explanation; it refuses the scene instead.
  function validateScene(scene, grounds) {
    var errors = [];
    if (!scene || typeof scene !== "object") {
      return ["The scene is empty or is not a scene object."];
    }
    if (!isText(scene.id)) errors.push("Missing scene id.");
    if (!isText(scene.title)) errors.push("Missing scene title.");
    if (SCENE_TYPES.indexOf(scene.type) === -1) {
      errors.push(
        "Scene type \"" + scene.type + "\" is outside this game's job. It only runs FRE objection drills (\"objection\" or \"response\")."
      );
    }
    if (!scene.speakers || typeof scene.speakers !== "object") {
      errors.push("Missing the list of speakers.");
    }
    if (!Array.isArray(scene.lines) || scene.lines.length === 0) {
      errors.push("The scene has no lines.");
      return errors;
    }

    var scored = 0;
    walkLines(scene.lines, "Line ", function (line, label) {
      if (!line || typeof line !== "object") {
        errors.push(label + " is not a line object.");
        return;
      }
      if (!isText(line.who)) errors.push(label + " has no speaker.");
      else if (scene.speakers && !scene.speakers[line.who]) {
        errors.push(label + " uses speaker \"" + line.who + "\", who is not in the speaker list.");
      }
      if (!isText(line.text)) errors.push(label + " has no text.");

      if (line.objection !== undefined) {
        scored++;
        if (!grounds[line.objection]) {
          errors.push(
            label + " uses the ground \"" + line.objection + "\", which is not one of this game's Federal Rules of Evidence objections."
          );
        }
        if (!isText(line.explain)) {
          errors.push(label + " is marked objectionable but has no explanation. The game will not make one up.");
        }
        (line.alsoOk || []).forEach(function (g) {
          if (!grounds[g]) errors.push(label + " lists an extra ground \"" + g + "\" that the game does not know.");
        });
      }

      if (line.objectedBy !== undefined) {
        scored++;
        if (scene.speakers && !scene.speakers[line.objectedBy]) {
          errors.push(label + " is objected to by \"" + line.objectedBy + "\", who is not in the speaker list.");
        }
        if (!grounds[line.ground]) {
          errors.push(label + " has an objection ground \"" + line.ground + "\" that the game does not know.");
        }
        if (!Array.isArray(line.options) || line.options.length < 2) {
          errors.push(label + " needs at least two response choices.");
        } else {
          var right = line.options.filter(function (o) { return o && o.correct === true; }).length;
          if (right !== 1) {
            errors.push(label + " must have exactly one correct response choice (it has " + right + ").");
          }
          line.options.forEach(function (o, i) {
            if (!o || !isText(o.text) || !isText(o.why)) {
              errors.push(label + ", choice " + (i + 1) + " needs both text and an explanation.");
            }
          });
        }
      }
    });

    if (scored === 0) errors.push("The scene has nothing to score.");
    return errors;
  }

  function walkLines(lines, prefix, fn) {
    lines.forEach(function (line, i) {
      var label = prefix + (i + 1);
      fn(line, label);
      if (line && Array.isArray(line.answer)) walkLines(line.answer, label + " (answer) line ", fn);
      if (line && Array.isArray(line.afterSustained)) walkLines(line.afterSustained, label + " (after ruling) line ", fn);
      if (line && Array.isArray(line.options)) {
        line.options.forEach(function (o, k) {
          if (o && Array.isArray(o.then)) walkLines(o.then, label + " choice " + (k + 1) + " line ", fn);
        });
      }
    });
  }

  function isText(v) {
    return typeof v === "string" && v.trim().length > 0;
  }

  // The player objected to a line. groundId is what they picked.
  // opts.late = true when the player objects only after the witness started answering.
  // opts.early = true when the player objects to the question, before an objectionable answer is spoken.
  function judgeObjection(line, groundId, grounds, opts) {
    var late = !!(opts && opts.late);
    var early = !!(opts && opts.early);
    if (!groundId) {
      return { status: "ask", message: "Counsel, on what grounds?" };
    }
    var g = grounds[groundId];
    if (!g) {
      return { status: "ask", message: "Counsel, that is not a ground I recognize. On what grounds?" };
    }
    if (line.objection === undefined) {
      return {
        status: "ruled",
        ruling: "Overruled.",
        correct: false,
        points: -50,
        kind: "clean-line",
        message: line.trap || "Nothing in that line was objectionable. Needless objections cost you with the jury.",
      };
    }
    var ok = groundId === line.objection || (line.alsoOk || []).indexOf(groundId) !== -1;
    if (ok && late) {
      return {
        status: "ruled",
        ruling: "Sustained. The answer is stricken, and the jury will disregard it.",
        correct: true,
        points: 50,
        kind: "late",
        message:
          "Right ground, but late. The jury already heard the answer. Object to the question before the witness answers; once the answer is out, you object and move to strike (FRE 103(a)(1)(A)). " + line.explain,
      };
    }
    if (ok && early) {
      return {
        status: "ruled",
        ruling: "Sustained. The witness will not answer.",
        correct: true,
        points: 100,
        kind: "early",
        message:
          "You objected before the witness answered, so the jury never heard it. That's the best time to object, especially to hearsay. " + line.explain,
      };
    }
    if (ok) {
      return {
        status: "ruled",
        ruling: line.isAnswer ? "Sustained. The jury will disregard that answer." : "Sustained.",
        correct: true,
        points: 100,
        kind: "hit",
        message: line.explain,
      };
    }
    var right = grounds[line.objection];
    var wrongNote = (line.wrongGround && line.wrongGround[groundId]) || "";
    return {
      status: "ruled",
      ruling: "Overruled.",
      correct: false,
      points: 0,
      kind: "wrong-ground",
      message:
        (wrongNote ? wrongNote + " " : "") +
        (late ? "Late, and the wrong ground. " : "Right moment, wrong ground. ") + "The ground that works is " + right.label + " (" + right.rule + "). " + line.explain,
    };
  }

  // Opposing counsel objected and the player picked a response.
  function judgeResponse(line, optionIndex) {
    var opt = line.options[optionIndex];
    if (!opt) return { status: "ask", message: "Counsel, your response?" };
    return {
      status: "ruled",
      ruling: opt.ruling || (opt.correct ? "Overruled. The witness may answer." : "Sustained."),
      correct: !!opt.correct,
      points: opt.correct ? 100 : 0,
      kind: opt.correct ? "hit" : "wrong-response",
      message: opt.why,
    };
  }

  // A line went by with no objection.
  function judgeMiss(line, grounds) {
    var g = grounds[line.objection];
    return {
      status: "ruled",
      correct: false,
      points: 0,
      kind: "missed",
      message:
        "Missed objection: " + g.label + " (" + g.rule + "). " + line.explain +
        " If you don't object in time, the issue is usually waived (FRE 103(a)(1)).",
    };
  }

  var api = {
    validateScene: validateScene,
    judgeObjection: judgeObjection,
    judgeResponse: judgeResponse,
    judgeMiss: judgeMiss,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Engine = api;
})(this);
