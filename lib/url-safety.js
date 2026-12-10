import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

// A public scanner must not be used to reach the server's private network.
const blocked = new BlockList();
for (const [address, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10],
  ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 4], ["240.0.0.0", 4],
]) blocked.addSubnet(address, bits, "ipv4");
for (const [address, bits] of [
  ["::", 128], ["::1", 128], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8],
]) blocked.addSubnet(address, bits, "ipv6");

export function parseTarget(value) {
  if (typeof value !== "string" || !value.trim()) throw new Error("Enter a website URL.");
  let url;
  try { url = new URL(value.trim()); } catch { throw new Error("Enter a valid URL, including https://."); }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only HTTP and HTTPS URLs can be scanned.");
  if (url.username || url.password) throw new Error("URLs containing a username or password are not supported.");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) {
    throw new Error("Local and private network addresses cannot be scanned.");
  }
  return url;
}

// Check every request, including redirects and page resources, before loading it.
export async function assertPublicUrl(value) {
  const url = parseTarget(value);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  let addresses;
  try {
    addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new Error("The website address could not be resolved.");
  }
  if (!addresses.length || addresses.some(({ address, family }) => blocked.check(address, family === 6 ? "ipv6" : "ipv4"))) {
    throw new Error("Local and private network addresses cannot be scanned.");
  }
  return url.toString();
}
