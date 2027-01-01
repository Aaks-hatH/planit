// Made-up but ordinary people. A retrained model is rejected if it blocks more of them than the
// current one does. Do not add these to the training data.
const { predict, BLOCK_AT } = require('./score');
const PEOPLE = [['Hannah Lee','hannah.lee@gmail.com'],['Mo','mo_2008@gmail.com'],['Priyanka V','pv@university.edu'],["Mrs. O'Brien",'obrien1952@aol.com'],
  ['Li Na','lina_1993@outlook.com'],['Sam','sam99887@hotmail.com'],['Ana Ruiz','ana@ruizdesign.co'],['Tom Test','tom.test@gmail.com'],['J','jk@proton.me'],['Grandma Rose','rose1948@comcast.net']];
const NOTES = ['','yes!','cant wait','+2, me and the kids','I have a peanut allergy','Running 20 min late, sorry','Gracias por la invitación','call me 732-555-0188',
  'Can I pay $10 at the door?','see you there!!!','nope, out of town','Do you need help setting up? https://docs.google.com/x','好的','lol ok'];
const SAMPLES = PEOPLE.flatMap(([name, email]) => NOTES.map(text => ({ kind: 'rsvp', name, email, title: '', text })));
const realBlocked = model => SAMPLES.filter(s => { const r = predict(model, s, undefined, false); return r.label !== 'normal' && r.confidence >= BLOCK_AT; }).length;
module.exports = { realBlocked };
