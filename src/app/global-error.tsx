"use client";

/** Last-resort error screen (renders without the root layout, so it is self-contained). */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#070504", color: "#e8ebf4", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 32, fontWeight: 600, margin: 0 }}>Something went wrong</h1>
          <p style={{ color: "#8f97ad", marginTop: 12 }}>The site couldn&apos;t load its content right now. Please try again in a moment.</p>
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 24, padding: "12px 22px", borderRadius: 999, border: 0, color: "#fff", fontWeight: 600, cursor: "pointer", background: "linear-gradient(135deg,#ff7a3d,#ff3d7f)" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
