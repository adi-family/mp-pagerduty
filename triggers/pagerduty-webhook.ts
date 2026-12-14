import { agents, events, secrets, trigger } from "@adi/sdk";

if (!trigger.hasPayload()) {
  console.log("[pagerduty-webhook] empty payload (manual test fire) — nothing to process");
  process.exit(0);
}

const rawBytes = await trigger.rawPayload();
const headers = await trigger.headers();

const secretVar = trigger.extra("webhook_secret_env", "PAGERDUTY_WEBHOOK_SECRET")!;
const webhookSecret = await secrets.get(secretVar);
const sigHeader = headers["x-pagerduty-signature"];

if (webhookSecret) {
  if (!sigHeader?.trim()) {
    console.error("[pagerduty-webhook] missing X-PagerDuty-Signature header");
    process.exit(1);
  }
  const signatures = sigHeader
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.toLowerCase().startsWith("v1="));
  if (signatures.length === 0) {
    console.error("[pagerduty-webhook] malformed X-PagerDuty-Signature header");
    process.exit(1);
  }
  const valid = signatures.some((sig) =>
    trigger.verifyHmac({
      secret: webhookSecret,
      signature: sig,
      payload: rawBytes,
      prefix: "v1=",
    }),
  );
  if (!valid) {
    console.error("[pagerduty-webhook] invalid X-PagerDuty-Signature");
    process.exit(1);
  }
} else {
  console.warn(
    `[pagerduty-webhook] ${secretVar} is not set — skipping X-PagerDuty-Signature verification`,
  );
}

let payload: Record<string, any>;
try {
  payload = JSON.parse(new TextDecoder().decode(rawBytes));
} catch (err) {
  console.error(`[pagerduty-webhook] payload is not valid JSON: ${err}`);
  process.exit(1);
}

const ev = payload.event ?? {};
const rawType = typeof ev.event_type === "string" ? ev.event_type.toLowerCase() : "event";
const eventType = rawType.replace(/[^a-z0-9._-]+/g, "_") || "event";
const data = ev.data ?? {};

const incidentId: string = data.id ?? "";
const incidentNumber = data.number;
const title: string = data.title ?? "(untitled incident)";
const urgency: string = data.urgency ?? "";
const status: string = data.status ?? "";
const service: string = data.service?.summary ?? "";
const url: string = data.html_url ?? "";

console.log(
  `[pagerduty-webhook] ${eventType}${incidentNumber ? ` #${incidentNumber}` : ""}: ${title}${url ? ` (${url})` : ""}`,
);

const summary = {
  event_type: eventType,
  ...(ev.id ? { event_id: String(ev.id) } : {}),
  ...(incidentId ? { incident_id: incidentId } : {}),
  ...(incidentNumber !== undefined ? { incident_number: incidentNumber } : {}),
  title,
  ...(urgency ? { urgency } : {}),
  ...(status ? { status } : {}),
  ...(service ? { service } : {}),
  ...(url ? { url } : {}),
  ...(ev.occurred_at ? { occurred_at: ev.occurred_at } : {}),
};

if (trigger.extraBool("emit_events", true)) {
  const eventName = `pagerduty.${eventType}`;
  try {
    await events.emit(eventName, summary);
  } catch (err) {
    console.error(`[pagerduty-webhook] failed to emit ${eventName}: ${err}`);
  }
}

const agent = trigger.extra("agent");
const eventsRaw = trigger.extra("events", "incident.triggered,incident.escalated")!;
const allowedEvents =
  eventsRaw === "*"
    ? null
    : new Set(
        eventsRaw
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
      );

if (agent && (!allowedEvents || allowedEvents.has(eventType))) {
  const lines = [
    `PagerDuty ${eventType}${incidentNumber ? ` (#${incidentNumber})` : ""}: ${title}`,
    service ? `Service: ${service}` : "",
    urgency ? `Urgency: ${urgency}` : "",
    status ? `Status: ${status}` : "",
    incidentId ? `Incident ID: ${incidentId}` : "",
    url ? `URL: ${url}` : "",
    "",
    "Use the pagerduty MCP server to inspect the incident details, alerts, timeline, and current on-call responders, then summarize the likely root cause and immediate mitigation steps.",
  ].filter((line, idx, arr) => line !== "" || (idx > 0 && idx < arr.length - 1));

  try {
    await agents.run(agent, { message: lines.join("\n") });
  } catch (err) {
    console.error(`[pagerduty-webhook] failed to launch agent ${agent}: ${err}`);
    process.exit(1);
  }
}
