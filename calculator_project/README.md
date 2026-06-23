# ⚡ FlaskCalc — Full-Stack Calculator Web Application

A modern, production-quality calculator web application built with **Python Flask** (backend) and **Vanilla HTML / CSS / JavaScript** (frontend). All arithmetic is processed server-side via a REST API, and results are fetched asynchronously without any page reloads.

---

## 📁 Project Structure

```
calculator_project/
│
├── app.py                  ← Flask server (routes + calculation logic)
│
├── templates/
│   └── index.html          ← Main HTML page (served by Flask)
│
├── static/
│   ├── style.css           ← All CSS (design tokens, dark mode, animations)
│   └── script.js           ← All JavaScript (Fetch API, history, keyboard shortcuts)
│
├── requirements.txt        ← Python dependencies
└── README.md               ← You are here!
```

---

## 🚀 Quick Start

### Prerequisites
- Python 3.8 or newer (check with `python --version`)
- pip (comes with Python)

---

### Step 1 — Navigate to the project folder

```bash
cd calculator_project
```

---

### Step 2 — (Recommended) Create a virtual environment

A virtual environment keeps dependencies isolated from your global Python installation.

**Windows:**
```bash
python -m venv venv
venv\Scripts\activate
```

**macOS / Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

You should see `(venv)` in your terminal prompt once activated.

---

### Step 3 — Install dependencies

```bash
pip install -r requirements.txt
```

This installs **Flask 3.0.3** (the only dependency).

---

### Step 4 — Run the Flask server

```bash
python app.py
```

You should see output similar to:

```
 * Running on http://0.0.0.0:5000
 * Debug mode: on
```

---

### Step 5 — Open the app in your browser

Navigate to: **http://127.0.0.1:5000**

---

## 🧮 Supported Operations

| Symbol | Operation      | Example          |
|--------|----------------|------------------|
| `+`    | Addition       | 10 + 5 = **15**  |
| `-`    | Subtraction    | 10 - 5 = **5**   |
| `*`    | Multiplication | 10 × 5 = **50**  |
| `/`    | Division       | 10 ÷ 4 = **2.5** |
| `%`    | Modulus        | 10 % 3 = **1**   |
| `^`    | Power          | 2 ^ 10 = **1024**|

---

## ✨ Features

| Feature | Details |
|---------|---------|
| **Async API calls** | Uses the Fetch API — no page reloads |
| **Dark / Light mode** | Toggle with the 🌙 button; preference saved in `localStorage` |
| **Calculation history** | Last 50 calculations stored in `localStorage` |
| **Keyboard shortcuts** | `Enter` → calculate · `Escape` → reset |
| **Loading spinner** | Shown while waiting for the API response |
| **Input validation** | Client-side + server-side with friendly error messages |
| **Division-by-zero** | Gracefully handled on the server |
| **Responsive design** | Works on mobile, tablet, and desktop |
| **Accessibility** | ARIA labels, keyboard navigation, screen-reader live regions |

---

## 🔌 How Frontend Communicates with Backend

```
Browser (JavaScript)                Flask Server (Python)
─────────────────────               ──────────────────────
User clicks "Calculate"
       │
       ▼
validateForm()           ← Checks fields are not empty
       │
       ▼
fetch("/calculate", {    ──POST──►  @app.route("/calculate")
  method: "POST",                        │
  headers: {                             ▼
    "Content-Type":           perform_calculation(num1, num2, op)
    "application/json"                   │
  },                                     ▼
  body: JSON.stringify({      Returns JSON: { success, result, expression }
    num1, num2, operation               │
  })                         ◄──────────┘
})
       │
       ▼
response.json()          ← Parses JSON from server
       │
       ▼
showResult() / showError()   ← Updates DOM dynamically
       │
       ▼
addToHistory()           ← Saves to localStorage
```

---

## 🛠️ API Reference

### `POST /calculate`

**Request body (JSON):**
```json
{
  "num1": 10,
  "num2": 4,
  "operation": "/"
}
```

**Success response (`200 OK`):**
```json
{
  "success": true,
  "result": 2.5,
  "expression": "10 ÷ 4 = 2.5"
}
```

**Error response (`400 Bad Request`):**
```json
{
  "success": false,
  "error": "Division by zero is not allowed."
}
```

---

## 🖼️ Screenshot Description

- **Header** — Gradient "FlaskCalc" brand title with ⚡ icon and dark-mode toggle button (🌙/☀️).
- **Calculator Card** — Two number inputs side-by-side with a circular operation badge (e.g. `÷`) between them. Below: operation dropdown, Calculate (purple gradient) and Reset (outlined) buttons.
- **Result Section** — Green card showing the full expression (monospace font) and the result in large bold text with a pop animation.
- **Error Section** — Red card with ⚠️ icon and descriptive error message.
- **History Card** — Sticky sidebar listing recent calculations with expression, result, and timestamp. "Clear All" button at the top-right.
- **Dark Mode** — Deep navy background, glowing borders, all components adapt automatically.

---

## ❓ Troubleshooting

| Problem | Solution |
|---------|---------|
| `ModuleNotFoundError: No module named 'flask'` | Run `pip install -r requirements.txt` |
| Port 5000 already in use | Change the port in `app.py`: `app.run(port=5001)` |
| Changes to CSS/JS not reflected | Hard-refresh the browser: `Ctrl + Shift + R` |
| `venv` not activating on Windows | Run PowerShell as Administrator, then: `Set-ExecutionPolicy RemoteSigned` |

---

## 📄 License

MIT — free to use, modify, and distribute.
