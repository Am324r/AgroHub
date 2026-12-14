require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./app");
const { recoverOrders } = require("./services/orderStock");
const User = require("./models/User");
const Order = require("./models/Order");

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/agrohub";

async function startServer() {
    if (!process.env.JWT_SECRET)
        throw new Error("JWT_SECRET is missing. Add it to backend/.env");
    await mongoose.connect(MONGO_URI);
    await User.init();
    await Order.init();
    await recoverOrders();
    console.log("MongoDB connected successfully");
    app.listen(PORT, () =>
        console.log(`Server running on http://localhost:${PORT}`),
    );
}

startServer().catch((error) => {
    console.error("Startup error:", error.message);
    process.exit(1);
});
