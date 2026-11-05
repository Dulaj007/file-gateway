// Shared by the form, the API and the dashboard.
export const REPORT_REASONS = {
  copyright: "It infringes a copyright",
  illegal: "It is against the law",
  malware: "It contains malware",
  private: "It shows me or my data",
  other: "Something else",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;
