import { afterEach, describe, expect, it, vi } from "vitest";
import { getConnectableAppDefinition } from "@paperclipai/shared";
import { appWithoutThirdPartyMcpProxies, assertMcpProxyAllowed, isThirdPartyMcpProxyConnection, thirdPartyMcpProxiesDisabled } from "../services/mcp-proxy-policy.js";
import { paperclipCloudConnectorConfigFromEnv } from "../services/paperclip-cloud-connector.js";
import { vercelConnectIntegrationStatus } from "../services/vercel-connect.js";

afterEach(() => vi.unstubAllEnvs());
describe("instance-owned MCP proxy policy", () => {
  it("is opt-in and accepts the existing instance switch", () => {
    expect(thirdPartyMcpProxiesDisabled({})).toBe(false);
    expect(thirdPartyMcpProxiesDisabled({PAPERCLIP_DISABLE_THIRD_PARTY_MCP_PROXIES:"true"})).toBe(true);
    expect(thirdPartyMcpProxiesDisabled({NMC_DISABLE_HOSTED_CONNECTORS:"true"})).toBe(true);
  });
  it.each([
    {config:{sourceTemplateKey:"zapier"}},
    {config:{oauth:{strategy:"paperclip_cloud_connector"}}},
    {config:{oauth:{strategy:"paperclip_id_connector"}}},
    {credentialSource:"vercel_connect"},
    {config:{url:"https://mcp.composio.dev/mcp"}},
    {transportConfig:{url:"https://api.pipedream.net/mcp"}},
  ])("blocks known broker configuration: %j", connection => {
    vi.stubEnv("PAPERCLIP_DISABLE_THIRD_PARTY_MCP_PROXIES","true");
    expect(isThirdPartyMcpProxyConnection(connection)).toBe(true);
    expect(() => assertMcpProxyAllowed(connection)).toThrow(/disabled/);
  });
  it("preserves self-hosted servers, provider-native MCP and direct APIs", () => {
    vi.stubEnv("PAPERCLIP_DISABLE_THIRD_PARTY_MCP_PROXIES","true");
    for (const url of ["https://aurelius.koi-neon.ts.net/mcp", "https://mcp.vercel.com/mcp", "https://gmailmcp.googleapis.com/mcp/v1", "https://gmail.googleapis.com/", "https://notcomposio.dev/mcp"]) {
      expect(() => assertMcpProxyAllowed({config:{url}})).not.toThrow();
    }
    expect(appWithoutThirdPartyMcpProxies(getConnectableAppDefinition("gmail")!).methods.some(m => m.key === "customer-workspace-api")).toBe(true);
    expect(appWithoutThirdPartyMcpProxies(getConnectableAppDefinition("zapier")!).methods).toEqual([]);
  });
  it("does not initialize a hosted identity and disables existing Vercel token resolution", () => {
    const env={PAPERCLIP_DISABLE_THIRD_PARTY_MCP_PROXIES:"true", PAPERCLIP_VERCEL_CONNECT_ENABLED:"true",PAPERCLIP_VERCEL_CONNECT_ACCESS_TOKEN:"fixture"};
    expect(paperclipCloudConnectorConfigFromEnv(env)).toBeNull();
    expect(vercelConnectIntegrationStatus(env)).toMatchObject({enabled:false,configured:false});
  });
});
