'use strict';
function botAlert(message) {
  const post = (url, options) => url && fetch(url, { method: 'POST', signal: AbortSignal.timeout(5000), ...options }).catch(() => {});
  post(process.env.BOT_ALERT_NTFY_URL, { body: message });
  post(process.env.BOT_ALERT_DISCORD_URL, { headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ content: message.slice(0, 1900), allowed_mentions: { parse: [] } }) });
}
module.exports = { botAlert };
