"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import emailjs from "@emailjs/browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PROFILE } from "@/data/profile";

export default function ContactPage() {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle"
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
    const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey || !formRef.current) {
      setStatus("error");
      return;
    }

    setStatus("sending");
    try {
      await emailjs.sendForm(serviceId, templateId, formRef.current, publicKey);
      setStatus("sent");
      formRef.current.reset();
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Let&apos;s work together
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Have a project, collaboration, or question? Send a note using the form or reach out directly on any of my channels below.
          </p>

          <div className="mt-8 space-y-3">
            {PROFILE.socials.map((social) => (
              <div key={social.label}>
                <Link
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-foreground underline-offset-4 hover:text-accent hover:underline"
                >
                  {social.label}
                </Link>
              </div>
            ))}
          </div>
        </div>

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-border bg-card p-6 sm:p-8 lg:col-span-7"
        >
          <div>
            <label
              htmlFor="user_email"
              className="mb-2 block text-sm font-medium text-foreground"
            >
              Your email
            </label>
            <Input
              id="user_email"
              name="user_email"
              type="email"
              required
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label
              htmlFor="user_message"
              className="mb-2 block text-sm font-medium text-foreground"
            >
              Message
            </label>
            <Textarea
              id="user_message"
              name="user_message"
              required
              rows={5}
              placeholder="Tell me about what you are building..."
            />
          </div>

          <Button
            type="submit"
            variant="accent"
            size="lg"
            disabled={status === "sending"}
            className="w-full sm:w-auto"
          >
            {status === "sending" ? "Sending..." : "Send message"}
          </Button>

          {status === "sent" && (
            <p className="text-sm font-medium text-emerald-700">
              Your message has been sent successfully.
            </p>
          )}
          {status === "error" && (
            <p className="text-sm text-destructive">
              Could not send via EmailJS right now. Check your EmailJS keys or reach out via LinkedIn/GitHub.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
