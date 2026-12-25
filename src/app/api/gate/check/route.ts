import { NextResponse } from "next/server";
import { z } from "zod";
import { describeFile, peekSession, remainingSeconds, stopsOf } from "@/lib/flow";
import { articleDomains, flowRoute } from "@/lib/flow-route";

// Tells an article page whether its reader is on the way to a file. Anything
// else, such as a reader who found the post on their own, gets `show: false`
// and sees an ordinary article.
export const { OPTIONS, POST } = flowRoute({
  body: z.object({ token: z.string().min(1).max(1000) }),
  pointsPerMinute: 30,
  domains: articleDomains,
  async handle({ token }, { settings }) {
    const peek = await peekSession(token);
    if (!peek.ok || peek.stop === "final") return NextResponse.json({ show: false });

    const seconds = settings.timerArticleSeconds;
    return NextResponse.json({
      show: true,
      // Counted from the server's clock, so a reload does not start it again.
      timerSeconds: remainingSeconds(peek.session.stepStartedAt.getTime(), seconds),
      totalSeconds: seconds,
      step: peek.session.currentStep,
      steps: stopsOf(peek.session).length + 1,
      file: describeFile(peek.file),
    });
  },
});
