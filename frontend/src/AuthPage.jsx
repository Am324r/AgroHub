import "./CustomerDashboard.css";
export default function AuthPage({
    mode,
    form,
    setForm,
    setMode,
    submit,
    busy,
    message,
    onHome,
}) {
    const register = mode === "register";
    return (
        <main className="auth-page">
            <section className="auth-story">
                <span>AGROHUB</span>
                <h1>Your next chapter starts at the farm.</h1>
                <p>
                    Find growing spaces, rent a sheep hangar and explore our
                    farm products.
                </p>
                <button onClick={onHome}>Back to home</button>
            </section>
            <section className="auth-card">
                <span className="auth-kicker">WELCOME TO AGROHUB</span>
                <h2>{register ? "Create your account" : "Welcome back"}</h2>
                <p>
                    {register
                        ? "Join the farm community and manage your rental requests."
                        : "Log in to your farm dashboard."}
                </p>
                <div className="auth-tabs">
                    <button
                        aria-pressed={!register}
                        onClick={() => setMode("login")}
                    >
                        Login
                    </button>
                    <button
                        aria-pressed={register}
                        onClick={() => setMode("register")}
                    >
                        Create account
                    </button>
                </div>
                <form onSubmit={submit} className="auth-form">
                    {register && (
                        <label>
                            Full name
                            <input
                                required
                                autoComplete="name"
                                value={form.name}
                                onChange={(e) =>
                                    setForm({ ...form, name: e.target.value })
                                }
                            />
                        </label>
                    )}
                    <label>
                        Email address
                        <input
                            type="email"
                            required
                            autoComplete="email"
                            value={form.email}
                            onChange={(e) =>
                                setForm({ ...form, email: e.target.value })
                            }
                        />
                    </label>
                    <label>
                        Password
                        <input
                            type="password"
                            required
                            minLength={register ? 6 : undefined}
                            autoComplete={
                                register ? "new-password" : "current-password"
                            }
                            value={form.password}
                            onChange={(e) =>
                                setForm({ ...form, password: e.target.value })
                            }
                        />
                    </label>
                    {register && <small>Use at least 6 characters.</small>}
                    <p role="status" aria-live="polite">
                        {message}
                    </p>
                    <button disabled={busy}>
                        {busy
                            ? "Please wait…"
                            : register
                              ? "Create account"
                              : "Login"}
                    </button>
                </form>
            </section>
        </main>
    );
}
