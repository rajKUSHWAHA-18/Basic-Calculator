"""
app.py - Flask Backend for the Calculator Web Application
==========================================================
This is the main server file. It handles:
  - Serving the HTML page via the "/" route
  - Processing calculation requests via the "/calculate" POST endpoint

To run this app:
  1. Install dependencies: pip install -r requirements.txt
  2. Start the server:     python app.py
  3. Open browser at:     http://127.0.0.1:5000
"""

from flask import Flask, render_template, request, jsonify

# ── App Initialisation ────────────────────────────────────────────────────────
app = Flask(__name__)          # Create a Flask application instance
app.config["DEBUG"] = True     # Enable debug mode for development


# ── Helper: perform_calculation ──────────────────────────────────────────────
def perform_calculation(num1: float, num2: float, operation: str) -> dict:
    """
    Core arithmetic engine.

    Parameters
    ----------
    num1      : The first operand (float).
    num2      : The second operand (float).
    operation : A string symbol: '+', '-', '*', '/', '%', '^'

    Returns
    -------
    A dict with key "result" on success, or "error" on failure.
    """

    # Map each supported operation symbol to a lambda that does the work
    operations = {
        "+": lambda a, b: a + b,
        "-": lambda a, b: a - b,
        "*": lambda a, b: a * b,
        "/": lambda a, b: a / b,     # May raise ZeroDivisionError
        "%": lambda a, b: a % b,     # May raise ZeroDivisionError
        "^": lambda a, b: a ** b,    # Power / exponentiation
    }

    # ── Validate operation symbol ──────────────────────────────────────────
    if operation not in operations:
        return {"error": f"Unsupported operation '{operation}'. "
                         f"Choose one of: +, -, *, /, %, ^"}

    # ── Guard: division / modulus by zero ─────────────────────────────────
    if operation in ("/", "%") and num2 == 0:
        return {"error": "Division by zero is not allowed. "
                         "Please enter a non-zero value for the second number."}

    # ── Guard: extremely large powers (prevent server hang) ───────────────
    if operation == "^" and abs(num2) > 1000:
        return {"error": "Exponent is too large (max ±1000). "
                         "Please enter a smaller value."}

    # ── Perform calculation ────────────────────────────────────────────────
    try:
        result = operations[operation](num1, num2)

        # Convert to int if the result is a whole number (cleaner display)
        if isinstance(result, float) and result.is_integer():
            result = int(result)

        return {"result": result}

    except ZeroDivisionError:
        # Belt-and-suspenders: catch any edge cases not caught above
        return {"error": "Division by zero is not allowed."}

    except OverflowError:
        return {"error": "The result is too large to compute. "
                         "Please use smaller numbers."}

    except Exception as exc:
        # Catch unexpected errors and surface a safe message
        return {"error": f"An unexpected error occurred: {str(exc)}"}


# ── Route: "/" ────────────────────────────────────────────────────────────────
@app.route("/", methods=["GET"])
def index():
    """
    Serves the main calculator HTML page.
    Flask will look for 'index.html' inside the templates/ folder.
    """
    return render_template("index.html")


# ── Route: "/calculate" ───────────────────────────────────────────────────────
@app.route("/calculate", methods=["POST"])
def calculate():
    """
    POST endpoint that accepts JSON and returns a calculation result.

    Expected JSON body:
    {
        "num1"      : <number>,
        "num2"      : <number>,
        "operation" : <string>  → one of +, -, *, /, %, ^
    }

    Success response (HTTP 200):
    {
        "success" : true,
        "result"  : <number>,
        "expression": "3 + 4 = 7"
    }

    Error response (HTTP 400):
    {
        "success" : false,
        "error"   : "<human-readable message>"
    }
    """

    # ── 1. Parse request body ──────────────────────────────────────────────
    data = request.get_json(silent=True)  # silent=True avoids 400 on bad JSON

    if not data:
        return jsonify({"success": False,
                        "error": "Invalid request. Please send JSON data."}), 400

    # ── 2. Extract fields ──────────────────────────────────────────────────
    num1_raw   = data.get("num1")
    num2_raw   = data.get("num2")
    operation  = data.get("operation", "").strip()

    # ── 3. Check required fields are present ──────────────────────────────
    if num1_raw is None or num2_raw is None:
        return jsonify({"success": False,
                        "error": "Both 'num1' and 'num2' are required."}), 400

    if not operation:
        return jsonify({"success": False,
                        "error": "An 'operation' is required."}), 400

    # ── 4. Convert to float (catches non-numeric strings) ─────────────────
    try:
        num1 = float(num1_raw)
        num2 = float(num2_raw)
    except (ValueError, TypeError):
        return jsonify({"success": False,
                        "error": "Both numbers must be valid numeric values."}), 400

    # ── 5. Reject infinities / NaN from the client ────────────────────────
    import math
    if math.isnan(num1) or math.isnan(num2):
        return jsonify({"success": False,
                        "error": "Numbers cannot be NaN."}), 400
    if math.isinf(num1) or math.isinf(num2):
        return jsonify({"success": False,
                        "error": "Numbers cannot be infinite."}), 400

    # ── 6. Run the calculation ─────────────────────────────────────────────
    calc = perform_calculation(num1, num2, operation)

    if "error" in calc:
        # Business-logic errors (e.g. division by zero) → HTTP 400
        return jsonify({"success": False, "error": calc["error"]}), 400

    # ── 7. Build a readable expression string ─────────────────────────────
    # Format numbers: show as int if whole, otherwise as float
    def fmt(n):
        return int(n) if isinstance(n, float) and n.is_integer() else n

    symbol_display = {"^": "^", "/": "÷", "*": "×", "%": "%"}
    op_display = symbol_display.get(operation, operation)
    expression = f"{fmt(num1)} {op_display} {fmt(num2)} = {calc['result']}"

    # ── 8. Return success response ─────────────────────────────────────────
    return jsonify({
        "success"    : True,
        "result"     : calc["result"],
        "expression" : expression
    }), 200


# ── Entry Point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    # host="0.0.0.0" allows access from other devices on the same network
    app.run(host="0.0.0.0", port=5000, debug=True)
