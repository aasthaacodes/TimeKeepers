
const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const PORT = 5000;

const db = new Database(path.join(__dirname, "flights.db"));

db.exec(`
    CREATE TABLE IF NOT EXISTS flights (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT,
        pilot TEXT,
        aircraft TEXT,
        registration TEXT,
        departure TEXT,
        arrival TEXT,
        departureTime TEXT,
        arrivalTime TEXT,
        duration REAL,
        type TEXT,
        remarks TEXT
    );

    CREATE TABLE IF NOT EXISTS profile (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        profileName TEXT,
        license TEXT,
        information TEXT
    );
`);

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("Pilot Logbook Backend is Running!");
});

// Flight routes
app.get("/flights", (req, res) => {
    const flights = db.prepare(
        "SELECT * FROM flights ORDER BY id ASC"
    ).all();

    res.json(flights);
});

app.post("/flights", (req, res) => {
    const {
        date, pilot, aircraft, registration,
        departure, arrival, departureTime,
        arrivalTime, duration, type, remarks
    } = req.body;

    if (!aircraft || !Number.isFinite(Number(duration)) || Number(duration) <= 0) {
        return res.status(400).json({ error: "Invalid flight details" });
    }

    const result = db.prepare(`
        INSERT INTO flights (
            date, pilot, aircraft, registration,
            departure, arrival, departureTime,
            arrivalTime, duration, type, remarks
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
        date, pilot, aircraft, registration,
        departure, arrival, departureTime,
        arrivalTime, Number(duration), type, remarks
    );

    const savedFlight = db.prepare(
        "SELECT * FROM flights WHERE id = ?"
    ).get(result.lastInsertRowid);

    res.status(201).json(savedFlight);
});

app.delete("/flights/:id", (req, res) => {
    const result = db.prepare(
        "DELETE FROM flights WHERE id = ?"
    ).run(Number(req.params.id));

    if (result.changes === 0) {
        return res.status(404).json({ error: "Flight not found" });
    }

    res.json({ message: "Flight deleted successfully" });
});

// Profile routes
app.get("/profile", (req, res) => {
    const profile = db.prepare(
        "SELECT profileName, license, information FROM profile WHERE id = 1"
    ).get();

    res.json(profile || {
        profileName: "",
        license: "",
        information: ""
    });
});

app.put("/profile", (req, res) => {
    const { profileName, license, information } = req.body;

    db.prepare(`
        INSERT INTO profile (id, profileName, license, information)
        VALUES (1, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
            profileName = excluded.profileName,
            license = excluded.license,
            information = excluded.information
    `).run(
        profileName || "",
        license || "",
        information || ""
    );

    res.json({ message: "Profile saved successfully!" });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log("SQLite database connected successfully!");
});
