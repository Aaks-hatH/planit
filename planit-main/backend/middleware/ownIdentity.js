// Who is acting comes from the verified event token, never from the request body. (Findings 20, 21, 28, 31)
module.exports = (flag) => (req, res, next) => {
  if (flag && req.event?.settings?.[flag] === false) return res.status(403).json({ error: 'The organizer has turned this off.' });
  const me = req.eventAccess?.username;
  if (!me) return res.status(403).json({ error: 'Please join the event again.' });
  const claimed = String(req.body?.username ?? '').trim();
  if (claimed && claimed !== me.trim() && !req.eventAccess.isAdminAccess) return res.status(403).json({ error: 'You can only act as yourself.' });
  req.body = { ...req.body, username: me, createdBy: me };
  next();
};
