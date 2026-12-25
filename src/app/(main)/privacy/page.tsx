import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Privacy" };

export default async function PrivacyPage() {
  const settings = await getSettings();

  return (
    <ProsePage title="Privacy">
      <p>What {settings.siteName} stores when you upload or download a file, and for how long.</p>
      <h2>When you upload a file</h2>
      <p>
        The file itself, its name, size and type, the time, and the IP address it came from. The
        address is needed to keep the daily limits and to deal with abuse.
      </p>
      <h2>When you download a file</h2>
      <p>
        Your IP address, so that a download can be resumed by you and by nobody else, and an entry
        in the log of this site.
      </p>
      <h2>When you report a file</h2>
      <p>
        What you write, the address for an answer if you give one, and your IP address. Only the
        operator of the site can read it. The person who uploaded the file is not told who reported
        it.
      </p>
      <h2>How long it is kept</h2>
      <p>
        A file is deleted when its time is up, or earlier if you or the operator of the site delete
        it. IP addresses, log entries and dealt-with reports are erased after{" "}
        {settings.logRetentionDays} days.
      </p>
      <h2>What stays in your browser</h2>
      <p>
        The list of your uploads with the keys to delete them, and your choice of light or dark
        colours. Neither is sent to anyone. There are no cookies for visitors, no advertising and no
        analytics by third parties in this software.
      </p>
      <h2>Questions</h2>
      <p>
        See the <Link href="/contact">contact page</Link>.
      </p>
    </ProsePage>
  );
}
