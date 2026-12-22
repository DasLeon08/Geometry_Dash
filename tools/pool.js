/*
 * Arbeit auf alle Prozessorkerne verteilen: ruft in Workern file[fn](job) auf.
 * Ergebnisse kommen in der Reihenfolge der Aufträge zurück.
 */
'use strict';
const os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

if (!isMainThread && workerData && workerData.pool) {
  const mod = require(workerData.file);
  parentPort.on('message', (m) => {
    let res = null, error = null;
    try { res = mod[workerData.fn](m.job); } catch (e) { error = e && e.stack; }
    parentPort.postMessage({ i: m.i, res, error });
  });
} else {
  module.exports.map = (file, fn, jobs) => new Promise((resolve, reject) => {
    const out = new Array(jobs.length);
    let next = 0, done = 0;
    if (!jobs.length) { resolve(out); return; }
    const n = Math.min(jobs.length, Number(process.env.JOBS) || os.cpus().length);
    for (let k = 0; k < n; k++) {
      const w = new Worker(__filename, { workerData: { pool: true, file, fn } });
      const feed = () => { if (next < jobs.length) { const i = next++; w.postMessage({ i, job: jobs[i] }); } else w.terminate(); };
      w.on('message', (m) => {
        if (m.error) { reject(new Error(m.error)); return; }
        out[m.i] = m.res;
        done++;
        if (done === jobs.length) resolve(out);
        feed();
      });
      w.on('error', reject);
      feed();
    }
  });
}
