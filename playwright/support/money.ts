/** Cents to the app's balance format, "$1,509.53": what the Cypress tests build with dinero.js. */
export function usd(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}
