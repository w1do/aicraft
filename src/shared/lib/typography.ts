const SHORT_HYPHEN_COMPOUND = /(?<![\p{L}\p{N}-])([\p{L}\p{N}]{1,3}(?:-[\p{L}\p{N}]+)+)/gu;

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function keepHyphenCompounds(value: string): string {
  return escapeHtml(value).replace(
    SHORT_HYPHEN_COMPOUND,
    '<span class="whitespace-nowrap">$1</span>',
  );
}
