/**
 * script.js — Calculator Frontend Logic
 * ========================================
 * Responsibilities:
 *   - Listen to form submit and send data to the Flask /calculate API
 *   - Display results or errors in the UI without page reload (Fetch API)
 *   - Manage calculation history in localStorage
 *   - Toggle dark / light mode (persisted in localStorage)
 *   - Support keyboard shortcuts: Enter → calculate, Escape → reset
 *   - Update the operation badge between the two number inputs
 *   - Show / hide a loading spinner during API calls
 *
 * No external libraries are used — pure vanilla JavaScript (ES6+).
 */

"use strict";

/* ═══════════════════════════════════════════════════════════════════════════
   CONSTANTS & CONFIGURATION
   ═══════════════════════════════════════════════════════════════════════════ */

/** Maximum number of history entries to keep in localStorage */
const HISTORY_LIMIT = 50;

/** localStorage keys */
const LS_HISTORY_KEY   = "flaskCalc_history";
const LS_DARKMODE_KEY  = "flaskCalc_darkMode";

/** Map operation symbols to human-readable display icons for the badge */
const OP_ICON_MAP = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
  "%": "%",
  "^": "^",
};


/* ═══════════════════════════════════════════════════════════════════════════
   DOM REFERENCES
   (Cached once at startup — avoids repeated querySelector calls)
   ═══════════════════════════════════════════════════════════════════════════ */
const body             = document.getElementById("app-body");
const form             = document.getElementById("calculator-form");
const num1Input        = document.getElementById("num1");
const num2Input        = document.getElementById("num2");
const operationSelect  = document.getElementById("operation");
const opBadge          = document.getElementById("op-badge");
const calcBtn          = document.getElementById("calculate-btn");
const resetBtn         = document.getElementById("reset-btn");

// Loading indicator
const loadingEl        = document.getElementById("loading-indicator");

// Result section
const resultSection    = document.getElementById("result-section");
const resultExpression = document.getElementById("result-expression");
const resultValue      = document.getElementById("result-value");

// Error section
const errorSection     = document.getElementById("error-section");
const errorMessage     = document.getElementById("error-message");

// History
const historyList      = document.getElementById("history-list");
const historyEmpty     = document.getElementById("history-empty");
const clearHistoryBtn  = document.getElementById("clear-history-btn");

// Dark mode toggle
const darkModeToggle   = document.getElementById("dark-mode-toggle");
const themeIcon        = document.getElementById("theme-icon");


/* ═══════════════════════════════════════════════════════════════════════════
   STATE
   ═══════════════════════════════════════════════════════════════════════════ */

/** @type {boolean} — true while a fetch request is in-flight */
let isLoading = false;

/** @type {Array<{expression:string, result:number|string, timestamp:number}>} */
let history = [];


/* ═══════════════════════════════════════════════════════════════════════════
   UTILITY FUNCTIONS
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Shows an element by removing the `hidden` attribute.
 * @param {HTMLElement} el
 */
function show(el) {
  el.removeAttribute("hidden");
}

/**
 * Hides an element by adding the `hidden` attribute.
 * @param {HTMLElement} el
 */
function hide(el) {
  el.setAttribute("hidden", "");
}

/**
 * Clears all validation styling from the input fields.
 */
function clearValidationStyles() {
  num1Input.classList.remove("is-invalid");
  num2Input.classList.remove("is-invalid");
  operationSelect.classList.remove("is-invalid");
}

/**
 * Hides both the result and error sections.
 */
function clearFeedback() {
  hide(resultSection);
  hide(errorSection);
  clearValidationStyles();
}

/**
 * Formats a Date object into a readable short time string, e.g. "10:45 AM".
 * @param {Date} date
 * @returns {string}
 */
function formatTime(date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/**
 * Formats a number for display:
 * - Integers shown without decimal point.
 * - Floats truncated to 10 significant digits to avoid floating-point noise.
 * @param {number} num
 * @returns {string}
 */
function formatNumber(num) {
  if (Number.isInteger(num)) return num.toString();
  // Use toPrecision to avoid very long floats, then parseFloat strips trailing zeros
  return parseFloat(num.toPrecision(10)).toString();
}


/* ═══════════════════════════════════════════════════════════════════════════
   VALIDATION
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Validates the form fields before submitting.
 * Marks invalid fields with the "is-invalid" CSS class.
 *
 * @returns {{ valid: boolean, errorMsg?: string }}
 */
function validateForm() {
  const val1 = num1Input.value.trim();
  const val2 = num2Input.value.trim();
  const op   = operationSelect.value;

  let valid    = true;
  let errorMsg = "";

  // Check first number
  if (val1 === "" || isNaN(Number(val1))) {
    num1Input.classList.add("is-invalid");
    valid    = false;
    errorMsg = "Please enter a valid number in the First Number field.";
  }

  // Check second number
  if (val2 === "" || isNaN(Number(val2))) {
    num2Input.classList.add("is-invalid");
    valid    = false;
    // Only overwrite errorMsg if not already set
    errorMsg = errorMsg || "Please enter a valid number in the Second Number field.";
  }

  // Check operation
  if (!op) {
    operationSelect.classList.add("is-invalid");
    valid    = false;
    errorMsg = errorMsg || "Please select an operation.";
  }

  return { valid, errorMsg };
}


/* ═══════════════════════════════════════════════════════════════════════════
   UI FEEDBACK HELPERS
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Displays the loading spinner and disables the Calculate button.
 */
function showLoading() {
  isLoading = true;
  show(loadingEl);
  hide(resultSection);
  hide(errorSection);
  calcBtn.disabled = true;
  calcBtn.innerHTML = `<span class="btn-icon" aria-hidden="true">⏳</span> Calculating…`;
}

/**
 * Hides the loading spinner and re-enables the Calculate button.
 */
function hideLoading() {
  isLoading = false;
  hide(loadingEl);
  calcBtn.disabled = false;
  calcBtn.innerHTML = `<span class="btn-icon" aria-hidden="true">⚡</span> Calculate`;
}

/**
 * Displays a successful calculation result in the result section.
 * @param {number|string} result     — the numeric result
 * @param {string}        expression — the human-readable expression, e.g. "3 + 4 = 7"
 */
function showResult(result, expression) {
  resultExpression.textContent = expression;
  resultValue.textContent      = formatNumber(result);
  show(resultSection);
  hide(errorSection);
}

/**
 * Displays an error message in the error section.
 * @param {string} msg — the error message to show
 */
function showError(msg) {
  errorMessage.textContent = msg;
  show(errorSection);
  hide(resultSection);
}


/* ═══════════════════════════════════════════════════════════════════════════
   HISTORY MANAGEMENT
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Loads the calculation history from localStorage.
 * Called once on page load.
 */
function loadHistory() {
  try {
    const raw = localStorage.getItem(LS_HISTORY_KEY);
    history = raw ? JSON.parse(raw) : [];
  } catch {
    // If JSON is corrupt, reset gracefully
    history = [];
  }
  renderHistory();
}

/**
 * Saves the current history array to localStorage.
 */
function saveHistory() {
  try {
    localStorage.setItem(LS_HISTORY_KEY, JSON.stringify(history));
  } catch {
    // localStorage might be disabled or full — fail silently
    console.warn("Could not save history to localStorage.");
  }
}

/**
 * Adds a new entry to the top of the history array.
 * Trims to HISTORY_LIMIT entries.
 *
 * @param {string}        expression
 * @param {number|string} result
 */
function addToHistory(expression, result) {
  const entry = {
    expression,
    result,
    timestamp: Date.now(),
  };

  // Prepend the new entry
  history.unshift(entry);

  // Keep only the most recent HISTORY_LIMIT entries
  if (history.length > HISTORY_LIMIT) {
    history = history.slice(0, HISTORY_LIMIT);
  }

  saveHistory();
  renderHistory();
}

/**
 * Clears all history entries from state and localStorage.
 */
function clearHistory() {
  history = [];
  saveHistory();
  renderHistory();
}

/**
 * Re-renders the entire history list from the `history` array.
 * Shows the empty-state placeholder when the list is empty.
 */
function renderHistory() {
  // Remove all existing history item nodes (but keep the empty-state div)
  const existingItems = historyList.querySelectorAll(".history-item");
  existingItems.forEach((el) => el.remove());

  if (history.length === 0) {
    // Show the empty-state placeholder
    show(historyEmpty);
    return;
  }

  // Hide the empty-state placeholder
  hide(historyEmpty);

  // Create a document fragment for efficient DOM insertion
  const fragment = document.createDocumentFragment();

  history.forEach((entry, index) => {
    const item = document.createElement("div");
    item.className = "history-item";
    item.setAttribute("role", "listitem");
    item.setAttribute("aria-label", entry.expression);

    // Stagger the animation delay so items appear one after another
    item.style.animationDelay = `${index * 30}ms`;

    item.innerHTML = `
      <div class="history-item-icon" aria-hidden="true">🧮</div>
      <div class="history-item-body">
        <div class="history-item-expr">${escapeHtml(entry.expression)}</div>
        <div class="history-item-result">${escapeHtml(formatNumber(entry.result))}</div>
      </div>
      <div class="history-item-time">${formatTime(new Date(entry.timestamp))}</div>
    `;

    fragment.appendChild(item);
  });

  // Insert items after the empty-state div (which is the first child)
  historyList.appendChild(fragment);
}

/**
 * Escapes HTML special characters to prevent XSS when inserting data into innerHTML.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
  return String(str).replace(/[&<>"']/g, (ch) => map[ch]);
}


/* ═══════════════════════════════════════════════════════════════════════════
   DARK MODE
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Applies the preferred theme based on localStorage (or system preference).
 * Called once on page load.
 */
function initTheme() {
  // Check localStorage first; fall back to system preference
  const savedMode = localStorage.getItem(LS_DARKMODE_KEY);

  if (savedMode === "dark") {
    enableDarkMode();
  } else if (savedMode === "light") {
    enableLightMode();
  } else {
    // No preference saved — honour the OS setting
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (prefersDark) enableDarkMode();
    else             enableLightMode();
  }
}

function enableDarkMode() {
  body.classList.remove("light-mode");
  body.classList.add("dark-mode");
  themeIcon.textContent = "☀️";        // Show sun icon → click to go light
}

function enableLightMode() {
  body.classList.remove("dark-mode");
  body.classList.add("light-mode");
  themeIcon.textContent = "🌙";        // Show moon icon → click to go dark
}

function toggleTheme() {
  const isDark = body.classList.contains("dark-mode");
  if (isDark) {
    enableLightMode();
    localStorage.setItem(LS_DARKMODE_KEY, "light");
  } else {
    enableDarkMode();
    localStorage.setItem(LS_DARKMODE_KEY, "dark");
  }
}


/* ═══════════════════════════════════════════════════════════════════════════
   OPERATION BADGE UPDATER
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Updates the operation badge circle (between the two number inputs)
 * to reflect the currently selected operation symbol.
 */
function updateOpBadge() {
  const op = operationSelect.value;
  opBadge.textContent = op ? (OP_ICON_MAP[op] || op) : "?";

  // Brief scale animation to draw the user's eye
  opBadge.style.transform = "scale(1.3)";
  setTimeout(() => { opBadge.style.transform = ""; }, 200);
}


/* ═══════════════════════════════════════════════════════════════════════════
   RESET HANDLER
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Clears all form fields and removes any result/error feedback.
 */
function resetCalculator() {
  // Reset form fields
  form.reset();
  opBadge.textContent = "?";

  // Hide feedback sections
  clearFeedback();

  // Re-focus the first input for better UX
  num1Input.focus();
}


/* ═══════════════════════════════════════════════════════════════════════════
   CALCULATE — FETCH API CALL
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Collects form values, sends them to the Flask /calculate endpoint via
 * the Fetch API, and displays the result or error in the UI.
 *
 * This function is async — it does NOT block the browser's UI thread.
 * The page never reloads (SPA-like behaviour).
 */
async function calculate() {
  // Guard: don't allow concurrent requests
  if (isLoading) return;

  // Clear any previous feedback
  clearFeedback();

  // 1. Validate inputs client-side first
  const { valid, errorMsg } = validateForm();
  if (!valid) {
    showError(errorMsg);
    return;
  }

  // 2. Read form values
  const num1      = parseFloat(num1Input.value.trim());
  const num2      = parseFloat(num2Input.value.trim());
  const operation = operationSelect.value;

  // 3. Show loading state
  showLoading();

  try {
    // 4. POST request to Flask backend
    const response = await fetch("/calculate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Optional: tell Flask we accept JSON back
        "Accept": "application/json",
      },
      // Serialise our payload as JSON
      body: JSON.stringify({ num1, num2, operation }),
    });

    // 5. Parse the JSON response
    const data = await response.json();

    // 6. Handle the response
    if (response.ok && data.success) {
      // ── SUCCESS ────────────────────────────────────────────────────────
      showResult(data.result, data.expression);
      addToHistory(data.expression, data.result);

    } else {
      // ── API returned an error (e.g. division by zero) ──────────────────
      showError(data.error || "An unexpected error occurred. Please try again.");
    }

  } catch (networkError) {
    // ── Network failure (server down, CORS, etc.) ──────────────────────
    console.error("Network error:", networkError);
    showError(
      "Could not reach the server. Please make sure the Flask app is running and try again."
    );
  } finally {
    // Always hide the loading indicator, even if there was an error
    hideLoading();
  }
}


/* ═══════════════════════════════════════════════════════════════════════════
   EVENT LISTENERS
   ═══════════════════════════════════════════════════════════════════════════ */

// ── Form submit → calculate (prevents page reload) ────────────────────────
form.addEventListener("submit", (event) => {
  event.preventDefault();  // Stop the default HTML form submission
  calculate();
});

// ── Reset button ─────────────────────────────────────────────────────────
resetBtn.addEventListener("click", resetCalculator);

// ── Operation select → update badge ──────────────────────────────────────
operationSelect.addEventListener("change", updateOpBadge);

// ── Clear history button ──────────────────────────────────────────────────
clearHistoryBtn.addEventListener("click", clearHistory);

// ── Dark-mode toggle ──────────────────────────────────────────────────────
darkModeToggle.addEventListener("click", toggleTheme);

// ── Keyboard shortcuts ────────────────────────────────────────────────────
document.addEventListener("keydown", (event) => {
  // Enter key → calculate (only when an input or select is focused or no element focused)
  if (event.key === "Enter" && !event.shiftKey) {
    // Avoid double-triggering when the focused element is the Calculate button itself
    if (document.activeElement !== calcBtn) {
      event.preventDefault();
      calculate();
    }
  }

  // Escape key → reset the calculator
  if (event.key === "Escape") {
    resetCalculator();
  }
});

// ── Live input validation feedback (clear error on re-type) ──────────────
[num1Input, num2Input].forEach((input) => {
  input.addEventListener("input", () => {
    // Remove invalid class once the user starts correcting their input
    input.classList.remove("is-invalid");

    // If both error section is visible and the field now looks valid, clear the error
    if (!errorSection.hasAttribute("hidden")) {
      const val = input.value.trim();
      if (val !== "" && !isNaN(Number(val))) {
        hide(errorSection);
      }
    }
  });
});

operationSelect.addEventListener("change", () => {
  operationSelect.classList.remove("is-invalid");
});


/* ═══════════════════════════════════════════════════════════════════════════
   INITIALISATION
   Called once when the DOM is fully loaded.
   ═══════════════════════════════════════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", () => {
  initTheme();       // Apply saved or system-preferred theme
  loadHistory();     // Populate history list from localStorage
  updateOpBadge();   // Ensure badge shows current select value

  // Auto-focus the first input on load for keyboard accessibility
  num1Input.focus();

  console.info(
    "%cFlaskCalc loaded ✔",
    "color: #6366f1; font-weight: 700; font-size: 14px;"
  );
  console.info("Tip: Press Enter to calculate, Escape to reset.");
});
