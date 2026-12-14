const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");
const router = express.Router();

function signToken(user) {
    return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: "7d",
    });
}

function publicUser(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
    };
}

router.post("/register", async (req, res) => {
    const { name, email, password } = req.body;
    if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
        return res
            .status(400)
            .json({ message: "Enter your name (up to 100 characters)" });
    }
    if (
        typeof email !== "string" ||
        email.length > 254 ||
        !/^\S+@\S+\.\S+$/.test(email.trim())
    ) {
        return res.status(400).json({ message: "Enter a valid email address" });
    }
    if (
        typeof password !== "string" ||
        password.length < 6 ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        return res.status(400).json({
            message:
                "Password must be at least 6 characters and no more than 72 bytes",
        });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: normalizedEmail })) {
        return res
            .status(409)
            .json({ message: "That email is already registered" });
    }
    const hash = await bcrypt.hash(password, 10);
    // Never accept a role from the registration form.
    const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: hash,
        role: "customer",
    });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post("/login", async (req, res) => {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string") {
        return res
            .status(400)
            .json({ message: "Enter your email and password" });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const validPassword =
        user && (await bcrypt.compare(password, user.password));
    if (!validPassword)
        return res.status(401).json({ message: "Wrong email or password" });
    res.json({ token: signToken(user), user: publicUser(user) });
});

router.get("/me", requireAuth, async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user)
        return res.status(401).json({ message: "User no longer exists" });
    res.json({ user: publicUser(user) });
});

module.exports = router;
