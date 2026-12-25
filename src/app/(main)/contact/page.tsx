import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { contactEmail } from "@/lib/contact";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const settings = await getSettings();
  const email = contactEmail(settings);

  return (
    <ProsePage title="Contact">
      <p>
        For questions about {settings.siteName}, about your data, or about a file that should not be
        here, write to:
      </p>
      <p className="text-xl font-bold">
        <a href={`mailto:${email}`}>{email}</a>
      </p>
      <p>
        If it is about a file that should not be here, the quickest way is to{" "}
        <Link href="/report">report it</Link>. In a mail, add its link or the number of its ticket.
      </p>
    </ProsePage>
  );
}
