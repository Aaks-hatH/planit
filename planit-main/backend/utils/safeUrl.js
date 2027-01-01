// Outbound requests to user-supplied URLs must never reach private or reserved addresses. (Finding 29)
const net = require('net'), dns = require('dns'), http = require('http'), https = require('https');
const axios = require('axios');

const blocked = new net.BlockList();
for (const [a, p] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]]) blocked.addSubnet(a, p, 'ipv4');
for (const [a, p] of [['::', 128], ['::1', 128], ['64:ff9b::', 96], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]]) blocked.addSubnet(a, p, 'ipv6');
const isBlocked = ip => blocked.check(ip, net.isIPv6(ip) ? 'ipv6' : 'ipv4');
const refuse = () => Object.assign(new Error('That address is not allowed.'), { status: 400 });

// Checked at connect time too, so a DNS answer that changes after saving cannot slip through.
function lookup(host, options, cb) {
  dns.lookup(host, options, (err, address, family) => {
    if (err) return cb(err);
    const list = Array.isArray(address) ? address.map(a => a.address) : [address];
    if (list.some(isBlocked)) return cb(refuse());
    cb(null, address, family);
  });
}

async function assertPublicUrl(value) {
  let u;
  try { u = new URL(value); } catch { throw refuse(); }
  if (!['http:', 'https:'].includes(u.protocol)) throw refuse();
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const ips = net.isIP(host) ? [host] : (await dns.promises.lookup(host, { all: true }).catch(() => [])).map(a => a.address);
  if (!ips.length || ips.some(isBlocked)) throw refuse();
}

const httpAgent = new http.Agent({ lookup }), httpsAgent = new https.Agent({ lookup });
async function safePost(url, body, options) {
  await assertPublicUrl(url);
  return axios.post(url, body, { ...options, httpAgent, httpsAgent, maxRedirects: 0, proxy: false });
}
module.exports = { assertPublicUrl, safePost };
