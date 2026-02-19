// ProctorX Extension Background Service v2.0
// Advanced Proctoring with Screenshot Capture & Activity Monitoring

let activeExamId = null;
let activeStudentId = null;
let apiToken = null;
let isProctoring = false;
let screenshotInterval = null;
let violationCount = 0;

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log("ProctorX Background received:", request.type);

    switch (request.type) {
        case "INIT_EXAM":
            activeExamId = request.examId;
            activeStudentId = request.studentId;
            apiToken = request.token;
            isProctoring = true;
            violationCount = 0;
            startProctoring();
            console.log("🔒 ProctorX Shield ACTIVE for Exam:", activeExamId);
            sendResponse({ status: "initialized" });
            break;

        case "STOP_EXAM":
            stopProctoring();
            sendResponse({ status: "stopped" });
            break;

        case "VIOLATION":
            reportViolation(request.detail, request.metadata);
            sendResponse({ status: "reported" });
            break;

        case "SCREENSHOT":
            captureScreenshot(request.reason);
            sendResponse({ status: "captured" });
            break;
    }

    return true; // Keep message channel open for async response
});

// Tab switch detection
chrome.tabs.onActivated.addListener(async (activeInfo) => {
    if (!isProctoring || !activeExamId) return;

    try {
        const tab = await chrome.tabs.get(activeInfo.tabId);
        if (!tab.url || !tab.url.includes(`localhost:5173/exam/${activeExamId}`)) {
            reportViolation("TAB_SWITCH", { newTabUrl: tab.url?.substring(0, 50) || "unknown" });
            captureScreenshot("TAB_SWITCH");
        }
    } catch (e) {
        console.error("Tab detection error:", e);
    }
});

// Window focus detection
chrome.windows.onFocusChanged.addListener((windowId) => {
    if (!isProctoring) return;

    if (windowId === chrome.windows.WINDOW_ID_NONE) {
        reportViolation("WINDOW_LOST_FOCUS", { timestamp: new Date().toISOString() });
    }
});

// Start proctoring session
function startProctoring() {
    console.log("Starting proctoring session...");

    // Periodic screenshot capture (every 30 seconds)
    screenshotInterval = setInterval(() => {
        captureScreenshot("PERIODIC_CHECK");
    }, 30000);

    // Store session info
    chrome.storage.local.set({
        proctorSession: {
            examId: activeExamId,
            studentId: activeStudentId,
            startTime: new Date().toISOString(),
            violations: []
        }
    });
}

// Stop proctoring session
function stopProctoring() {
    console.log("Stopping proctoring session...");
    isProctoring = false;
    activeExamId = null;
    activeStudentId = null;
    apiToken = null;

    if (screenshotInterval) {
        clearInterval(screenshotInterval);
        screenshotInterval = null;
    }
}

// Capture screenshot of current tab
async function captureScreenshot(reason) {
    if (!isProctoring || !apiToken) return;

    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab) return;

        const dataUrl = await chrome.tabs.captureVisibleTab(null, {
            format: "jpeg",
            quality: 60
        });

        // Send screenshot to backend
        await fetch("http://localhost:8080/proctor/snapshot", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${apiToken}`
            },
            body: JSON.stringify({
                studentId: activeStudentId,
                examId: activeExamId,
                imageData: dataUrl,
                reason: reason,
                source: "EXTENSION"
            })
        });

        console.log(`📸 Screenshot captured: ${reason}`);

    } catch (err) {
        console.error("Screenshot capture failed:", err);
    }
}

// Report violation to backend
async function reportViolation(type, metadata = {}) {
    if (!isProctoring || !apiToken) return;

    violationCount++;
    console.warn(`⚠️ Violation #${violationCount}: ${type}`, metadata);

    try {
        const response = await fetch("http://localhost:8080/proctor/log", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${apiToken}`
            },
            body: JSON.stringify({
                studentId: activeStudentId,
                examId: activeExamId,
                activity: type,
                metadata: JSON.stringify(metadata),
                source: "EXTENSION"
            })
        });

        const data = await response.json();

        // Check for auto-submit trigger
        if (data.autoSubmit) {
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs[0]) {
                    chrome.tabs.sendMessage(tabs[0].id, {
                        type: "AUTO_SUBMIT_TRIGGERED",
                        score: data.currentScore
                    });
                }
            });
        }

        // Store violation locally
        chrome.storage.local.get("proctorSession", (result) => {
            if (result.proctorSession) {
                result.proctorSession.violations.push({
                    type: type,
                    time: new Date().toISOString(),
                    metadata: metadata
                });
                chrome.storage.local.set({ proctorSession: result.proctorSession });
            }
        });

    } catch (err) {
        console.error("Failed to report violation:", err);
    }
}

// Badge update to show violation count
function updateBadge() {
    if (violationCount > 0) {
        chrome.action.setBadgeText({ text: String(violationCount) });
        chrome.action.setBadgeBackgroundColor({ color: "#ef4444" });
    } else {
        chrome.action.setBadgeText({ text: "" });
    }
}

// Periodic badge update
setInterval(updateBadge, 1000);
