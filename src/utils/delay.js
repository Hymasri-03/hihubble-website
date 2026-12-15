export function simulateNetworkDelay(minMs = 300, maxMs = 550) {
  const duration = Math.floor(minMs + Math.random() * Math.max(0, maxMs - minMs));
  return new Promise((resolve) => {
    window.setTimeout(resolve, duration);
  });
}
