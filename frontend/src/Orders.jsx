import { useEffect, useState } from "react";
export default function Orders({ token, admin = false, onStockChange }) {
    const [orders, setOrders] = useState([]);
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [refresh, setRefresh] = useState(0);
    useEffect(() => {
        let active = true;
        async function load() {
            setBusy(true);
            try {
                const res = await fetch("/api/orders", {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const data = await res.json();
                if (!res.ok)
                    throw new Error(data.message || "Could not load orders");
                if (active) setOrders(data);
            } catch (err) {
                if (active) setMessage(err.message);
            } finally {
                if (active) setBusy(false);
            }
        }
        load();
        return () => {
            active = false;
        };
    }, [token, refresh]);
    async function status(id, value) {
        setBusy(true);
        setMessage("");
        try {
            const res = await fetch(`/api/orders/${id}/status`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ status: value }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Update failed");
            setOrders((current) =>
                current.map((o) =>
                    o._id === id ? { ...data, customer: o.customer } : o,
                ),
            );
            await onStockChange?.();
        } catch (err) {
            setMessage(err.message);
        } finally {
            setBusy(false);
        }
    }
    return (
        <section className="admin-panel">
            <h2>{admin ? "Customer Orders" : "My Orders"}</h2>
            <button
                className="admin-outline"
                disabled={busy}
                onClick={() => setRefresh(refresh + 1)}
            >
                Refresh orders
            </button>
            <p role="status">{busy ? "Loading…" : message}</p>
            <div className="admin-product-grid">
                {orders.map((o) => (
                    <article className="admin-product-card" key={o._id}>
                        <span className={"admin-status " + o.status}>
                            {o.status}
                        </span>
                        <h3>Order {o._id.slice(-8)}</h3>
                        <p>{new Date(o.createdAt).toLocaleString()}</p>
                        {admin && (
                            <p>
                                {o.customer?.name} · {o.customer?.email}
                            </p>
                        )}
                        <p>Phone: {o.phone}</p>
                        <p>Address: {o.address}</p>
                        {o.items.map((i) => (
                            <p key={i.product}>
                                {i.name}: {i.quantity} {i.unit || "kg"} ×{" "}
                                {i.unitPrice} EGP / {i.unit || "kg"} ={" "}
                                {i.lineTotal.toFixed(2)} EGP
                                {i.category === "sheep" && (
                                    <small>
                                        Weight per sheep: {i.minWeightKg}–
                                        {i.maxWeightKg} kg
                                    </small>
                                )}
                            </p>
                        ))}
                        <strong>
                            {o.estimated ? "Estimated total" : "Total"}:{" "}
                            {o.total.toFixed(2)} EGP
                        </strong>
                        <p>
                            Payment arranged offline.
                            {o.estimated
                                ? " Confirm actual sheep weight and final amount with the farm."
                                : ""}
                        </p>
                        {o.status === "failed" && (
                            <p>
                                Order failed; reserved stock is restored.{" "}
                                {o.failure}
                            </p>
                        )}
                        {admin && (
                            <div className="admin-actions">
                                {o.status === "pending" && (
                                    <>
                                        <button
                                            disabled={busy}
                                            onClick={() =>
                                                status(o._id, "confirmed")
                                            }
                                        >
                                            Confirm
                                        </button>
                                        <button
                                            disabled={busy}
                                            className="admin-outline"
                                            onClick={() =>
                                                status(o._id, "cancelled")
                                            }
                                        >
                                            Cancel and restore stock
                                        </button>
                                    </>
                                )}
                                {o.status === "confirmed" && (
                                    <button
                                        disabled={busy}
                                        onClick={() =>
                                            status(o._id, "delivered")
                                        }
                                    >
                                        Mark delivered
                                    </button>
                                )}
                            </div>
                        )}
                    </article>
                ))}
                {!busy && !orders.length && <p>No orders yet.</p>}
            </div>
        </section>
    );
}
