// ProctorX Content Shield v2.0
// Advanced keystroke monitoring, clipboard blocking, and behavior analysis

(function () {
    "use strict";

    console.log("🛡️ ProctorX Content Shield v2.0 Injected");

    let isActive = false;
    let keystrokeBuffer = [];
    let suspiciousPatterns = 0;
    let lastActivityTime = Date.now();

    // Suspicious keystroke patterns (potential cheating indicators)
    const SUSPICIOUS_COMBOS = [
        ["Control", "c"],      // Copy
        ["Control", "v"],      // Paste
        ["Control", "a"],      // Select All
        ["Control", "f"],      // Find
        ["Alt", "Tab"],        // Alt-Tab
        ["Control", "Tab"],    // Switch Tab
        ["F12"],               // DevTools
        ["Control", "Shift", "I"], // DevTools
        ["Control", "Shift", "J"], // Console
        ["Control", "u"],      // View Source
        ["Control", "s"],      // Save
        ["Control", "p"],      // Print
    ];

    // ========================
    // KEYBOARD MONITORING
    // ========================

    let pressedKeys = new Set();

    document.addEventListener("keydown", (e) => {
        pressedKeys.add(e.key);

        // Check for suspicious combinations
        for (const combo of SUSPICIOUS_COMBOS) {
            if (combo.every(key => pressedKeys.has(key))) {
                handleSuspiciousKeyCombo(combo.join("+"), e);
                break;
            }
        }

        // Log keystroke pattern (limited buffer)
        keystrokeBuffer.push({
            key: e.key.length === 1 ? "*" : e.key, // Mask actual characters for privacy
            time: Date.now()
        });

        if (keystrokeBuffer.length > 100) {
            keystrokeBuffer.shift();
        }

        // Detect rapid typing (possible paste from memory)
        detectRapidTyping();

        lastActivityTime = Date.now();
    }, true);

    document.addEventListener("keyup", (e) => {
        pressedKeys.delete(e.key);
    }, true);

    function handleSuspiciousKeyCombo(combo, event) {
        event.preventDefault();
        event.stopPropagation();
        suspiciousPatterns++;

        reportViolation("SUSPICIOUS_KEYCOMBO", { combo: combo });
        showWarning(`Keyboard shortcut "${combo}" blocked!`);
    }

    function detectRapidTyping() {
        if (keystrokeBuffer.length < 10) return;

        const recentKeys = keystrokeBuffer.slice(-10);
        const timeSpan = recentKeys[9].time - recentKeys[0].time;

        // If 10 keys pressed in under 500ms (unrealistic typing speed)
        if (timeSpan < 500) {
            reportViolation("RAPID_INPUT", {
                keysPerSecond: Math.round(10000 / timeSpan),
                note: "Possible paste from memory or automation"
            });
        }
    }

    // ========================
    // CLIPBOARD BLOCKING
    // ========================

    document.addEventListener("copy", (e) => {
        e.preventDefault();
        reportViolation("COPY_ATTEMPT", {});
        showWarning("Copy is disabled during the exam!");
    }, true);

    document.addEventListener("paste", (e) => {
        e.preventDefault();
        reportViolation("PASTE_ATTEMPT", {});
        showWarning("Paste is disabled during the exam!");
    }, true);

    document.addEventListener("cut", (e) => {
        e.preventDefault();
        reportViolation("CUT_ATTEMPT", {});
        showWarning("Cut is disabled during the exam!");
    }, true);

    // ========================
    // CONTEXT MENU BLOCKING
    // ========================

    document.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        reportViolation("RIGHT_CLICK", {});
        showWarning("Right-click is disabled!");
    }, true);

    // ========================
    // FULLSCREEN MONITORING
    // ========================

    document.addEventListener("fullscreenchange", () => {
        if (!document.fullscreenElement) {
            reportViolation("EXIT_FULLSCREEN", {});
            showWarning("⚠️ CRITICAL: Fullscreen mode exited! This violation has been logged.");

            // Request screenshot
            chrome.runtime.sendMessage({ type: "SCREENSHOT", reason: "EXIT_FULLSCREEN" });
        }
    });

    // ========================
    // DEVTOOLS DETECTION
    // ========================

    let devtoolsOpen = false;
    const threshold = 160;

    function checkDevTools() {
        const widthThreshold = window.outerWidth - window.innerWidth > threshold;
        const heightThreshold = window.outerHeight - window.innerHeight > threshold;

        if ((widthThreshold || heightThreshold) && !devtoolsOpen) {
            devtoolsOpen = true;
            reportViolation("DEVTOOLS_DETECTED", {
                method: "size_difference",
                widthDiff: window.outerWidth - window.innerWidth,
                heightDiff: window.outerHeight - window.innerHeight
            });
            showWarning("🚨 Developer Tools detected! This is a serious violation.");
            chrome.runtime.sendMessage({ type: "SCREENSHOT", reason: "DEVTOOLS_DETECTED" });
        } else if (!widthThreshold && !heightThreshold) {
            devtoolsOpen = false;
        }
    }

    setInterval(checkDevTools, 1000);
    window.addEventListener("resize", checkDevTools);

    // Additional devtools detection via debugger
    const detectDebugger = () => {
        const start = performance.now();
        debugger;
        const end = performance.now();
        if (end - start > 100) {
            reportViolation("DEBUGGER_DETECTED", { pauseDuration: end - start });
        }
    };

    // ========================
    // INACTIVITY DETECTION
    // ========================

    setInterval(() => {
        const inactiveTime = Date.now() - lastActivityTime;
        if (inactiveTime > 120000) { // 2 minutes of inactivity
            reportViolation("EXTENDED_INACTIVITY", {
                inactiveSeconds: Math.round(inactiveTime / 1000)
            });
            lastActivityTime = Date.now(); // Reset to avoid spam
        }
    }, 30000);

    // Mouse/touch activity tracker
    ["mousemove", "click", "scroll", "touchstart"].forEach(event => {
        document.addEventListener(event, () => {
            lastActivityTime = Date.now();
        }, { passive: true });
    });

    // ========================
    // TEXT SELECTION MONITORING
    // ========================

    document.addEventListener("selectstart", (e) => {
        // Allow selection within answer inputs
        const target = e.target;
        if (target.tagName !== "INPUT" && target.tagName !== "TEXTAREA" && !target.isContentEditable) {
            e.preventDefault();
        }
    });

    // ========================
    // IFRAME DETECTION
    // ========================

    if (window.self !== window.top) {
        reportViolation("IFRAME_DETECTED", {
            note: "Exam loaded in iframe - possible embedding attack"
        });
    }

    // ========================
    // PRINT BLOCKING
    // ========================

    window.addEventListener("beforeprint", (e) => {
        e.preventDefault();
        reportViolation("PRINT_ATTEMPT", {});
        showWarning("Printing is disabled during the exam!");
    });

    // ========================
    // SYNC WITH REACT APP
    // ========================

    window.addEventListener("message", (event) => {
        if (event.data.type === "PROCTORX_INIT") {
            isActive = true;
            chrome.runtime.sendMessage({
                type: "INIT_EXAM",
                examId: event.data.examId,
                studentId: event.data.studentId,
                token: event.data.token
            });
            console.log("🔒 ProctorX Shield synchronized with exam session");
        }

        if (event.data.type === "PROCTORX_STOP") {
            isActive = false;
            chrome.runtime.sendMessage({ type: "STOP_EXAM" });
        }
    });

    // Listen for auto-submit trigger from background
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.type === "AUTO_SUBMIT_TRIGGERED") {
            showWarning(`🚨 CRITICAL: Violation threshold exceeded (Score: ${request.score}). Exam auto-submitting...`);
            // Trigger auto-submit in React app
            window.postMessage({ type: "PROCTORX_AUTO_SUBMIT", score: request.score }, "*");
        }
    });

    // ========================
    // UI HELPERS
    // ========================

    function showWarning(message) {
        // Remove existing warning
        const existing = document.getElementById("proctorx-warning");
        if (existing) existing.remove();

        const warning = document.createElement("div");
        warning.id = "proctorx-warning";
        warning.innerHTML = `
            <div style="
                position: fixed;
                top: 20px;
                right: 20px;
                background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
                color: white;
                padding: 16px 24px;
                border-radius: 12px;
                font-family: system-ui, -apple-system, sans-serif;
                font-size: 14px;
                font-weight: 600;
                z-index: 999999;
                box-shadow: 0 10px 40px rgba(239, 68, 68, 0.4);
                animation: slideIn 0.3s ease-out;
                display: flex;
                align-items: center;
                gap: 12px;
            ">
                <span style="font-size: 24px;">🛡️</span>
                <span>${message}</span>
            </div>
            <style>
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            </style>
        `;
        document.body.appendChild(warning);

        setTimeout(() => warning.remove(), 5000);
    }

    function reportViolation(type, metadata) {
        if (!isActive) return;

        chrome.runtime.sendMessage({
            type: "VIOLATION",
            detail: type,
            metadata: metadata
        });
    }

    console.log("✅ ProctorX Content Shield fully loaded");
})();
