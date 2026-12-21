// "hace 5 minutos", "hace 2 días": fechas que se entienden sin pensar.

export function haceCuanto(segundos, ahora = Date.now() / 1000) {
  const d = Math.max(0, Math.round(ahora - segundos));
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  if (d < 45) return 'hace un momento';
  if (d < 3600) return `hace ${plural(Math.max(1, Math.round(d / 60)), 'minuto', 'minutos')}`;
  if (d < 86400) return `hace ${plural(Math.round(d / 3600), 'hora', 'horas')}`;
  if (d < 86400 * 30) return `hace ${plural(Math.round(d / 86400), 'día', 'días')}`;
  return `hace ${plural(Math.round(d / (86400 * 30)), 'mes', 'meses')}`;
}
