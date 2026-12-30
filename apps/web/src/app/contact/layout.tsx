import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Rahul A B about projects, collaborations, or roles.",
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
