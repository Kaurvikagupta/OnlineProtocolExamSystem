// ProctorX Popup Controller
document.addEventListener("DOMContentLoaded", () => {
    updateStatus();
    setInterval(updateStatus, 1000);
});

function updateStatus() {
    chrome.storage.local.get("proctorSession", (result) => {
        const session = result.proctorSession;

        const statusIndicator = document.getElementById("statusIndicator");
        const statusText = document.getElementById("statusText");
        const examId = document.getElementById("examId");
        const duration = document.getElementById("duration");
        const violations = document.getElementById("violations");
        const trustScore = document.getElementById("trustScore");

        if (session && session.examId) {
            // Active session
            statusIndicator.className = "indicator indicator-on";
            statusText.textContent = "Active";
            statusText.parentElement.className = "status-value status-active";

            examId.textContent = `#${session.examId}`;

            // Calculate duration
            const start = new Date(session.startTime);
            const now = new Date();
            const diffMs = now - start;
            const mins = Math.floor(diffMs / 60000);
            const secs = Math.floor((diffMs % 60000) / 1000);
            duration.textContent = `${mins}m ${secs}s`;

            // Violations
            const violationCount = session.violations ? session.violations.length : 0;
            violations.textContent = violationCount;

            if (violationCount > 5) {
                violations.className = "status-value violations-count status-danger";
            } else if (violationCount > 2) {
                violations.className = "status-value violations-count status-warning";
            } else {
                violations.className = "status-value violations-count";
            }

            // Trust Score (simple calculation: 100 - (violations * 10))
            const trust = Math.max(0, 100 - (violationCount * 10));
            trustScore.textContent = `${trust}%`;

            if (trust < 50) {
                trustScore.className = "status-value status-danger";
            } else if (trust < 80) {
                trustScore.className = "status-value status-warning";
            } else {
                trustScore.className = "status-value status-active";
            }

        } else {
            // No active session
            statusIndicator.className = "indicator indicator-off";
            statusText.textContent = "Inactive";
            statusText.parentElement.className = "status-value status-inactive";
            examId.textContent = "--";
            duration.textContent = "--";
            violations.textContent = "0";
            trustScore.textContent = "100%";
            trustScore.className = "status-value status-active";
        }
    });
}
