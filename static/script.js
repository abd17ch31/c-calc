
// ==========================================
// NEON CALCULATOR - MAIN JAVASCRIPT
// ==========================================


// ==========================================
// BASIC CALCULATOR ELEMENTS
// ==========================================

const screen = document.getElementById("screen");
const historyDisplay = document.getElementById("history");
const buttons = document.querySelectorAll(".buttons button");

const historyList = document.getElementById("history-list");
const clearHistoryButton = document.getElementById("clear-history");

const calculatorView = document.getElementById("calculator-view");
const historyView = document.getElementById("history-view");

const historyToggle = document.getElementById("history-toggle");
const backToggle = document.getElementById("back-toggle");

let expression = "";
let justCalculated = false;
let lastCalculationExpression = null;

let calculationHistory = JSON.parse(
    localStorage.getItem("neonCalcHistory")
) || [];


// ==========================================
// BASIC SCREEN UPDATE
// ==========================================

function updateScreen() {
    screen.value = expression || "0";
}


// ==========================================
// BASIC PERCENTAGE ENGINE
// ==========================================

function processPercentage(input) {

    input = input.replace(
        /(\d+(?:\.\d+)?)\s*([+-])\s*(\d+(?:\.\d+)?)%/g,
        "($1$2($1*$3/100))"
    );

    input = input.replace(
        /(\d+(?:\.\d+)?)%\s*(\d+(?:\.\d+)?)/g,
        "($1/100*$2)"
    );

    input = input.replace(
        /(\d+(?:\.\d+)?)%/g,
        "($1/100)"
    );

    return input;
}


// ==========================================
// HISTORY SYSTEM
// ==========================================

function renderHistory() {

    historyList.innerHTML = "";

    if (calculationHistory.length === 0) {

        historyList.innerHTML =
            '<li class="empty-history">No calculations yet</li>';

        return;
    }

    calculationHistory.forEach(item => {

        const li = document.createElement("li");

        const calculation = document.createElement("span");
        const result = document.createElement("strong");

        calculation.textContent = item.expression;
        result.textContent = item.answer;

        li.append(calculation, result);

        li.addEventListener("click", () => {

            expression = String(item.answer);

            lastCalculationExpression = item.expression;

            historyDisplay.textContent =
                item.expression + " =";

            justCalculated = true;

            updateScreen();
            showCalculator();

        });

        historyList.appendChild(li);

    });

}


function addToHistory(originalExpression, answer) {

    calculationHistory.unshift({
        expression: originalExpression,
        answer: answer
    });

    localStorage.setItem(
        "neonCalcHistory",
        JSON.stringify(calculationHistory)
    );

    renderHistory();

}


// ==========================================
// CALCULATOR TYPE NAVIGATION
// ==========================================

let activeCalculator = "basic";

const calculatorPanels = {
    basic: calculatorView,
    scientific: document.getElementById("scientific-view"),
    converter: document.getElementById("converter-view"),
    finance: document.getElementById("finance-view")
};


function showCalculator() {

    historyView.style.display = "none";

    Object.values(calculatorPanels).forEach(panel => {
        panel.style.display = "none";
    });

    calculatorPanels[activeCalculator].style.display = "block";

    historyToggle.style.display =
        activeCalculator === "basic" ? "block" : "none";

    backToggle.style.display = "none";

}


function showHistory() {

    renderHistory();

    Object.values(calculatorPanels).forEach(panel => {
        panel.style.display = "none";
    });

    historyView.style.display = "block";

    historyToggle.style.display = "none";
    backToggle.style.display = "block";

}


historyToggle.addEventListener("click", showHistory);
backToggle.addEventListener("click", showCalculator);


// ==========================================
// BASIC BACKSPACE ANIMATION
// ==========================================

function animateHistoryToScreen(originalExpression) {

    const historyRect = historyDisplay.getBoundingClientRect();
    const screenRect = screen.getBoundingClientRect();

    const historyStyle = getComputedStyle(historyDisplay);
    const screenStyle = getComputedStyle(screen);

    const movingText = document.createElement("div");

    movingText.textContent = originalExpression;

    Object.assign(movingText.style, {

        position: "fixed",
        left: screenRect.left + "px",
        top: historyRect.top + "px",
        width: screenRect.width + "px",
        height: screenRect.height + "px",

        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",

        whiteSpace: "nowrap",
        overflow: "hidden",

        pointerEvents: "none",
        zIndex: "9999",

        fontFamily: screenStyle.fontFamily,
        fontWeight: screenStyle.fontWeight,
        fontSize: historyStyle.fontSize,
        color: historyStyle.color,
        letterSpacing: screenStyle.letterSpacing

    });

    document.body.appendChild(movingText);

    historyDisplay.textContent = "";
    screen.style.opacity = "0";

    const animation = movingText.animate(

        [
            {
                top: historyRect.top + "px",
                fontSize: historyStyle.fontSize,
                color: historyStyle.color
            },

            {
                top: screenRect.top + "px",
                fontSize: screenStyle.fontSize,
                color: screenStyle.color
            }
        ],

        {
            duration: 450,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "forwards"
        }

    );

    animation.onfinish = () => {

        movingText.remove();
        screen.style.opacity = "1";

    };

}


// ==========================================
// BASIC DELETE ENGINE
// ==========================================

function deleteCharacter() {

    if (justCalculated) {

        if (expression.length > 0) {

            expression = expression.slice(0, -1);

            updateScreen();

            return;
        }

        if (lastCalculationExpression !== null) {

            const originalExpression = lastCalculationExpression;

            expression = originalExpression;

            lastCalculationExpression = null;

            justCalculated = false;

            updateScreen();

            animateHistoryToScreen(originalExpression);

            return;
        }

    }

    expression = expression.slice(0, -1);

    justCalculated = false;

    updateScreen();

}


// ==========================================
// BASIC CALCULATION ENGINE
// ==========================================

function calculate() {

    if (!expression) return;

    try {

        const originalExpression = expression;

        let result = expression
            .replace(/×/g, "*")
            .replace(/÷/g, "/")
            .replace(/−/g, "-");

        result = processPercentage(result);

        if (!/^[0-9+\-*/.()\s]+$/.test(result)) {
            throw new Error("Invalid expression");
        }

        const answer = Function(
            '"use strict"; return (' + result + ')'
        )();

        if (!Number.isFinite(answer)) {
            throw new Error("Invalid calculation");
        }

        const formattedAnswer = Number(
            answer.toPrecision(12)
        );

        lastCalculationExpression = originalExpression;

        historyDisplay.textContent =
            originalExpression + " =";

        addToHistory(
            originalExpression,
            formattedAnswer
        );

        expression = String(formattedAnswer);

        justCalculated = true;

        updateScreen();

    } catch (error) {

        screen.value = "Error";

        expression = "";
        justCalculated = false;

    }

}


// ==========================================
// BASIC BUTTONS
// ==========================================

buttons.forEach(button => {

    button.addEventListener("click", () => {

        const value = button.textContent.trim();

        if (value === "AC") {

            expression = "";

            historyDisplay.textContent = "";

            lastCalculationExpression = null;

            justCalculated = false;

        }

        else if (value === "DEL") {

            deleteCharacter();

            return;

        }

        else if (value === "=") {

            calculate();

            return;

        }

        else {

            if (justCalculated) {

                if (/[0-9.]/.test(value)) {

                    expression = "";

                    historyDisplay.textContent = "";

                }

                justCalculated = false;

            }

            expression += value;

        }

        updateScreen();

    });

});


// ==========================================
// BASIC KEYBOARD SUPPORT
// ==========================================

document.addEventListener("keydown", event => {

    if (
        activeCalculator !== "basic" ||
        historyView.style.display !== "none"
    ) {
        return;
    }

    const key = event.key;

    if (
        /^[0-9.]$/.test(key) ||
        ["+", "-", "*", "/", "%"].includes(key)
    ) {

        event.preventDefault();

        let value = key;

        if (key === "*") value = "×";
        if (key === "/") value = "÷";
        if (key === "-") value = "−";

        if (justCalculated) {

            if (/[0-9.]/.test(key)) {

                expression = "";
                historyDisplay.textContent = "";

            }

            justCalculated = false;

        }

        expression += value;

        updateScreen();

    }

    else if (key === "Enter") {

        event.preventDefault();

        calculate();

    }

    else if (key === "Backspace") {

        event.preventDefault();

        deleteCharacter();

    }

    else if (key === "Escape") {

        expression = "";

        historyDisplay.textContent = "";

        lastCalculationExpression = null;

        justCalculated = false;

        updateScreen();

    }

});


// ==========================================
// CLEAR BASIC HISTORY
// ==========================================

clearHistoryButton.addEventListener("click", () => {

    calculationHistory = [];

    localStorage.removeItem("neonCalcHistory");

    renderHistory();

});


// ==========================================
// TAB SWITCHING
// ==========================================

document.querySelectorAll(".calc-tab").forEach(tab => {

    tab.addEventListener("click", () => {

        document.querySelectorAll(".calc-tab").forEach(item => {
            item.classList.remove("active");
        });

        tab.classList.add("active");

        activeCalculator = tab.dataset.tab;

        showCalculator();

    });

});


// ==========================================
// SCIENTIFIC CALCULATOR ELEMENTS
// ==========================================

const sciScreen = document.getElementById("sci-screen");
const sciHistory = document.getElementById("sci-history");

const sciButtons = document.querySelectorAll("[data-sci]");
const angleButtons = document.querySelectorAll(".angle-btn");

let sciExpression = "";
let sciAngleMode = "DEG";
let sciJustCalculated = false;


// ==========================================
// SCIENTIFIC SCREEN
// ==========================================

function updateSciScreen() {

    sciScreen.value = sciExpression || "0";

}


// ==========================================
// SCIENTIFIC ANGLE MODE
// ==========================================

angleButtons.forEach(button => {

    button.addEventListener("click", () => {

        angleButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        sciAngleMode = button.dataset.angle;

    });

});


// ==========================================
// SCIENTIFIC MATH FUNCTIONS
// ==========================================

function getSciScope() {

    const toRadians = value =>
        sciAngleMode === "DEG"
            ? value * Math.PI / 180
            : value;

    const fromRadians = value =>
        sciAngleMode === "DEG"
            ? value * 180 / Math.PI
            : value;

    return {

        sin: value => Math.sin(toRadians(value)),

        cos: value => Math.cos(toRadians(value)),

        tan: value => Math.tan(toRadians(value)),

        asin: value => fromRadians(Math.asin(value)),

        acos: value => fromRadians(Math.acos(value)),

        atan: value => fromRadians(Math.atan(value)),

        sqrt: Math.sqrt,

        square: value => value * value,

        log: Math.log10,

        ln: Math.log,

        pi: Math.PI,

        e: Math.E

    };

}


// ==========================================
// SCIENTIFIC CALCULATION
// ==========================================

function calculateScientific() {

    if (!sciExpression) return;

    try {

        let result = sciExpression;

        result = result
            .replace(/×/g, "*")
            .replace(/÷/g, "/")
            .replace(/−/g, "-");

        result = result.replace(
            /(\d+(?:\.\d+)?)%/g,
            "($1/100)"
        );

        if (!/^[0-9+\-*/().!^,\sA-Za-z]+$/.test(result)) {
            throw new Error("Invalid expression");
        }

        const answer = math.evaluate(
            result,
            getSciScope()
        );

        if (
            typeof answer !== "number" ||
            !Number.isFinite(answer)
        ) {
            throw new Error("Invalid result");
        }

        const formattedAnswer = Number(
            answer.toPrecision(12)
        );

        sciHistory.textContent =
            sciExpression + " =";

        sciExpression = String(formattedAnswer);

        sciJustCalculated = true;

        updateSciScreen();

    } catch (error) {

        sciScreen.value = "Error";

        sciExpression = "";

        sciJustCalculated = false;

    }

}


// ==========================================
// SCIENTIFIC BUTTON FUNCTIONS
// ==========================================

sciButtons.forEach(button => {

    button.addEventListener("click", () => {

        const action = button.dataset.sci;

        if (action === "clear") {

            sciExpression = "";

            sciHistory.textContent = "";

            sciJustCalculated = false;

        }

        else if (action === "delete") {

            sciExpression = sciExpression.slice(0, -1);

            sciJustCalculated = false;

        }

        else if (action === "calculate") {

            calculateScientific();

            return;

        }

        else {

            if (sciJustCalculated) {

                if (
                    /^(?:[0-9.]|00)$/.test(action) ||
                    action === "pi" ||
                    action === "e"
                ) {

                    sciExpression = "";

                    sciHistory.textContent = "";

                }

                sciJustCalculated = false;

            }

            const functions = {

                sin: "sin(",
                cos: "cos(",
                tan: "tan(",

                asin: "asin(",
                acos: "acos(",
                atan: "atan(",

                sqrt: "sqrt(",
                square: "^2",

                log: "log(",
                ln: "ln(",

                power: "^",

                pi: "pi",
                e: "e",

                open: "(",
                close: ")",

                factorial: "!",

                percent: "%",

                divide: "÷",
                multiply: "×",
                subtract: "−",
                add: "+",

                decimal: ".",

                "00": "00",

                0: "0",
                1: "1",
                2: "2",
                3: "3",
                4: "4",
                5: "5",
                6: "6",
                7: "7",
                8: "8",
                9: "9"

            };

            if (functions[action] !== undefined) {

                sciExpression += functions[action];

            }

        }

        updateSciScreen();

    });

});


// ==========================================
// SCIENTIFIC KEYBOARD SUPPORT
// ==========================================

document.addEventListener("keydown", event => {

    if (
        activeCalculator !== "scientific" ||
        historyView.style.display !== "none"
    ) {
        return;
    }

    const key = event.key;

    if (
        /^[0-9.]$/.test(key) ||
        ["+", "-", "*", "/", "%", "(", ")", "^", "!"].includes(key)
    ) {

        event.preventDefault();

        let value = key;

        if (key === "*") value = "×";
        if (key === "/") value = "÷";
        if (key === "-") value = "−";

        if (sciJustCalculated) {

            if (/^[0-9.]$/.test(key)) {

                sciExpression = "";

                sciHistory.textContent = "";

            }

            sciJustCalculated = false;

        }

        sciExpression += value;

        updateSciScreen();

    }

    else if (key === "Enter") {

        event.preventDefault();

        calculateScientific();

    }

    else if (key === "Backspace") {

        event.preventDefault();

        sciExpression = sciExpression.slice(0, -1);

        sciJustCalculated = false;

        updateSciScreen();

    }

    else if (key === "Escape") {

        sciExpression = "";

        sciHistory.textContent = "";

        sciJustCalculated = false;

        updateSciScreen();

    }

});


// ==========================================
// INITIALIZE
// ==========================================

renderHistory();
updateScreen();
updateSciScreen();
showCalculator();


// ==========================================
// UNIT CONVERTER ENGINE
// ==========================================

const categorySelect = document.getElementById("conversion-category");
const fromValue = document.getElementById("convert-from-value");
const fromUnit = document.getElementById("convert-from-unit");
const toUnit = document.getElementById("convert-to-unit");
const conversionResult = document.getElementById("conversion-result");

const conversionUnits = {
    length: {
        Meter: 1,
        Kilometer: 1000,
        Centimeter: 0.01,
        Millimeter: 0.001,
        Mile: 1609.344,
        Yard: 0.9144,
        Foot: 0.3048,
        Inch: 0.0254
    },

    weight: {
        Kilogram: 1,
        Gram: 0.001,
        Milligram: 0.000001,
        Pound: 0.45359237,
        Ounce: 0.0283495,
        Tonne: 1000
    },

    area: {
        "Square Meter": 1,
        "Square Kilometer": 1000000,
        "Square Centimeter": 0.0001,
        Hectare: 10000,
        Acre: 4046.856,
        "Square Foot": 0.092903
    },

    volume: {
        Liter: 1,
        Milliliter: 0.001,
        "Cubic Meter": 1000,
        "US Gallon": 3.78541,
        "US Cup": 0.236588
    },

    speed: {
        "Meter/Second": 1,
        "Kilometer/Hour": 0.277778,
        "Mile/Hour": 0.44704,
        Knot: 0.514444
    },

    time: {
        Second: 1,
        Minute: 60,
        Hour: 3600,
        Day: 86400,
        Week: 604800
    },

    data: {
        Byte: 1,
        Kilobyte: 1024,
        Megabyte: 1024 ** 2,
        Gigabyte: 1024 ** 3,
        Terabyte: 1024 ** 4
    }
};


// Populate unit dropdowns
function populateUnits() {

    const category = categorySelect.value;

    const units = category === "temperature"
        ? ["Celsius", "Fahrenheit", "Kelvin"]
        : Object.keys(conversionUnits[category]);

    fromUnit.innerHTML = "";
    toUnit.innerHTML = "";

    units.forEach(unit => {

        fromUnit.add(new Option(unit, unit));
        toUnit.add(new Option(unit, unit));

    });

    if (units.length > 1) {
        toUnit.selectedIndex = 1;
    }

    convertUnits();

}


// Temperature conversion
function convertTemperature(value, from, to) {

    let celsius;

    if (from === "Celsius") celsius = value;
    if (from === "Fahrenheit") celsius = (value - 32) * 5 / 9;
    if (from === "Kelvin") celsius = value - 273.15;

    if (to === "Celsius") return celsius;
    if (to === "Fahrenheit") return (celsius * 9 / 5) + 32;
    if (to === "Kelvin") return celsius + 273.15;

}


// Main conversion function
function convertUnits() {

    const value = parseFloat(fromValue.value);

    if (Number.isNaN(value)) {
        conversionResult.textContent = "0";
        return;
    }

    const category = categorySelect.value;
    const from = fromUnit.value;
    const to = toUnit.value;

    let result;

    if (category === "temperature") {

        result = convertTemperature(value, from, to);

    } else {

        const units = conversionUnits[category];

        result = value * units[from] / units[to];

    }

    conversionResult.textContent =
        Number(result.toPrecision(10)).toString();

}


// Event listeners
categorySelect.addEventListener("change", populateUnits);

fromValue.addEventListener("input", convertUnits);
fromUnit.addEventListener("change", convertUnits);
toUnit.addEventListener("change", convertUnits);


// Initialize converter
populateUnits();


// ==========================================
// FINANCE CALCULATOR
// ==========================================

// Finance tab switching
const financeTabs = document.querySelectorAll(".finance-tab");

const financePanels = {
    emi: document.getElementById("emi-calculator"),
    interest: document.getElementById("interest-calculator"),
    gst: document.getElementById("gst-calculator")
};

financeTabs.forEach(tab => {
    tab.addEventListener("click", () => {

        financeTabs.forEach(btn => btn.classList.remove("active"));
        tab.classList.add("active");

        Object.values(financePanels).forEach(panel => {
            panel.style.display = "none";
        });

        financePanels[tab.dataset.finance].style.display = "block";
    });
});


// ==========================================
// EMI CALCULATOR
// ==========================================

document.getElementById("calculate-emi").addEventListener("click", () => {

    const principal = Number(document.getElementById("loan-amount").value);
    const annualRate = Number(document.getElementById("loan-rate").value);
    const years = Number(document.getElementById("loan-years").value);

    const result = document.getElementById("emi-result");

    if (principal <= 0 || annualRate < 0 || years <= 0) {
        result.textContent = "Please enter valid loan details.";
        return;
    }

    const monthlyRate = annualRate / 12 / 100;
    const months = years * 12;

    const emi = monthlyRate === 0
        ? principal / months
        : principal * monthlyRate *
          Math.pow(1 + monthlyRate, months) /
          (Math.pow(1 + monthlyRate, months) - 1);

    const totalPayment = emi * months;
    const totalInterest = totalPayment - principal;

    result.innerHTML = `
        Monthly EMI: ₹${emi.toFixed(2)}<br>
        Principal: ₹${principal.toFixed(2)}<br>
        Total Interest: ₹${totalInterest.toFixed(2)}<br>
        Total Payment: ₹${totalPayment.toFixed(2)}
    `;
});


// ==========================================
// INTEREST CALCULATOR
// ==========================================

document.getElementById("calculate-interest").addEventListener("click", () => {

    const principal = Number(document.getElementById("interest-principal").value);
    const rate = Number(document.getElementById("interest-rate").value);
    const time = Number(document.getElementById("interest-time").value);
    const type = document.getElementById("interest-type").value;

    const result = document.getElementById("interest-result");

    if (principal <= 0 || rate < 0 || time <= 0) {
        result.textContent = "Please enter valid values.";
        return;
    }

    let interest;
    let total;

    if (type === "simple") {
        interest = principal * rate * time / 100;
        total = principal + interest;
    } else {
        total = principal * Math.pow(1 + rate / 100, time);
        interest = total - principal;
    }

    result.innerHTML = `
        Interest: ₹${interest.toFixed(2)}<br>
        Principal: ₹${principal.toFixed(2)}<br>
        Total Amount: ₹${total.toFixed(2)}
    `;
});


// ==========================================
// GST CALCULATOR
// ==========================================

document.getElementById("calculate-gst").addEventListener("click", () => {

    const amount = Number(document.getElementById("gst-amount").value);
    const rate = Number(document.getElementById("gst-rate").value);
    const type = document.getElementById("gst-type").value;

    const result = document.getElementById("gst-result");

    if (amount <= 0) {
        result.textContent = "Please enter a valid amount.";
        return;
    }

    let baseAmount;
    let gstAmount;
    let finalAmount;

    if (type === "add") {
        baseAmount = amount;
        gstAmount = amount * rate / 100;
        finalAmount = amount + gstAmount;
    } else {
        finalAmount = amount;
        baseAmount = amount / (1 + rate / 100);
        gstAmount = finalAmount - baseAmount;
    }

    result.innerHTML = `
        Original Amount: ₹${baseAmount.toFixed(2)}<br>
        GST (${rate}%): ₹${gstAmount.toFixed(2)}<br>
        Final Amount: ₹${finalAmount.toFixed(2)}
    `;
});


// ==========================================
// DARK / LIGHT THEME TOGGLE
// ==========================================

const themeToggle = document.getElementById("theme-toggle");

// Load saved theme
const savedTheme = localStorage.getItem("neonCalcTheme");

if (savedTheme === "light") {
    document.body.classList.add("light-mode");
    themeToggle.textContent = "🌙";
} else {
    themeToggle.textContent = "☀️";
}

// Toggle theme
themeToggle.addEventListener("click", () => {

    document.body.classList.toggle("light-mode");

    const isLight = document.body.classList.contains("light-mode");

    themeToggle.textContent = isLight ? "🌙" : "☀️";

    localStorage.setItem(
        "neonCalcTheme",
        isLight ? "light" : "dark"
    );

});