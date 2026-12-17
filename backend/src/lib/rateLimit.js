// Limite per IP a finestra fissa, in memoria.
// ponytail: memoria del singolo processo → store condiviso (es. Redis) se l'API gira su più istanze
export function rateLimit(max, windowMs) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 10_000) for (const [k, h] of hits) if (now > h.reset) hits.delete(k); // niente crescita senza limite
    const h = hits.get(req.ip);
    if (!h || now > h.reset) {
      hits.set(req.ip, { n: 1, reset: now + windowMs });
      return next();
    }
    if (++h.n > max) {
      res.set('Retry-After', String(Math.ceil((h.reset - now) / 1000)));
      return res.status(429).json({ error: 'Troppe richieste, riprova tra poco' });
    }
    next();
  };
}
