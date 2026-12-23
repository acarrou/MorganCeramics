// Accept only Stripe's standard hosted product links. Neither test links,
// arbitrary redirects nor secret API keys belong in a product listing.
export function livePaymentLink(value: string) {
  return /^https:\/\/buy\.stripe\.com\/(?!test_)[a-zA-Z0-9]{8,128}$/.test(
    value,
  );
}
export const invalidLink =
  "Use a live https://buy.stripe.com/ link without tracking parameters. Test links and API keys can’t be used.";
