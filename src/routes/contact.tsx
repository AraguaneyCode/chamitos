import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: "Contact — Kidloo" }, { name: "description", content: "Get in touch with the Kidloo team." }, { property: "og:title", content: "Contact — Kidloo" }, { property: "og:description", content: "Get in touch with the Kidloo team." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Contact,
});

function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-center text-4xl font-semibold">Say hello 👋</h1>
      <p className="mt-2 text-center text-muted-foreground">Questions about sizes, orders or returns? We usually reply within a day.</p>
      {sent ? (
        <p className="mt-10 rounded-3xl bg-sky-soft p-8 text-center font-semibold">Thanks! Your message has been sent.</p>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="mt-10 space-y-4 rounded-3xl bg-sky-soft p-8">
          {["Name", "Email"].map((l) => <label key={l} className="block"><span className="mb-1 block text-sm font-semibold">{l}</span><input required type={l === "Email" ? "email" : "text"} className="w-full rounded-2xl border border-input bg-card px-4 py-3 outline-hidden focus:ring-2 focus:ring-ring" /></label>)}
          <label className="block"><span className="mb-1 block text-sm font-semibold">Message</span><textarea required rows={5} className="w-full rounded-2xl border border-input bg-card px-4 py-3 outline-hidden focus:ring-2 focus:ring-ring" /></label>
          <button className="rounded-full bg-primary px-8 py-3 font-bold text-primary-foreground">Send message</button>
        </form>
      )}
    </div>
  );
}
