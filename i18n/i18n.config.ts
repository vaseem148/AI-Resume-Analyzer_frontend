/** Arabic has forms for none, one, two, three to ten, and more. */
const arabic = (n: number, forms: number) => {
  if (forms < 5) return Math.min(n, forms - 1);
  if (n < 3) return n;
  return n % 100 >= 3 && n % 100 <= 10 ? 3 : 4;
};

export default defineI18nConfig(() => ({
  legacy: false,
  fallbackLocale: "en",
  pluralRules: { ar: arabic },
}));
