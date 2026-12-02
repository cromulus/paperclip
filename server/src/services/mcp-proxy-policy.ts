/** Instance-owner policy for third-party MCP and OAuth brokers. */
import type { AppDefinition } from "@paperclipai/shared";
import { forbidden } from "../errors.js";

const PROXY_APPS = new Set(["composio", "zapier", "rube", "pipedream", "klavis", "pica", "smithery"]);
const PROXY_HOSTS = ["composio.dev", "rube.app", "pipedream.net", "pipedream.com", "zapier.com", "mcp.run", "klavis.ai", "picaos.com", "smithery.ai", "my.paperclip.app"];

export function thirdPartyMcpProxiesDisabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return [env.PAPERCLIP_DISABLE_THIRD_PARTY_MCP_PROXIES, env.NMC_DISABLE_HOSTED_CONNECTORS]
    .some(value => ["true", "1", "yes"].includes(value?.trim().toLowerCase() ?? ""));
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function isThirdPartyMcpProxyConnection(connection: { config?: unknown; transportConfig?: unknown; credentialSource?: unknown }): boolean {
  for (const config of [record(connection.config), record(connection.transportConfig)]) {
    const oauth = record(config.oauth);
    if (PROXY_APPS.has(String(config.sourceTemplateKey))
      || ["paperclip_cloud_connector", "paperclip_id_connector"].includes(String(oauth.strategy))
      || connection.credentialSource === "vercel_connect") return true;
    for (const value of [config.url, config.serverUrl, config.endpoint]) {
      if (typeof value !== "string") continue;
      try {
        const hostname = new URL(value).hostname.toLowerCase().replace(/\.$/, "");
        if (PROXY_HOSTS.some(host => hostname === host || hostname.endsWith("." + host))) return true;
      } catch { /* URL validation belongs to its existing owner. */ }
    }
  }
  return connection.credentialSource === "vercel_connect";
}

export function assertMcpProxyAllowed(connection: Parameters<typeof isThirdPartyMcpProxyConnection>[0]): void {
  if (thirdPartyMcpProxiesDisabled() && isThirdPartyMcpProxyConnection(connection)) {
    throw forbidden("Third-party MCP proxies are disabled on this instance. Use a direct provider connection or your own MCP server.", { code: "third_party_mcp_proxy_disabled" });
  }
}

export function appWithoutThirdPartyMcpProxies(app: AppDefinition): AppDefinition {
  if (!thirdPartyMcpProxiesDisabled()) return app;
  return {
    ...app,
    methods: app.methods.filter(method => !isThirdPartyMcpProxyConnection({
      config: { sourceTemplateKey: app.slug, url: method.defaults?.serverUrl, oauth: { strategy: method.oauthStrategy } },
    })).map(method => {
      if (!method.credentialSources?.vercelConnect) return method;
      const { vercelConnect: _broker, ...sources } = method.credentialSources;
      return { ...method, credentialSources: sources };
    }),
    ownershipAvailability: { ...app.ownershipAvailability, platform_shared: false },
  };
}
