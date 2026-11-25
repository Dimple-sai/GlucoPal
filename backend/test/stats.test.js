const test = require('node:test');
const assert = require('node:assert/strict');
const { computeStats } = require('../src/utils/stats');

test('computes highest, lowest, average and count', () => {
  assert.deepEqual(computeStats([100, 150, 130, 120]), {
    count: 4,
    highest: 150,
    lowest: 100,
    average: 125,
  });
});

test('rounds the average to 1 decimal', () => {
  assert.equal(computeStats([100, 101, 101]).average, 100.7);
  assert.equal(computeStats([100, 100, 101]).average, 100.3);
});

test('returns an empty result when there are no readings', () => {
  assert.deepEqual(computeStats([]), { count: 0, highest: null, lowest: null, average: null });
});
