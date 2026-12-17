"use strict";
/* MOONKEY HEIST — input.js
   Keyboard + mouse. Movement is WASD/arrows, Shift sneaks (quiet),
   holding nothing runs loud, C toggles crouch, click throws a
   pebble at the cursor, Q smoke, E EMP, P pause, R restart,
   H help, M mute, Enter/Space confirm, 1-6 mission select. */
window.MK = window.MK || {};

MK.Input = (function () {
  var keys = {};
  var pressedQueue = [];
  var mouse = { x: 640, y: 400, down: false, clicked: false };
  var canvas = null;

  var PREVENT_DEFAULT = [
    "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"
  ];

  function attach(canvasElement) {
    canvas = canvasElement;
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    canvas.addEventListener("contextmenu", function (event) {
      event.preventDefault();
    });
    window.addEventListener("blur", function () {
      keys = {};
    });
  }

  function onKeyDown(event) {
    if (PREVENT_DEFAULT.indexOf(event.code) !== -1) {
      event.preventDefault();
    }
    MK.Audio.unlock();
    if (!event.repeat) {
      pressedQueue.push(event.code);
    }
    keys[event.code] = true;
  }

  function onKeyUp(event) {
    keys[event.code] = false;
  }

  function toLogical(event) {
    var rect = canvas.getBoundingClientRect();
    var scaleX = MK.WORLD_W / rect.width;
    var scaleY = MK.WORLD_H / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY
    };
  }

  function onMouseMove(event) {
    var pos = toLogical(event);
    mouse.x = pos.x;
    mouse.y = pos.y;
  }

  function onMouseDown(event) {
    MK.Audio.unlock();
    var pos = toLogical(event);
    mouse.x = pos.x;
    mouse.y = pos.y;
    mouse.down = true;
    mouse.clicked = true;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  function isDown(code) {
    return !!keys[code];
  }

  function anyDown(codes) {
    for (var i = 0; i < codes.length; i++) {
      if (keys[codes[i]]) return true;
    }
    return false;
  }

  /* Consume one-shot key presses queued since the last frame. */
  function drainPressed() {
    var drained = pressedQueue;
    pressedQueue = [];
    return drained;
  }

  function consumeClick() {
    if (!mouse.clicked) return null;
    mouse.clicked = false;
    return { x: mouse.x, y: mouse.y };
  }

  function moveVector() {
    var x = 0;
    var y = 0;
    if (anyDown(["KeyA", "ArrowLeft"])) x -= 1;
    if (anyDown(["KeyD", "ArrowRight"])) x += 1;
    if (anyDown(["KeyW", "ArrowUp"])) y -= 1;
    if (anyDown(["KeyS", "ArrowDown"])) y += 1;
    if (x !== 0 && y !== 0) {
      var inv = 1 / Math.sqrt(2);
      x *= inv;
      y *= inv;
    }
    return { x: x, y: y, active: x !== 0 || y !== 0 };
  }

  function sneaking() {
    return anyDown(["ShiftLeft", "ShiftRight"]);
  }

  function mousePosition() {
    return { x: mouse.x, y: mouse.y };
  }

  /* Test hook: synthetic presses for headless verification. */
  function simulatePress(code) {
    pressedQueue.push(code);
  }

  function simulateHold(code, down) {
    keys[code] = !!down;
  }

  function simulateClick(x, y) {
    mouse.x = x;
    mouse.y = y;
    mouse.clicked = true;
  }

  return {
    attach: attach,
    isDown: isDown,
    anyDown: anyDown,
    drainPressed: drainPressed,
    consumeClick: consumeClick,
    moveVector: moveVector,
    sneaking: sneaking,
    mousePosition: mousePosition,
    simulatePress: simulatePress,
    simulateHold: simulateHold,
    simulateClick: simulateClick
  };
})();
