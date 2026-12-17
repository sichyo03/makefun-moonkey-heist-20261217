"use strict";
/* MOONKEY HEIST — scoring.js
   Ghost ratings, mission score breakdown, unlock persistence.
   A perfect ghost run (never spotted, never caught, all loot, fast)
   earns the S rank; the museum keeps your best score per gallery. */
window.MK = window.MK || {};

MK.Scoring = (function () {
  var STORAGE_KEY = "moonkey-heist-save-v1";

  var RANKS = [
    { grade: "S", label: "GHOST", minScore: 2400, color: "#ffd94a" },
    { grade: "A", label: "SHADOW", minScore: 1900, color: "#9fe8ff" },
    { grade: "B", label: "PROWLER", minScore: 1400, color: "#a8e063" },
    { grade: "C", label: "CAT BURGLAR", minScore: 0, color: "#ffb37a" }
  ];

  function defaultSave() {
    return {
      unlocked: 1,
      bestScores: {},
      bestGrades: {},
      totalScore: 0,
      missionsCleared: 0
    };
  }

  function loadSave() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      var parsed = JSON.parse(raw);
      var save = defaultSave();
      if (typeof parsed.unlocked === "number") save.unlocked = parsed.unlocked;
      if (parsed.bestScores) save.bestScores = parsed.bestScores;
      if (parsed.bestGrades) save.bestGrades = parsed.bestGrades;
      if (typeof parsed.totalScore === "number") save.totalScore = parsed.totalScore;
      if (typeof parsed.missionsCleared === "number") {
        save.missionsCleared = parsed.missionsCleared;
      }
      save.unlocked = Math.max(1, Math.min(MK.missionCount(), save.unlocked));
      return save;
    } catch (err) {
      return defaultSave();
    }
  }

  function storeSave(save) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (err) {
      /* Private mode or quota: the heist continues without saving. */
    }
  }

  function gradeForScore(score) {
    for (var i = 0; i < RANKS.length; i++) {
      if (score >= RANKS[i].minScore) return RANKS[i];
    }
    return RANKS[RANKS.length - 1];
  }

  function gradeRank(grade) {
    var order = { S: 4, A: 3, B: 2, C: 1 };
    return order[grade] || 0;
  }

  /* Full breakdown so the results screen can show every line. */
  function scoreMission(stats, mission) {
    var lines = [];
    var base = 1000;
    lines.push({ label: "Moonkey stolen", points: base });

    var lootPoints = stats.lootValue;
    lines.push({
      label: "Loot gems (" + stats.lootCount + "/" + mission.loot.length + ")",
      points: lootPoints
    });

    var ghostBonus = 0;
    if (stats.timesSpotted === 0 && stats.caught === 0) {
      ghostBonus = 700;
      lines.push({ label: "Ghost bonus — never seen", points: ghostBonus });
    } else if (stats.caught === 0) {
      ghostBonus = 250;
      lines.push({ label: "Clean escape — never caught", points: ghostBonus });
    }

    var timeBonus = 0;
    if (stats.time < mission.parTime) {
      timeBonus = Math.round((mission.parTime - stats.time) * 8);
      lines.push({
        label: "Speed bonus (par " + formatTime(mission.parTime) + ")",
        points: timeBonus
      });
    }

    var toolBonus = (stats.pebblesLeft + stats.smokeLeft + stats.empLeft) * 25;
    if (toolBonus > 0) {
      lines.push({ label: "Unused tools", points: toolBonus });
    }

    var caughtPenalty = stats.caught * 300;
    if (caughtPenalty > 0) {
      lines.push({
        label: "Caught x" + stats.caught,
        points: -caughtPenalty
      });
    }

    var spottedPenalty = Math.min(400, stats.timesSpotted * 80);
    if (spottedPenalty > 0) {
      lines.push({
        label: "Spotted x" + stats.timesSpotted,
        points: -spottedPenalty
      });
    }

    var total = 0;
    lines.forEach(function (line) { total += line.points; });
    total = Math.max(100, total);

    return {
      lines: lines,
      total: total,
      grade: gradeForScore(total),
      ghost: stats.timesSpotted === 0 && stats.caught === 0
    };
  }

  function recordResult(save, missionIndex, result) {
    var key = String(missionIndex);
    var previousBest = save.bestScores[key] || 0;
    var isNewBest = result.total > previousBest;
    if (isNewBest) save.bestScores[key] = result.total;
    var previousGrade = save.bestGrades[key];
    if (!previousGrade || gradeRank(result.grade.grade) > gradeRank(previousGrade)) {
      save.bestGrades[key] = result.grade.grade;
    }
    save.unlocked = Math.max(
      save.unlocked,
      Math.min(MK.missionCount(), missionIndex + 2)
    );
    save.missionsCleared += 1;
    var total = 0;
    Object.keys(save.bestScores).forEach(function (k) {
      total += save.bestScores[k];
    });
    save.totalScore = total;
    storeSave(save);
    return { isNewBest: isNewBest, previousBest: previousBest };
  }

  function formatTime(seconds) {
    var s = Math.max(0, Math.floor(seconds));
    var m = Math.floor(s / 60);
    var rest = s % 60;
    return m + ":" + (rest < 10 ? "0" : "") + rest;
  }

  function formatScore(points) {
    return String(Math.round(points)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function rankTable() {
    return RANKS.slice();
  }

  return {
    loadSave: loadSave,
    storeSave: storeSave,
    scoreMission: scoreMission,
    recordResult: recordResult,
    gradeForScore: gradeForScore,
    formatTime: formatTime,
    formatScore: formatScore,
    rankTable: rankTable
  };
})();
