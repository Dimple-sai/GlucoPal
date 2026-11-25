// Highest / lowest / average (1 decimal) / count for a list of numbers.
function computeStats(values) {
  const count = values.length;
  if (count === 0) {
    return { count: 0, highest: null, lowest: null, average: null };
  }
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    count,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Math.round((sum / count) * 10) / 10,
  };
}

module.exports = { computeStats };
