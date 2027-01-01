// Only organizers ever receive guest PINs; everyone else just learns whether one exists. (Finding 32)
module.exports = (req, res, next) => {
  if (req.eventAccess?.role === 'organizer') return next();
  const json = res.json.bind(res);
  res.json = (body) => json(body === undefined ? body : JSON.parse(JSON.stringify(body, (k, v) => {
    if (!v || typeof v !== 'object' || !('securityPin' in v || 'pinHash' in v)) return v;
    const { securityPin, pinHash, ...rest } = v;
    return { ...rest, hasPin: rest.hasPin ?? !!securityPin };
  })));
  next();
};
