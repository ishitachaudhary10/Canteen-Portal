// Prices are stored as integer paise in MongoDB to avoid floating-point errors.
export function formatPaise(paise) {
  const rupees = Number(paise || 0) / 100;
  return Number.isInteger(rupees) ? `₹${rupees}` : `₹${rupees.toFixed(2)}`;
}

export function paiseToRupeesInput(paise) {
  const rupees = Number(paise || 0) / 100;
  return Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2);
}

export function rupeesInputToPaise(input) {
  const trimmed = String(input ?? '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const paise = Math.round(Number(trimmed) * 100);
  return Number.isInteger(paise) && paise >= 1 ? paise : null;
}
