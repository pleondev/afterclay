/* The kit was written for a page. In a worker, these few names are missing. */
self.window = self; self.innerWidth = 1; self.innerHeight = 1; self.devicePixelRatio = 1; self.reduced = false; self.coarse = false;
self.matchMedia = (q) => ({ matches: /reduced/.test(q) ? self.reduced : /coarse/.test(q) ? self.coarse : false, addEventListener() {} });
self.document = { hidden: false, documentElement: { dataset: {} }, createElement: () => new OffscreenCanvas(1, 1), createElementNS: () => new OffscreenCanvas(1, 1), addEventListener() {} };
