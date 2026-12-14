const express = require("express");
const path = require("path");

const productRoutes = require("./routes/products");
const authRoutes = require("./routes/auth");
const contractRoutes = require("./routes/contracts");
const greenhouseRoutes = require("./routes/greenhouses");

const app = express();

app.use(express.json());
// JSON forms must send an object; reject missing or invalid bodies consistently.
app.use((req, res, next) => {
    if (
        ["POST", "PUT", "PATCH"].includes(req.method) &&
        (!req.body || typeof req.body !== "object" || Array.isArray(req.body))
    ) {
        return res
            .status(400)
            .json({ message: "Send a JSON object in the request body" });
    }
    next();
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", require("./routes/orders"));
app.use("/api/contracts", contractRoutes);
app.use("/api/greenhouses", greenhouseRoutes);
app.use("/api/hangars", require("./routes/hangars"));

// Unknown API endpoints should return JSON, not the React HTML page.
app.use("/api", (req, res) => {
    res.status(404).json({ message: "API route not found" });
});

// Lab 10: Express can serve the built React app from the same server.
const frontendBuild = path.join(__dirname, "../frontend/dist");
app.use(express.static(frontendBuild));
app.get("/{*page}", (req, res) => {
    const indexFile = path.join(frontendBuild, "index.html");
    if (!require("fs").existsSync(indexFile)) {
        return res
            .status(404)
            .send(
                "Start the frontend with npm run dev, or run npm run build first.",
            );
    }
    res.sendFile(indexFile);
});

// Central error handler
app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res
            .status(400)
            .json({ message: "Request body must be valid JSON" });
    }
    if (err.name === "CastError") {
        return res.status(400).json({ message: "Invalid ID or field value" });
    }
    if (err.name === "ValidationError") {
        const messages = Object.values(err.errors).map(
            (error) => error.message,
        );

        return res.status(400).json({
            message: messages.join(", "),
        });
    }

    if (err.code === 11000) {
        return res.status(409).json({
            message: "A record with these details already exists",
        });
    }

    console.error(err);

    res.status(500).json({
        message: "Server error",
    });
});

module.exports = app;
