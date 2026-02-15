export type IncidentEvent = {
  at: string;
  source: "alert" | "log" | "deploy" | "ticket" | "manual";
  level?: "info" | "warn" | "error" | "critical";
  message: string;
  service?: string;
};

export type IncidentInput = {
  title: string;
  events: IncidentEvent[];
};

export type IncidentDraft = {
  title: string;
  severity: "sev1" | "sev2" | "sev3";
  summary: string;
  impact: string[];
  suspectedCause: string;
  timeline: IncidentEvent[];
  actionItems: string[];
};
