import { useState } from "react";
export default function Shop({ token, user, products, onStockChange }) {
    const key = "agrohub-cart-" + (user.id || user._id);
    const [cart, setCart] = useState(() => {
        try {
            const saved = JSON.parse(localStorage.getItem(key));
            return Array.isArray(saved)
                ? saved.filter(
                      (item) =>
                          item &&
                          typeof item.productId === "string" &&
                          Number.isFinite(item.quantity) &&
                          Number.isFinite(item.price),
                  )
                : [];
        } catch {
            return [];
        }
    });
    const [category, setCategory] = useState("all");
    const [amounts, setAmounts] = useState({});
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());
    function save(next) {
        setCart(next);
        localStorage.setItem(key, JSON.stringify(next));
        setRequestKey(crypto.randomUUID());
    }
    function add(p) {
        const amount = Number(amounts[p._id] || 1);
        const old = cart.find((i) => i.productId === p._id);
        const existing = old && (old.unit || "kg") === p.unit ? old : null;
        const quantity =
            Math.round((amount + (existing?.quantity || 0)) * 100) / 100;
        if (
            !Number.isFinite(amount) ||
            amount <= 0 ||
            quantity > p.quantity ||
            (["piece", "bag"].includes(p.unit) && !Number.isInteger(quantity))
        ) {
            setMessage("Choose a quantity within available stock");
            return;
        }
        save([
            ...cart.filter((i) => i.productId !== p._id),
            {
                productId: p._id,
                name: p.name,
                quantity,
                price: p.price,
                unit: p.unit,
            },
        ]);
        setMessage("Added to cart");
    }
    const total = cart.reduce(
        (sum, i) => sum + Math.round(i.quantity * i.price * 100) / 100,
        0,
    );
    async function checkout(e) {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setMessage("");
        try {
            const res = await fetch("/api/orders", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    phone,
                    address,
                    requestKey,
                    items: cart.map((i) => ({
                        productId: i.productId,
                        quantity: i.quantity,
                        expectedPrice: i.price,
                        expectedUnit: i.unit || "kg",
                    })),
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                if (res.status !== 409 || !data.message.includes("processed"))
                    setRequestKey(crypto.randomUUID());
                throw new Error(data.message || "Order failed");
            }
            save([]);
            setPhone("");
            setAddress("");
            setMessage(
                "Order placed. You can follow it in My Orders. Payment is arranged offline.",
            );
            await onStockChange();
        } catch (err) {
            setMessage(err.message);
        } finally {
            setBusy(false);
        }
    }
    return (
        <>
            <p role="status">{message}</p>
            <section className="admin-panel">
                <h2>Shop farm products</h2>
                <label>
                    Product category
                    <select
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                    >
                        <option value="all">All products</option>
                        <option value="sheep">Sheep</option>
                        <option value="grass">Clover / Grass</option>
                        <option value="seedling">Seedling</option>
                        <option value="other">Other</option>
                    </select>
                </label>
                <p>
                    Each product shows its selling unit: kg, piece, bag or
                    litre. Sheep weights and totals are estimates until
                    confirmed with the farm.
                </p>
                <button className="admin-outline" onClick={onStockChange}>
                    Refresh prices and stock
                </button>
                <div className="admin-product-grid">
                    {products
                        .filter(
                            (product) =>
                                category === "all" ||
                                product.category === category,
                        )
                        .map((p) => (
                            <article className="admin-product-card" key={p._id}>
                                <span className="admin-status">
                                    {p.category}
                                </span>
                                <h3>{p.name}</h3>
                                <p>{p.description}</p>
                                {["kg", "piece", "bag", "litre"].includes(
                                    p.unit,
                                ) ? (
                                    <>
                                        <strong>
                                            {p.price} EGP / {p.unit}
                                        </strong>
                                        <p>
                                            Available: {p.quantity} {p.unit}
                                        </p>
                                        {p.category === "sheep" && (
                                            <p>
                                                Weight per sheep:{" "}
                                                {p.minWeightKg}–{p.maxWeightKg}{" "}
                                                kg
                                            </p>
                                        )}
                                        <form
                                            className="admin-form"
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                add(p);
                                            }}
                                        >
                                            <label>
                                                Quantity ({p.unit})
                                                <input
                                                    type="number"
                                                    required
                                                    min={
                                                        [
                                                            "piece",
                                                            "bag",
                                                        ].includes(p.unit)
                                                            ? "1"
                                                            : "0.01"
                                                    }
                                                    step={
                                                        [
                                                            "piece",
                                                            "bag",
                                                        ].includes(p.unit)
                                                            ? "1"
                                                            : "0.01"
                                                    }
                                                    max={p.quantity}
                                                    disabled={busy}
                                                    value={amounts[p._id] ?? 1}
                                                    onChange={(e) =>
                                                        setAmounts({
                                                            ...amounts,
                                                            [p._id]:
                                                                e.target.value,
                                                        })
                                                    }
                                                />
                                            </label>
                                            <button
                                                disabled={
                                                    busy || p.quantity <= 0
                                                }
                                            >
                                                Add to cart
                                            </button>
                                        </form>
                                    </>
                                ) : (
                                    <p>
                                        Admin is updating this product for
                                        sales.
                                    </p>
                                )}
                            </article>
                        ))}
                    {!products.length && <p>No products available.</p>}
                </div>
            </section>
            <section className="admin-panel">
                <h2>My Cart ({cart.length})</h2>
                {!cart.length ? (
                    <p>Your cart is empty.</p>
                ) : (
                    <>
                        <div className="admin-product-grid">
                            {cart.map((i) => (
                                <article
                                    className="admin-product-card"
                                    key={i.productId}
                                >
                                    <h3>{i.name}</h3>
                                    <p>
                                        {i.price} EGP / {i.unit || "kg"}
                                    </p>
                                    <label>
                                        Quantity ({i.unit || "kg"})
                                        <input
                                            type="number"
                                            min={
                                                ["piece", "bag"].includes(
                                                    i.unit,
                                                )
                                                    ? "1"
                                                    : "0.01"
                                            }
                                            step={
                                                ["piece", "bag"].includes(
                                                    i.unit,
                                                )
                                                    ? "1"
                                                    : "0.01"
                                            }
                                            disabled={busy}
                                            value={i.quantity}
                                            onChange={(e) =>
                                                save(
                                                    cart.map((row) =>
                                                        row.productId ===
                                                        i.productId
                                                            ? {
                                                                  ...row,
                                                                  quantity:
                                                                      Number(
                                                                          e
                                                                              .target
                                                                              .value,
                                                                      ),
                                                              }
                                                            : row,
                                                    ),
                                                )
                                            }
                                        />
                                    </label>
                                    <p>
                                        Subtotal:{" "}
                                        {(
                                            Math.round(
                                                i.quantity * i.price * 100,
                                            ) / 100
                                        ).toFixed(2)}{" "}
                                        EGP
                                    </p>
                                    <button
                                        disabled={busy}
                                        className="admin-outline"
                                        onClick={() =>
                                            save(
                                                cart.filter(
                                                    (row) =>
                                                        row.productId !==
                                                        i.productId,
                                                ),
                                            )
                                        }
                                    >
                                        Remove
                                    </button>
                                </article>
                            ))}
                        </div>
                        <h3>Estimated total: {total.toFixed(2)} EGP</h3>
                        <p>
                            Sheep orders are subject to actual weight
                            confirmation. No online payment is collected.
                        </p>
                        <form className="admin-form" onSubmit={checkout}>
                            <label>
                                Phone number
                                <input
                                    type="tel"
                                    required
                                    minLength={7}
                                    maxLength={20}
                                    disabled={busy}
                                    value={phone}
                                    onChange={(e) => {
                                        setPhone(e.target.value);
                                        setRequestKey(crypto.randomUUID());
                                    }}
                                />
                            </label>
                            <label>
                                Delivery address
                                <textarea
                                    required
                                    minLength={8}
                                    maxLength={500}
                                    disabled={busy}
                                    value={address}
                                    onChange={(e) => {
                                        setAddress(e.target.value);
                                        setRequestKey(crypto.randomUUID());
                                    }}
                                />
                            </label>
                            <button
                                disabled={
                                    busy ||
                                    cart.some(
                                        (i) =>
                                            !Number.isFinite(i.quantity) ||
                                            i.quantity <= 0,
                                    )
                                }
                            >
                                {busy ? "Placing order…" : "Place order"}
                            </button>
                        </form>
                    </>
                )}
            </section>
        </>
    );
}
