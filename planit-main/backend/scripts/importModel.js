// One-time import of model.json into MongoDB (encrypted).
//   node scripts/importModel.js /path/to/model.json [--replace]
// Needs MONGODB_URI and PLANIT_LICENSE_KEY: the same values the backend uses.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const mongoose = require('mongoose');
const store = require('../services/modelStore');

(async () => {
  const [file, flag] = process.argv.slice(2);
  if (!file) throw new Error('Usage: node scripts/importModel.js /path/to/model.json [--replace]');
  if (!process.env.MONGODB_URI || !/^[0-9a-f]{64}$/i.test(process.env.PLANIT_LICENSE_KEY || '')) {
    throw new Error('Set MONGODB_URI and PLANIT_LICENSE_KEY first.');
  }
  const model = JSON.parse(fs.readFileSync(file, 'utf8'));
  await mongoose.connect(process.env.MONGODB_URI);
  await store.migrate();
  if (flag !== '--replace' && await store.Model.exists({})) {
    throw new Error('The database already has a model (possibly a newer trained one). Add --replace to put this file in front of it.');
  }
  await store.save(model, { source: 'import' });
  await store.reload(); // proves it decrypts
  console.log('Imported and verified. Now delete your local copy of model.json.');
})().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
