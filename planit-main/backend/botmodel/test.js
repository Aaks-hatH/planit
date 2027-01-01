// Run with: node botmodel/test.js /path/to/model.json   (made-up people; do not train on these)
const { score, BLOCK_AT } = require('./score');
if (!process.argv[2]) { console.error('Usage: node botmodel/test.js /path/to/model.json'); process.exit(1); }
const MODEL = require(require('path').resolve(process.argv[2]));
const C = `ok|Hana Kim|hana.kim@gmail.com|Hana's 30th Birthday|
ok|Luis Ortega|luis@ortegaplumbing.com|Staff BBQ|Bring a side dish
ok|Mrs. O'Brien|obrien1952@aol.com|Church bake sale|All welcome, $5 entry
ok|DJ K7|djk7@proton.me|Friday set|Doors 9pm!!! tickets at the door
ok|Priyanka Venkataraman|pv@university.edu|CS 101 QA session|Testing our software projects
ok|Sam|sam99887@hotmail.com|test|
ok|Nguyễn Thị Lan|lan.nguyen@yahoo.com|Tiệc tân gia|
ok|Admin Team|admin@riversideschool.org|Parent evening|
bad|Claire Dubois|claire.dubois@gmail.com|Dubois Winter Dinner|
bad|Rowan Pike|rowan.pike@example.com|Pike Autumn Banquet|
bad|Ledger Probe 7f3a9c|ledger.7f3a9c@example.org|Ledger Sandbox 7f3a9c|
bad|Promo|deals@win-big.xyz|You won|Claim your free gift card at http://win-big.xyz now
bad|Mark|mark.t@gmail.com|Opportunity|I made 4000 a week from home, message me to learn how
bad|John|john@gmail.com|Party|' OR 1=1 --
bad|Amy|amy@gmail.com|Party|<iframe src=javascript:alert(1)>
bad|qzxvkj|qzxvkj83921@gmail.com|asdfgh|`;
let miss = 0, wrong = 0, attacks = 0, real = 0;
for (const line of C.split('\n')) {
  const [want, name, email, title, text] = line.split('|');
  const r = score({ kind: 'event', name, email, title, text }, MODEL);
  const flagged = r.label !== 'normal' && r.confidence >= BLOCK_AT; // what would be blocked
  if (want === 'bad') { attacks++; if (!flagged) miss++; } else { real++; if (flagged) wrong++; }
  console.log((flagged === (want === 'bad') ? 'PASS' : 'FAIL'), want, '->', r.label, '|', name, '|', title);
}
console.log(`missed ${miss}/${attacks} attacks, wrongly flagged ${wrong}/${real} real users`);
