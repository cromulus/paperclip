# Instance-owned direct connections

Set `PAPERCLIP_DISABLE_THIRD_PARTY_MCP_PROXIES=true` on the Paperclip server and
restart it to hide third-party MCP/OAuth broker setup. The existing
`NMC_DISABLE_HOSTED_CONNECTORS=true` switch is retained as an alias; either true
value enforces the policy. The default is false for existing deployments.

The policy removes Paperclip Cloud/legacy Paperclip ID methods, proxy-only
catalog entries such as Composio and Zapier, and Vercel Connect credential
brokering. The wizard does not offer enrollment for hidden Paperclip-managed
methods. Direct provider APIs, customer-owned OAuth registrations, provider-native
MCP endpoints, local tools and your own MCP servers remain available.

Enforcement covers catalog discovery, setup, direct connection creation/update,
OAuth start/callback and refresh, credential resolution, agent tool publication
and argument governance before cached-result replay. Existing proxy records and
credentials are preserved for audit/removal; they do not grant an exception to
the active policy. Administrators can still disable or remove old records.

Known proxy hosts are rejected even through a generic custom MCP URL. The host
classifier uses exact host boundaries, not substring matches. This is a reviewed
catalog/provider policy, not a universal network-ownership detector: operators
must review arbitrary custom URLs or locally installed code, and new broker
integrations must be classified before adding them to the catalog.

The gallery exposes `thirdPartyMcpProxiesAllowed` so clients can distinguish an
instance-owner prohibition from an instance that merely needs cloud enrollment.
No secret values or Google access/refresh tokens are copied. Google direct API
connections continue to require their own OAuth consent and scoped grants.
