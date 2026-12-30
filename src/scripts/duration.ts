export const duration = (ms: number) => (ms < 1 ? 'under 1 ms' : `${ms.toFixed(1)} ms`);
