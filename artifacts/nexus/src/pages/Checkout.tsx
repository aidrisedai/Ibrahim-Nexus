import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface StripeStatus {
  loggedIn: boolean;
  hasSubscription?: boolean;
  onTrial?: boolean;
  hasPaymentMethod?: boolean;
  status?: string;
  email?: string | null;
}

const FEATURES = ["Auto moderation", "Custom commands", "Welcome messages", "Role management", "Team collaboration"];

export default function Checkout() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stripeStatus, setStripeStatus] = useState<StripeStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);

  useEffect(() => {
    fetch("/api/stripe/status", { credentials: "include" })
      .then((r) => r.json())
      .then((data: StripeStatus) => {
        setStripeStatus(data);
        if (data.email) setEmail(data.email);
      })
      .catch(() => setStripeStatus({ loggedIn: false }))
      .finally(() => setStatusLoading(false));
  }, []);

  const needsCard = stripeStatus?.loggedIn && stripeStatus?.onTrial && !stripeStatus?.hasPaymentMethod;
  const alreadyActive = stripeStatus?.loggedIn && stripeStatus?.hasSubscription && !stripeStatus?.onTrial;
  const loggedInWithEmail = stripeStatus?.loggedIn && !!stripeStatus?.email;

  async function handleAddCard() {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch("/api/stripe/portal", {
        method: "POST",
        credentials: "include",
      });
      if (!r.ok) {
        const d = await r.json();
        throw new Error(d.error ?? "Failed to open billing portal.");
      }
      const { url } = await r.json();
      window.location.href = url;
    } catch (err: any) {
      setError(err.message ?? "Something went wrong.");
      setLoading(false);
    }
  }

  async function startCheckout() {
    if (!email.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const productsRes = await fetch("/api/stripe/products");
      if (!productsRes.ok) throw new Error("Could not load products. Please try again.");
      const { data: products } = await productsRes.json();

      const priceId = products?.[0]?.prices?.[0]?.id;
      if (!priceId) throw new Error("No active plan found. Please contact support.");

      const sessionRes = await fetch("/api/stripe/checkout", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId, email: email.trim() }),
      });
      if (!sessionRes.ok) {
        const d = await sessionRes.json();
        throw new Error(d.error ?? "Could not start checkout. Please try again.");
      }
      const { url } = await sessionRes.json();
      if (url) window.location.href = url;
      else throw new Error("No checkout URL returned.");
    } catch (err: any) {
      setError(err.message ?? "Something went wrong.");
      setLoading(false);
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const productsRes = await fetch("/api/stripe/products");
      if (!productsRes.ok) throw new Error("Could not load products. Please try again.");
      const { data: products } = await productsRes.json();

      const priceId = products?.[0]?.prices?.[0]?.id;
      if (!priceId) throw new Error("No active plan found. Please contact support.");

      const sessionRes = await fetch("/api/stripe/checkout", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId, email: email.trim() }),
      });
      if (!sessionRes.ok) {
        const d = await sessionRes.json();
        throw new Error(d.error ?? "Could not start checkout. Please try again.");
      }
      const { url } = await sessionRes.json();
      if (url) window.location.href = url;
      else throw new Error("No checkout URL returned.");
    } catch (err: any) {
      setError(err.message ?? "Something went wrong.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-background text-foreground relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/15 rounded-full blur-[120px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      <main className="z-10 w-full max-w-md px-6 flex flex-col gap-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-primary rounded-2xl shadow-lg shadow-primary/30 mx-auto mb-2">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="13" rx="3" />
              <path d="M8 21l4-5 4 5" />
              <circle cx="8.5" cy="9.5" r="1" fill="white" stroke="none" />
              <circle cx="15.5" cy="9.5" r="1" fill="white" stroke="none" />
            </svg>
          </div>

          {statusLoading ? (
            <div className="h-10 flex items-center justify-center">
              <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            </div>
          ) : needsCard ? (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight">Add your payment method</h1>
              <p className="text-muted-foreground text-sm">Your 7-day free trial is active. Add a card now — you won't be charged until the trial ends.</p>
            </>
          ) : alreadyActive ? (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight">Subscription active</h1>
              <p className="text-muted-foreground text-sm">You already have an active Nexus subscription.</p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight">Start your free trial</h1>
              <p className="text-muted-foreground text-sm">7 days free, then <span className="font-semibold text-foreground">$3.00/month</span>. Cancel anytime.</p>
            </>
          )}
        </div>

        {/* Plan card */}
        <div className="bg-card border border-primary/40 rounded-2xl p-5 space-y-3 shadow-sm shadow-primary/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-bold text-base">Nexus Monthly</p>
              <p className="text-xs text-muted-foreground mt-0.5">Full bot access — all features included</p>
            </div>
            <div className="text-right">
              <p className="font-extrabold text-2xl">$3</p>
              <p className="text-xs text-muted-foreground">/month</p>
            </div>
          </div>
          <ul className="space-y-1.5 pt-1">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                <svg className="w-4 h-4 text-primary flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                {f}
              </li>
            ))}
          </ul>
        </div>

        {error && (
          <p className="text-sm text-red-500 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        {!statusLoading && (
          <>
            {needsCard ? (
              <Button
                size="lg"
                onClick={handleAddCard}
                disabled={loading}
                className="w-full h-12 font-bold shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all"
              >
                {loading ? "Opening…" : "Add payment method →"}
              </Button>
            ) : alreadyActive ? (
              <Button
                size="lg"
                onClick={() => navigate("/dashboard")}
                className="w-full h-12 font-bold"
              >
                Go to dashboard
              </Button>
            ) : loggedInWithEmail ? (
              <Button
                size="lg"
                onClick={startCheckout}
                disabled={loading}
                className="w-full h-12 font-bold shadow-lg shadow-primary/20 hover:shadow-primary/40 disabled:opacity-50 transition-all"
              >
                {loading ? "Loading…" : "Continue"}
              </Button>
            ) : (
              <form onSubmit={handleCheckout} className="flex flex-col gap-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    autoFocus
                  />
                </div>
                <Button
                  type="submit"
                  size="lg"
                  disabled={loading || !email.trim()}
                  className="w-full h-12 font-bold shadow-lg shadow-primary/20 hover:shadow-primary/40 disabled:opacity-50 transition-all"
                >
                  {loading ? "Loading…" : "Continue"}
                </Button>
              </form>
            )}
          </>
        )}

        <p className="text-xs text-center text-muted-foreground/60">
          {needsCard ? "Secured by Stripe. No charge until trial ends." : "Secured by Stripe. No charge for 7 days."}
        </p>

        <button
          onClick={() => navigate("/")}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors text-center"
        >
          Back to home
        </button>
      </main>
    </div>
  );
}
