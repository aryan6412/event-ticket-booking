export function formatMoney(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) {
    return "0.00";
  }
  return numeric.toFixed(2);
}

export function calculateBookingTotal(ticketPrice, tickets) {
  const priceCents = Math.round(Number(ticketPrice) * 100);
  const count = Number.isFinite(Number(tickets)) ? Math.trunc(Number(tickets)) : 0;
  if (!Number.isFinite(priceCents) || count <= 0) {
    return "0.00";
  }
  return ((priceCents * count) / 100).toFixed(2);
}

export function formatBookingEquation(ticketPrice, tickets) {
  const unitPrice = formatMoney(ticketPrice);
  const total = calculateBookingTotal(ticketPrice, tickets);
  return `${tickets} × ₹${unitPrice} = ₹${total}`;
}

export function clampTicketCount(nextCount, maxSeats) {
  const max = Math.max(0, Math.trunc(Number(maxSeats) || 0));
  if (max === 0) {
    return 0;
  }
  const parsed = Number(nextCount);
  if (!Number.isFinite(parsed)) {
    return 1;
  }
  const whole = Math.trunc(parsed);
  return Math.min(max, Math.max(1, whole));
}
