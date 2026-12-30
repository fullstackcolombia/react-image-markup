/** Canvas stand-in that logs every draw call with the style in force at that moment. */
export interface Call {
  name: string;
  args: unknown[];
  alpha: unknown;
  composite: unknown;
  fillStyle: unknown;
}

export function createMockContext(matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) {
  const calls: Call[] = [];
  const state: Record<string, unknown> = {};
  const stack: Record<string, unknown>[] = [];
  const special: Record<string, unknown> = {
    save: () => stack.push({ ...state }),
    restore: () => Object.assign(state, stack.pop()),
    getTransform: () => matrix,
    measureText: (line: string) => ({ width: line.length * 10 }),
  };
  const ctx = new Proxy(state, {
    get(target, key: string) {
      if (key in special) return special[key];
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        calls.push({
          name: key,
          args,
          alpha: target.globalAlpha,
          composite: target.globalCompositeOperation,
          fillStyle: target.fillStyle,
        });
      };
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls, names: () => calls.map((call) => call.name) };
}
