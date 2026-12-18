// Le query devono avere un ordinamento stabile con chiave univoca.
export async function allPages(query, size = 100) {
  const result = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await query().range(from, from + size - 1);
    if (error) throw error;
    result.push(...data);
    if (data.length < size) return result;
  }
}

// Evita URL PostgREST troppo lunghi sulle clausole IN.
export async function inBatches(values, query, size = 60) {
  const result = [];
  for (let i = 0; i < values.length; i += size) {
    result.push(...await query(values.slice(i, i + size)));
  }
  return result;
}
