# PagerDuty

Connect ADI agents and assistants to [PagerDuty](https://developer.pagerduty.com/docs/pagerduty-mcp-server) through PagerDuty's official remote Model Context Protocol (MCP) server, and react automatically to incoming PagerDuty incident webhooks.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `pagerduty` | PagerDuty's official Streamable HTTP MCP server (`https://mcp.pagerduty.com/mcp`) |
| trigger | `pagerduty-webhook` | Webhook trigger (`POST /api/hooks/pagerduty-webhook`) that verifies `X-PagerDuty-Signature`, emits `pagerduty.<event_type>` ADI events, and optionally launches an on-call triage agent |

## What it does

- **Incident triage** — Query triggered and acknowledged incidents, alerts, and timelines.
- **On-call & schedules** — Look up current on-call responders, schedules, and escalation policies.
- **Services & teams** — Inspect service health, ownership, and recent incident trends.
- **Webhook automation** — Receive PagerDuty v3 webhooks (`incident.triggered`, `incident.escalated`, `incident.resolved`), verify HMAC-SHA256 signatures, emit `pagerduty.<event_type>` platform events, and optionally launch an on-call triage agent immediately.

## Install it

```sh
adi-mono marketplace install adi/pagerduty
```

This registers:

1. The `pagerduty` MCP server definition (`https://mcp.pagerduty.com/mcp`, Streamable HTTP transport) in your ADI MCP store.
2. The `pagerduty-webhook` webhook trigger (installed **disabled** by default).

Attach the MCP server to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp pagerduty
```

Verify both elements:

```sh
adi-mono mcp show pagerduty
adi-mono triggers show pagerduty-webhook
```

## Configure the webhook trigger

1. **Register on ADI Relay and enable the trigger**:

```sh
adi-mono triggers save pagerduty-webhook --enabled true \
  --extra relay=public-eu \
  --extra agent=<your-agent>
```

2. **Create a Generic Webhook (v3) in PagerDuty** — In PagerDuty (**Integrations → Generic Webhooks (v3) → New Webhook**), paste your relay URL, choose the scope and event subscriptions (`incident.triggered`, `incident.escalated`, etc.), and copy the **Signing Secret**.

3. **Store the signing secret in ADI**:

```sh
adi-mono secrets set PAGERDUTY_WEBHOOK_SECRET "<your-pagerduty-signing-secret>"
```

### Trigger settings (`[extra]`)

| key | default | description |
| --- | --- | --- |
| `webhook_secret_env` | `PAGERDUTY_WEBHOOK_SECRET` | Name of the ADI secret holding your PagerDuty v3 webhook signing secret. |
| `agent` | `""` | Optional ADI agent id to launch when a matching webhook arrives. |
| `events` | `incident.triggered,incident.escalated` | Comma-separated PagerDuty event types that launch `agent` (`*` matches all). |
| `emit_events` | `true` | Emit `pagerduty.<event_type>` events onto the ADI event bus. |

## Authentication (MCP)

- **Transport**: Streamable HTTP (`https://mcp.pagerduty.com/mcp`, or `https://mcp.eu.pagerduty.com/mcp` for EU accounts)
- **Auth**: OAuth 2.1 — sign in with your PagerDuty account when prompted.

## Verify

Once connected and authenticated, try asking your agent:

> "Show active high-urgency PagerDuty incidents and who is currently on call."

## Links

- Official MCP documentation: https://developer.pagerduty.com/docs/pagerduty-mcp-server
- PagerDuty Webhooks v3 documentation: https://developer.pagerduty.com/docs/webhooks-overview
