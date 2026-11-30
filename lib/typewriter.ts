/* Shared between the chat's typing effect and the turn that saves the reply: the reply is saved
 * (and replaces the live bubble) only after the typing effect has shown all of it. */
export const typed = { len: 0, mounted: false };

export function waitTyped(n: number, cap = 12_000) {
  return new Promise<void>((resolve) => {
    const t0 = Date.now();
    const tick = () => {
      if (!typed.mounted || typed.len >= n || Date.now() - t0 > cap) return resolve();
      setTimeout(tick, 40);
    };
    tick();
  });
}
