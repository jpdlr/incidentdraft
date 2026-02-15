import { IncidentDraft, IncidentEvent, IncidentInput } from "./types.js";

const levelWeight: Record<string, number> = {
  info: 1,
  warn: 2,
  error: 3,
  critical: 4
};

function scoreEvent(event: IncidentEvent): number {
  const base = levelWeight[event.level ?? "info"] ?? 1;
  const msg = event.message.toLowerCase();
  const outageTerms = ["down", "outage", "timeout", "cannot", "failed", "payment", "auth"]; 
  const hit = outageTerms.some((term) => msg.includes(term));
  return hit ? base + 1 : base;
}

function deriveSeverity(events: IncidentEvent[]): IncidentDraft["severity"] {
  const score = events.reduce((total, event) => total + scoreEvent(event), 0);
  if (score >= 18) return "sev1";
  if (score >= 9) return "sev2";
  return "sev3";
}

function summarize(events: IncidentEvent[]): string {
  const first = events[0];
  const last = events[events.length - 1];
  if (!first || !last) {
    return "Incident details were not provided.";
  }

  const serviceSet = new Set(events.map((e) => e.service).filter(Boolean));
  const services = Array.from(serviceSet).join(", ");
  const window = `${first.at} to ${last.at}`;
  return services
    ? `Incident activity affected ${services} from ${window}.`
    : `Incident activity was observed from ${window}.`;
}

function buildImpact(events: IncidentEvent[]): string[] {
  const impact = new Set<string>();
  for (const event of events) {
    const message = event.message.toLowerCase();
    if (message.includes("payment")) impact.add("Payment processing instability");
    if (message.includes("auth")) impact.add("User authentication disruption");
    if (message.includes("timeout") || message.includes("down")) impact.add("Service availability degradation");
  }
  if (impact.size === 0) {
    impact.add("User-facing impact under investigation");
  }
  return Array.from(impact);
}

function suspectedCause(events: IncidentEvent[]): string {
  const deployEvent = events.find((event) => event.source === "deploy");
  if (deployEvent) {
    return `Potential regression after deployment at ${deployEvent.at}; confirm changelog and rollout sequence.`;
  }

  const errorEvent = events.find((event) => event.level === "critical" || event.level === "error");
  if (errorEvent) {
    return `Likely fault originates near: "${errorEvent.message}".`;
  }

  return "Root cause not yet confirmed; gather additional telemetry and correlate with infra changes.";
}

function actionItems(events: IncidentEvent[]): string[] {
  const items = [
    "Confirm customer impact scope and update status page.",
    "Capture first-failure signal and owner acknowledgment timestamp.",
    "Prepare rollback or mitigation playbook for next recurrence."
  ];

  if (events.some((event) => event.message.toLowerCase().includes("payment"))) {
    items.push("Add payment-flow synthetic checks with alert thresholds.");
  }

  if (events.some((event) => event.message.toLowerCase().includes("auth"))) {
    items.push("Audit auth token expiry and refresh-path error handling.");
  }

  return items;
}

export function createIncidentDraft(input: IncidentInput): IncidentDraft {
  const timeline = [...input.events].sort((a, b) => a.at.localeCompare(b.at));

  return {
    title: input.title,
    severity: deriveSeverity(timeline),
    summary: summarize(timeline),
    impact: buildImpact(timeline),
    suspectedCause: suspectedCause(timeline),
    timeline,
    actionItems: actionItems(timeline)
  };
}

export function toMarkdown(draft: IncidentDraft): string {
  const timelineLines = draft.timeline.map(
    (event) => `- ${event.at} [${event.source}] ${event.level ?? "info"}: ${event.message}`
  );
  const impactLines = draft.impact.map((item) => `- ${item}`);
  const actionLines = draft.actionItems.map((item) => `- ${item}`);

  return [
    `# ${draft.title}`,
    "",
    `**Severity:** ${draft.severity.toUpperCase()}`,
    "",
    "## Summary",
    draft.summary,
    "",
    "## Impact",
    ...impactLines,
    "",
    "## Suspected Cause",
    draft.suspectedCause,
    "",
    "## Timeline",
    ...timelineLines,
    "",
    "## Action Items",
    ...actionLines,
    ""
  ].join("\n");
}
