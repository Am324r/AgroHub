const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Never load .env here. Tests use a new database, never the farm database.
process.env.JWT_SECRET = "course-review-test-secret-only";
const app = require("../app");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Greenhouse = require("../models/Greenhouse");
const Hangar = require("../models/Hangar");
const { recoverOrders } = require("../services/orderStock");

test("AgroHub MERN workflows in an isolated database", async () => {
    const databaseName = "agrohub_course_test_" + Date.now();
    let server;
    let checks = 0;
    function equal(actual, expected) {
        assert.equal(actual, expected);
        checks++;
    }
    try {
        await mongoose.connect(
            process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017",
            {
                dbName: databaseName,
                serverSelectionTimeoutMS: 5000,
            },
        );
        await User.init();
        await Order.init();
        server = app.listen(0, "127.0.0.1");
        await new Promise((resolve) => server.once("listening", resolve));
        const base = "http://127.0.0.1:" + server.address().port;
        async function request(path, method = "GET", body, token) {
            const response = await fetch(base + path, {
                method,
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: "Bearer " + token } : {}),
                },
                body: body === undefined ? undefined : JSON.stringify(body),
            });
            const text = await response.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch {
                data = text;
            }
            return { status: response.status, data };
        }
        equal((await request("/api/orders")).status, 401);
        equal((await request("/api/missing")).status, 404);
        const invalidJson = await fetch(base + "/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{",
        });
        equal(invalidJson.status, 400);
        equal(
            (
                await request("/api/auth/register", "POST", {
                    name: "",
                    email: "bad",
                    password: 123,
                })
            ).status,
            400,
        );
        const signup = await request("/api/auth/register", "POST", {
            name: "Test Customer",
            email: " TEST@example.com ",
            password: "test123",
            role: "admin",
        });
        equal(signup.status, 201);
        equal(signup.data.user.role, "customer");
        const customer = signup.data.token;
        const storedUser = await User.findById(signup.data.user.id);
        equal(storedUser.email, "test@example.com");
        equal(storedUser.password === "test123", false);
        equal(await bcrypt.compare("test123", storedUser.password), true);
        equal(
            (
                await request("/api/auth/register", "POST", {
                    name: "Duplicate",
                    email: "test@example.com",
                    password: "test123",
                })
            ).status,
            409,
        );
        equal(
            (
                await request("/api/auth/login", "POST", {
                    email: "test@example.com",
                    password: "wrong",
                })
            ).status,
            401,
        );
        equal(
            (
                await request("/api/auth/login", "POST", {
                    email: " TEST@example.com ",
                    password: "test123",
                })
            ).status,
            200,
        );
        equal(
            (await request("/api/auth/me", "GET", undefined, customer)).data
                .user.name,
            "Test Customer",
        );
        const adminAccount = await User.create({
            name: "Test Admin",
            email: "admin@example.com",
            password: await bcrypt.hash("admin123", 10),
            role: "admin",
        });
        const admin = (
            await request("/api/auth/login", "POST", {
                email: adminAccount.email,
                password: "admin123",
            })
        ).data.token;
        const second = (
            await request("/api/auth/register", "POST", {
                name: "Other Customer",
                email: "other@example.com",
                password: "test123",
            })
        ).data.token;
        const productBody = {
            name: "Clover",
            category: "grass",
            price: 12.5,
            quantity: 10,
            unit: "kg",
        };
        equal(
            (await request("/api/products", "POST", productBody, customer))
                .status,
            403,
        );
        const p = (await request("/api/products", "POST", productBody, admin))
            .data;
        equal(p.name, "Clover");
        equal((await request("/api/products?category=grass")).data.length, 1);
        equal((await request("/api/products?category=other")).data.length, 0);
        equal((await request("/api/products/not-an-id")).status, 400);
        equal(
            (
                await request(
                    "/api/products/" + p._id,
                    "PUT",
                    { ...productBody, name: "Green Clover", version: p.__v },
                    admin,
                )
            ).status,
            200,
        );
        equal(
            (
                await request(
                    "/api/products/" + p._id,
                    "PUT",
                    { ...productBody, version: p.__v },
                    admin,
                )
            ).status,
            409,
        );
        equal(
            (
                await request(
                    "/api/products",
                    "POST",
                    {
                        ...productBody,
                        category: "sheep",
                        minWeightKg: 50,
                        maxWeightKg: 35,
                    },
                    admin,
                )
            ).status,
            400,
        );
        const bag = (
            await request(
                "/api/products",
                "POST",
                {
                    name: "Feed",
                    category: "other",
                    unit: "bag",
                    price: 100,
                    quantity: 5,
                },
                admin,
            )
        ).data;
        equal(bag.unit, "bag");
        equal(
            (
                await request(
                    "/api/products",
                    "POST",
                    {
                        name: "Feed",
                        category: "other",
                        unit: "bag",
                        price: 100,
                        quantity: 0.5,
                    },
                    admin,
                )
            ).status,
            400,
        );
        const payload = (key, quantity = 2) => ({
            phone: "01012345678",
            address: "Test farm address",
            requestKey: key,
            items: [
                {
                    productId: p._id,
                    quantity,
                    expectedPrice: 12.5,
                    expectedUnit: "kg",
                },
            ],
        });
        const placed = await request(
            "/api/orders",
            "POST",
            payload("course-first-order"),
            customer,
        );
        equal(placed.status, 201);
        equal(placed.data.total, 25);
        equal((await Product.findById(p._id)).quantity, 8);
        equal(
            (
                await request(
                    "/api/orders",
                    "POST",
                    payload("course-first-order"),
                    customer,
                )
            ).status,
            200,
        );
        equal((await Product.findById(p._id)).quantity, 8);
        equal(
            (await request("/api/orders", "GET", undefined, second)).data
                .length,
            0,
        );
        equal(
            (
                await request(
                    "/api/orders/" + placed.data._id + "/status",
                    "PATCH",
                    { status: "confirmed" },
                    customer,
                )
            ).status,
            403,
        );
        equal(
            (
                await request(
                    "/api/orders/" + placed.data._id + "/status",
                    "PATCH",
                    { status: "cancelled" },
                    admin,
                )
            ).status,
            200,
        );
        equal((await Product.findById(p._id)).quantity, 10);
        equal(
            (
                await request(
                    "/api/orders/" + placed.data._id + "/status",
                    "PATCH",
                    { status: "cancelled" },
                    admin,
                )
            ).status,
            409,
        );
        const concurrent = await Promise.all([
            request(
                "/api/orders",
                "POST",
                payload("course-concurrent-one", 7),
                customer,
            ),
            request(
                "/api/orders",
                "POST",
                payload("course-concurrent-two", 7),
                second,
            ),
        ]);
        equal(concurrent.filter((r) => r.status === 201).length, 1);
        equal(concurrent.filter((r) => r.status === 409).length, 1);
        equal((await Product.findById(p._id)).quantity, 3);
        const bagOrder = payload("course-bag-order");
        bagOrder.items = [
            {
                productId: bag._id,
                quantity: 0.5,
                expectedPrice: 100,
                expectedUnit: "bag",
            },
        ];
        equal(
            (await request("/api/orders", "POST", bagOrder, customer)).status,
            400,
        );
        const temp = (
            await request(
                "/api/products",
                "POST",
                { ...productBody, name: "Delete me" },
                admin,
            )
        ).data;
        equal(
            (
                await request(
                    "/api/products/" + temp._id,
                    "DELETE",
                    undefined,
                    admin,
                )
            ).status,
            200,
        );
        equal((await request("/api/products/" + temp._id)).status, 404);
        const gh = (
            await request(
                "/api/greenhouses",
                "POST",
                {
                    name: "GH test",
                    size: 250,
                    monthlyPrice: 5000,
                    status: "available",
                },
                admin,
            )
        ).data;
        const rental = {
            seedling: "Tomato",
            phone: "01012345678",
            startDate: "2099-01-01",
            durationMonths: 2,
            proposedShare: 20,
        };
        equal(
            (
                await request(
                    "/api/greenhouses/" + gh._id + "/requests",
                    "POST",
                    rental,
                    customer,
                )
            ).status,
            201,
        );
        equal(
            (
                await request(
                    "/api/greenhouses/" + gh._id + "/requests",
                    "POST",
                    rental,
                    second,
                )
            ).status,
            201,
        );
        let house = await Greenhouse.findById(gh._id);
        const firstRental = house.rentals[0]._id,
            secondRental = house.rentals[1]._id;
        const approve = {
            status: "approved",
            agreedShare: 20,
            agreedMonthlyPrice: 5000,
        };
        const ghConcurrent = await Promise.all([
            request(
                `/api/greenhouses/${gh._id}/requests/${firstRental}`,
                "PATCH",
                approve,
                admin,
            ),
            request(
                `/api/greenhouses/${gh._id}/requests/${secondRental}`,
                "PATCH",
                approve,
                admin,
            ),
        ]);
        equal(ghConcurrent.filter((r) => r.status === 200).length, 1);
        equal(ghConcurrent.filter((r) => r.status === 409).length, 1);
        const ownRequests = await request(
            "/api/greenhouses/requests",
            "GET",
            undefined,
            customer,
        );
        equal(ownRequests.data.length, 1);
        equal(ownRequests.data[0].customer.name, "Test Customer");
        const publicGh = await request("/api/greenhouses");
        equal(publicGh.data[0].rentals, undefined);
        equal(publicGh.data[0].bookings.length, 1);
        equal(
            (
                await request(
                    "/api/greenhouses/" + gh._id,
                    "DELETE",
                    undefined,
                    admin,
                )
            ).status,
            409,
        );
        const hangarResult = await request(
            "/api/hangars",
            "POST",
            {
                name: "H test",
                maxSheep: 40,
                monthlyPrice: 8000,
                caretakerPercent: 8,
                feedingPercent: 10,
                status: "available",
            },
            admin,
        );
        equal(hangarResult.status, 201);
        const hid = hangarResult.data.id;
        const hangarRental = {
            sheepCount: 20,
            phone: "01012345678",
            startDate: "2099-01-01",
            durationMonths: 2,
            feeding: true,
            acceptedTerms: true,
            quotedMonthlyPrice: 8000,
            quotedCaretakerPercent: 8,
            quotedFeedingPercent: 10,
        };
        equal(
            (
                await request(
                    `/api/hangars/${hid}/requests`,
                    "POST",
                    { ...hangarRental, sheepCount: 41 },
                    customer,
                )
            ).status,
            409,
        );
        equal(
            (
                await request(
                    `/api/hangars/${hid}/requests`,
                    "POST",
                    hangarRental,
                    customer,
                )
            ).status,
            201,
        );
        let h = await Hangar.findById(hid);
        const hr = h.rentals[0]._id;
        equal(
            (
                await request(
                    `/api/hangars/${hid}/requests/${hr}`,
                    "PATCH",
                    { status: "approved" },
                    admin,
                )
            ).status,
            200,
        );
        // Simulate an ended agreement only in the disposable test database.
        await Hangar.updateOne(
            { _id: hid },
            {
                $set: {
                    "rentals.0.startDate": new Date("2020-01-01"),
                    "rentals.0.endDate": new Date("2020-03-01"),
                },
            },
        );
        equal(
            (
                await request(
                    `/api/hangars/${hid}/requests/${hr}`,
                    "PATCH",
                    { status: "completed", totalProfit: 10000 },
                    admin,
                )
            ).status,
            200,
        );
        h = await Hangar.findById(hid);
        equal(h.rentals[0].farmProfitShare, 1800);
        equal(h.rentals[0].customerProfitShare, 8200);
        equal(h.rentals[0].totalRent, 16000);
        const interrupted = await Order.create({
            customer: storedUser._id,
            requestKey: "course-interrupted",
            phone: "01012345678",
            address: "Test farm address",
            total: 12.5,
            items: [
                {
                    product: p._id,
                    quantity: 1,
                    unitPrice: 12.5,
                    lineTotal: 12.5,
                },
            ],
        });
        await Product.updateOne(
            { _id: p._id },
            {
                $inc: { quantity: -1 },
                $push: {
                    reservations: { orderId: interrupted._id, quantity: 1 },
                },
            },
        );
        await recoverOrders();
        equal((await Product.findById(p._id)).quantity, 3);
        equal((await Order.findById(interrupted._id)).status, "failed");
        // Deployment route fallback and API separation.
        equal((await request("/dashboard/products")).status, 200);
        console.log(
            "Passed " +
                checks +
                " integration assertions using " +
                databaseName,
        );
    } finally {
        if (server) await new Promise((resolve) => server.close(resolve));
        if (mongoose.connection.readyState === 1) {
            if (!databaseName.startsWith("agrohub_course_test_"))
                throw new Error("Unsafe test cleanup target");
            await mongoose.connection.db.dropDatabase();
            await mongoose.disconnect();
        }
    }
});
