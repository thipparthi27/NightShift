// Prices are whole numbers of cents, so 1000 means 10.00

export function calculateSubtotal(items) {
  let subtotal = 0;
  for (const item of items) {
    subtotal += item.priceCents * item.quantity;
  }
  return subtotal;
}

export function calculateTax(subtotal, taxRate) {
  return Math.round(subtotal * taxRate);
}

export function calculateTotal(items, taxRate) {
  const subtotal = calculateSubtotal(items);
  const tax = calculateTax(subtotal, taxRate);
  return subtotal + tax;
}

export function applyDiscount(totalCents, percent) {
  return Math.round((totalCents * (100 - percent)) / 100);
}

export function formatPrice(cents) {
  return "$" + (cents / 100).toFixed(2);
}
