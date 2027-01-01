const { parentPort, workerData } = require('worker_threads');
const { train, generate, evaluate } = require('../botmodel/train');
const { realBlocked } = require('../botmodel/realCheck');
const { current } = workerData;
const lessons = workerData.lessons.map(l => ({ ...l, verified: true }));
const exam = generate(1500);
train([...generate(16000), ...lessons], { epochs: 12 }).then(m => {
  const a = evaluate(m, exam), b = evaluate(current, exam);
  parentPort.postMessage({ data: JSON.stringify(m), missed: a.missed, wrong: a.wronglyFlagged, blocksMorePeople: realBlocked(m) > realBlocked(current), before: { missed: b.missed, wrong: b.wronglyFlagged } });
});
