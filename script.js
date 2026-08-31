/*
  AI Code Execution Sandbox — interactive visualization
  This file only animates the page. It does not call APIs or Docker.
*/

const demo = document.getElementById("demo");
const runBtn = document.getElementById("run-btn");
const resetBtn = document.getElementById("reset-btn");
const statusEl = document.getElementById("status");
const codeEl = document.getElementById("generated-code");
const treeEl = document.getElementById("file-tree");
const terminalEl = document.getElementById("terminal");
const stdoutEl = document.getElementById("stdout");
const sandboxEl = document.getElementById("sandbox");
const emptyEnv = document.getElementById("empty-env");
const destroyCopy = document.getElementById("destroy-copy");
const finale = document.getElementById("finale");
const guards = document.querySelectorAll(".guards li");

// Sample values used by the demo (not generated live).
const SAMPLE_CODE = `import math

result = math.factorial(10)

print(result)`;

const TREE_TEXT = `Temporary Directory
│
└── main.py`;

const TERMINAL_LINES = [
  "> python main.py",
  "",
  "3628800",
  "",
  "Process completed successfully",
];

const STEP_COPY = {
  idle: "Press Run Simulation to watch a request travel from prompt to a temporary container — then disappear.",
  1: "A user asks the AI to solve a problem.",
  2: "The model writes Python — it has not run yet.",
  3: "That code is saved to a temporary workspace.",
  4: "A short-lived container is created just for this run.",
  5: "Hard limits are applied before anything executes.",
  6: "The code runs inside the isolated environment.",
  7: "Only the output is sent back to the application.",
  8: "The container and files are removed. Nothing remains.",
  done: "Simulation complete. The generated code never ran on the main server.",
};

// Track timeouts/intervals so Reset can cancel them instantly.
const timers = [];

function later(fn, ms) {
  const id = setTimeout(fn, ms);
  timers.push(id);
  return id;
}

function clearTimers() {
  timers.forEach((id) => {
    clearTimeout(id);
    clearInterval(id);
  });
  timers.length = 0;
}

function setPhase(phase) {
  demo.dataset.phase = String(phase);
  statusEl.textContent = STEP_COPY[phase] || "";
  scrollToActive(phase);
}

// Keep the current scene on screen so later steps are not missed.
function scrollToActive(phase) {
  const targets = {
    4: sandboxEl,
    5: sandboxEl,
    6: sandboxEl,
    7: document.querySelector('[data-step="7"]'),
    8: sandboxEl,
    done: finale,
  };
  const el = targets[phase];
  if (el && !el.hidden) {
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function typeText(element, text, speed, onDone) {
  element.textContent = "";
  const cursor = document.createElement("span");
  cursor.className = "cursor";
  element.appendChild(cursor);

  let i = 0;
  const id = setInterval(() => {
    if (i >= text.length) {
      clearInterval(id);
      cursor.remove();
      if (onDone) onDone();
      return;
    }

    cursor.insertAdjacentText("beforebegin", text[i]);
    i += 1;
  }, speed);

  timers.push(id);
}

function showTerminal(lines) {
  terminalEl.textContent = "";
  let delay = 0;

  lines.forEach((line) => {
    later(() => {
      terminalEl.textContent += line + "\n";
    }, delay);
    delay += line === "" ? 180 : 420;
  });
}

function resetVisuals() {
  setPhase("idle");
  statusEl.textContent =
    "Press Run Simulation to watch a request travel from prompt to a temporary container — then disappear.";
  codeEl.textContent = "Waiting for the model…";
  treeEl.textContent = "Temporary Directory";
  terminalEl.textContent = "";
  stdoutEl.textContent = "—";
  destroyCopy.textContent = "Waiting for execution to finish…";
  sandboxEl.classList.remove("destroying");
  sandboxEl.hidden = false;
  emptyEnv.hidden = true;
  finale.hidden = true;
  guards.forEach((item) => item.classList.remove("on"));
  runBtn.disabled = false;
  runBtn.textContent = "▶ Run Simulation";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function startSimulation() {
  clearTimers();
  resetVisuals();
  runBtn.disabled = true;
  runBtn.textContent = "Running…";

  // Step 1 — user prompt (~2s)
  later(() => setPhase(1), 200);

  // Step 2 — AI types code (~4s)
  later(() => {
    setPhase(2);
    typeText(codeEl, SAMPLE_CODE, 22);
  }, 2000);

  // Step 3 — temporary workspace (~2s)
  later(() => {
    setPhase(3);
    treeEl.textContent = TREE_TEXT;
  }, 6200);

  // Step 4 — container appears (~2.4s)
  later(() => setPhase(4), 8400);

  // Step 5 — restrictions appear one by one (~3.4s)
  later(() => {
    setPhase(5);
    guards.forEach((item, index) => {
      later(() => item.classList.add("on"), index * 420);
    });
  }, 10800);

  // Step 6 — execute in the terminal (~3.2s)
  later(() => {
    setPhase(6);
    showTerminal(TERMINAL_LINES);
  }, 14200);

  // Step 7 — capture stdout (~2.2s)
  later(() => {
    setPhase(7);
    stdoutEl.textContent = "3628800";
  }, 17600);

  // Step 8 — destroy the environment (~3s)
  later(() => {
    setPhase(8);
    destroyCopy.textContent = "Container destroyed\nTemporary files deleted";
    sandboxEl.classList.add("destroying");
  }, 20000);

  later(() => {
    sandboxEl.hidden = true;
    emptyEnv.hidden = false;
    emptyEnv.scrollIntoView({ behavior: "smooth", block: "center" });
  }, 21000);

  // Done
  later(() => {
    setPhase("done");
    finale.hidden = false;
    runBtn.disabled = false;
    runBtn.textContent = "▶ Run Simulation";
  }, 22800);
}

runBtn.addEventListener("click", startSimulation);

resetBtn.addEventListener("click", () => {
  clearTimers();
  resetVisuals();
});
