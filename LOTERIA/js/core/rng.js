/* Gerador pseudoaleatório com semente (sfc32) + semente criptográfica por clique. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else (root.LF = root.LF || {}).rng = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /** Semente nova a cada chamada (crypto quando disponível). */
  function newSeed() {
    const c = (typeof globalThis !== "undefined" && globalThis.crypto) || null;
    if (c && typeof c.getRandomValues === "function") {
      const a = new Uint32Array(1);
      c.getRandomValues(a);
      return a[0] >>> 0;
    }
    return (Math.floor(Math.random() * 0xffffffff) ^ Date.now()) >>> 0;
  }

  /** sfc32 inicializado a partir de uma semente de 32 bits (via splitmix32). */
  function createRng(seed) {
    let s = seed >>> 0;
    const split = () => {
      s = (s + 0x9e3779b9) >>> 0;
      let z = s;
      z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
      z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
      return (z ^ (z >>> 16)) >>> 0;
    };
    let a = split(), b = split(), c = split(), d = split();
    function next() {
      a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
      const t = (a + b) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11);
      d = (d + 1) | 0;
      const r = (t + d) | 0;
      c = (c + r) | 0;
      return (r >>> 0) / 4294967296;
    }
    for (let i = 0; i < 12; i++) next(); // aquecimento
    return next;
  }

  return { newSeed, createRng };
});
