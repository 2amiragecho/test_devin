export function formatPrice(price: number | null): string {
  if (price === null) return 'не указано';
  return price.toLocaleString('ru-RU', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }) + ' \u20BD';
}
