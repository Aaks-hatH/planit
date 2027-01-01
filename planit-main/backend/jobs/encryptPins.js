// Encrypts any PINs still stored as plain text, once the database connects. Safe to run on every start.
const { encryptPin } = require('../utils/pinCrypto');

module.exports = (mongoose) => mongoose.connection.once('open', async () => {
  try {
    const col = mongoose.connection.collection('invites');
    let n = 0;
    for await (const d of col.find({ securityPin: { $nin: ['', null], $not: /^enc:/ } })) {
      await col.updateOne({ _id: d._id, securityPin: d.securityPin }, { $set: { securityPin: encryptPin(d.securityPin) } });
      n++;
    }
    if (n) console.log(`[pins] Encrypted ${n} stored guest PINs`);
  } catch (err) {
    console.error('[pins] Encryption pass failed, will retry on next start:', err.message);
  }
});
