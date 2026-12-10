
let flights = [];
const API_URL = "http://localhost:5000";

// HTML security helper
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Load flights from backend
async function loadFlights() {
    try {
        const response = await fetch(`${API_URL}/flights`);

        if (!response.ok) {
            throw new Error("Failed to load flights");
        }

        flights = await response.json();

        updateDashboard();
        renderHistory();
        renderCalculator();

    } catch (error) {
        console.error("Error loading flights:", error);
        alert("Could not connect to the backend. Make sure server.js is running.");
    }
}

// Navigation
function showPage(page) {
    document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(page).classList.remove("hidden");

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.toggle("active", button.dataset.page === page);
    });

    const titles = {
        dashboard: "Dashboard",
        add: "Add Flight",
        history: "Flight History",
        calculator: "Hours Calculator",
        profile: "My Profile"
    };

    document.getElementById("pageTitle").textContent = titles[page];

    updateDashboard();

    if (page === "history") renderHistory();
    if (page === "calculator") renderCalculator();
}

// Navigation buttons
document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

// Add flight
document.getElementById("flightForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const flight = {
        date: document.getElementById("date").value,
        pilot: document.getElementById("pilot").value.trim(),
        aircraft: document.getElementById("aircraft").value.trim(),
        registration: document.getElementById("registration").value.trim(),
        departure: document.getElementById("departure").value.trim(),
        arrival: document.getElementById("arrival").value.trim(),
        departureTime: document.getElementById("departureTime").value,
        arrivalTime: document.getElementById("arrivalTime").value,
        duration: Number(document.getElementById("duration").value),
        type: document.getElementById("flightType").value,
        remarks: document.getElementById("remarks").value.trim()
    };

    if (!Number.isFinite(flight.duration) || flight.duration <= 0) {
        alert("Please enter a valid flight duration.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/flights`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(flight)
        });

        if (!response.ok) {
            throw new Error("Failed to save flight");
        }

        const savedFlight = await response.json();

        flights.push(savedFlight);

        this.reset();

        alert("Flight saved successfully!");

        showPage("dashboard");

    } catch (error) {
        console.error("Error saving flight:", error);
        alert("Could not save flight. Check your backend.");
    }
});

// Dashboard
function updateDashboard() {
    const total = flights.reduce(
        (sum, flight) => sum + Number(flight.duration), 0
    );

    const aircraft = [...new Set(flights.map(f => f.aircraft))];

    document.getElementById("totalHours").textContent = total.toFixed(2);
    document.getElementById("totalFlights").textContent = flights.length;
    document.getElementById("totalAircraft").textContent = aircraft.length;

    const recent = flights.slice(-5).reverse();

    document.getElementById("recentFlights").innerHTML =
        recent.length
            ? recent.map(f => `
                <p class="empty">
                    ${escapeHTML(f.date)} |
                    ${escapeHTML(f.aircraft)} |
                    ${escapeHTML(f.departure)} → ${escapeHTML(f.arrival)}
                </p>
            `).join("")
            : '<p class="empty">No flights recorded yet.</p>';
}

// Flight history
function renderHistory() {
    const search = document.getElementById("search").value.toLowerCase();
    const date = document.getElementById("filterDate").value;
    const aircraft = document.getElementById("filterAircraft").value.toLowerCase();

    const filtered = flights.filter(f => {
        const matchesSearch =
            (f.aircraft || "").toLowerCase().includes(search) ||
            (f.departure || "").toLowerCase().includes(search) ||
            (f.arrival || "").toLowerCase().includes(search) ||
            (f.pilot || "").toLowerCase().includes(search);

        return matchesSearch &&
            (!date || f.date === date) &&
            (f.aircraft || "").toLowerCase().includes(aircraft);
    });

    document.getElementById("flightTable").innerHTML =
        filtered.length
            ? filtered.map(f => `
                <tr>
                    <td>${escapeHTML(f.date)}</td>
                    <td>${escapeHTML(f.aircraft)}</td>
                    <td>${escapeHTML(f.departure)} → ${escapeHTML(f.arrival)}</td>
                    <td>${Number(f.duration).toFixed(2)}</td>
                    <td>
                        <button class="delete-btn" onclick="deleteFlight(${f.id})">
                            Delete
                        </button>
                    </td>
                </tr>
            `).join("")
            : '<tr><td colspan="5">No matching flights found.</td></tr>';
}

// Delete flight
async function deleteFlight(id) {
    if (!confirm("Are you sure you want to delete this flight?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/flights/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Delete failed");
        }

        flights = flights.filter(f => f.id !== id);

        updateDashboard();
        renderHistory();
        renderCalculator();

    } catch (error) {
        console.error("Error deleting flight:", error);
        alert("Could not delete flight.");
    }
}

// Hours calculator
function renderCalculator() {
    const total = flights.reduce(
        (sum, f) => sum + Number(f.duration), 0
    );

    document.getElementById("calcHours").textContent = total.toFixed(2);
    document.getElementById("calcFlights").textContent = flights.length;

    const aircraft = [...new Set(flights.map(f => f.aircraft))];

    document.getElementById("aircraftHours").innerHTML =
        aircraft.length
            ? aircraft.map(name => {
                const hours = flights
                    .filter(f => f.aircraft === name)
                    .reduce((sum, f) => sum + Number(f.duration), 0);

                return `<p>${escapeHTML(name)}: ${hours.toFixed(2)} hours</p>`;
            }).join("")
            : '<p class="empty">No records available.</p>';
}

// Search and filters
document.getElementById("search").addEventListener("input", renderHistory);

document.getElementById("filterDate").addEventListener("change", renderHistory);

document.getElementById("filterAircraft").addEventListener("input", renderHistory);

// Profile
const profileFields = [
    "profileName",
    "license",
    "information"
];

// Load profile from database
async function loadProfile() {
    try {
        const response = await fetch(`${API_URL}/profile`);

        if (!response.ok) {
            throw new Error("Could not load profile");
        }

        const profile = await response.json();

        profileFields.forEach(id => {
            document.getElementById(id).value = profile[id] || "";
        });

    } catch (error) {
        console.error("Error loading profile:", error);
        alert("Could not load profile.");
    }
}

// Save profile to database
document.getElementById("profileForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const profile = {};

    profileFields.forEach(id => {
        profile[id] = document.getElementById(id).value.trim();
    });

    try {
        const response = await fetch(`${API_URL}/profile`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(profile)
        });

        if (!response.ok) {
            throw new Error("Could not save profile");
        }

        alert("Profile saved successfully!");

    } catch (error) {
        console.error("Error saving profile:", error);
        alert("Could not save profile. Check your backend.");
    }
});

// Print logbook
function exportLogbook() {
    window.print();
}

// Initial loading
loadProfile();
loadFlights();
