import { SoundManager } from "./audio.js";
import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const scoreEl = document.getElementById("score");
const waveEl = document.getElementById("wave");
const highScoreEl = document.getElementById("high-score");
const healthFillEl = document.getElementById("health-fill");
const muteBtn = document.getElementById("mute-btn");

const startOverlay = document.getElementById("start-overlay");
const pauseOverlay = document.getElementById("pause-overlay");
const gameoverOverlay = document.getElementById("gameover-overlay");
const finalScoreEl = document.getElementById("final-score");
const finalWaveEl = document.getElementById("final-wave");

const startBtn = document.getElementById("start-btn");
const resumeBtn = document.getElementById("resume-btn");
const restartBtn = document.getElementById("restart-btn");

const sound = new SoundManager();

const game = new Game(canvas, sound, {
  onHudUpdate({ score, highScore, wave, hpPercent }) {
    scoreEl.textContent = score;
    highScoreEl.textContent = highScore;
    waveEl.textContent = wave;
    healthFillEl.style.width = `${hpPercent}%`;
  },
  onPauseChange(isPaused) {
    pauseOverlay.classList.toggle("active", isPaused);
  },
  onGameOver(score, wave) {
    finalScoreEl.textContent = score;
    finalWaveEl.textContent = wave;
    gameoverOverlay.classList.add("active");
  },
});

startBtn.addEventListener("click", () => {
  startOverlay.classList.remove("active");
  game.start();
});

restartBtn.addEventListener("click", () => {
  gameoverOverlay.classList.remove("active");
  game.start();
});

resumeBtn.addEventListener("click", () => {
  game.togglePause();
});

muteBtn.addEventListener("click", () => {
  sound.init();
  const muted = sound.toggleMute();
  muteBtn.textContent = muted ? "🔇" : "🔊";
});

game.startLoop();
