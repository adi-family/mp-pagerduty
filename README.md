# PagerDuty MCP

Connect ADI agents and assistants to [PagerDuty](https://developer.pagerduty.com/docs/pagerduty-mcp-server) through PagerDuty's official remote Model Context Protocol (MCP) server. Triage active incidents, check on-call schedules and escalation policies, inspect services, and coordinate responses.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `pagerduty` | PagerDuty's official Streamable HTTP MCP server (`https://mcp.pagerduty.com/mcp`) |

## What it does

- **Incident triage** — Query triggered and acknowledged incidents, alerts, and timelines.
- **On-call & schedules** — Look up current on-call responders, schedules, and escalation policies.
- **Services & teams** — Inspect service health, ownership, and recent incident trends.

## Install it

```sh
adi-mono marketplace install adi/pagerduty
```

This registers the `pagerduty` MCP server definition (`https://mcp.pagerduty.com/mcp`, Streamable HTTP transport) in your ADI MCP store.

Attach it to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp pagerduty
```

Verify the server definition:

```sh
adi-mono mcp show pagerduty
```

## Authentication

- **Transport**: Streamable HTTP (`https://mcp.pagerduty.com/mcp`, or `https://mcp.eu.pagerduty.com/mcp` for EU accounts)
- **Auth**: OAuth 2.1 — sign in with your PagerDuty account when prompted.

## Verify

Once connected and authenticated, try asking your agent:

> "Show active high-urgency PagerDuty incidents and who is currently on call."

## Links

- Official MCP documentation: https://developer.pagerduty.com/docs/pagerduty-mcp-server
