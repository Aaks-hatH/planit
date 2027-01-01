// One check-in at a time per event while capacity limits are on, across all servers. (Finding 34)
const Event = require('../models/Event');

module.exports = async function capacityLock(req, res, next) {
  try {
    const _id = req.params.eventId;
    const s = (await Event.findById(_id).select('checkinSettings').lean())?.checkinSettings;
    if (!s?.enableCapacityLimits || !s.maxTotalAttendees) return next();
    for (let i = 0; i < 50; i++) {
      const until = new Date(Date.now() + 10000); // expires by itself if a server dies
      const got = await Event.updateOne({ _id, $or: [{ checkinLockUntil: null }, { checkinLockUntil: { $lt: new Date() } }] },
        { $set: { checkinLockUntil: until } }, { timestamps: false });
      if (got.modifiedCount) {
        res.once('close', () => Event.updateOne({ _id, checkinLockUntil: until }, { $set: { checkinLockUntil: null } }, { timestamps: false }).catch(() => {}));
        return next();
      }
      await new Promise(r => setTimeout(r, 100));
    }
    return res.status(503).json({ error: 'Check-in is busy. Please scan again.' });
  } catch (err) { next(err); }
};
