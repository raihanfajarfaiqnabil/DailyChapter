/** Buang tanda Markdown yang lolos dari AI tanpa merusak hitungan seperti 2*3 atau nama_berkas. */
export const tidy = (text: string) => text
  .replace(/^#{1,6}\s+/gm, '')
  .replace(/^(\s*)[-*]\s+(?=\S)/gm, '$1• ')
  .replace(/\*\*(?=\S)([^\n]*?\S)\*\*/g, '$1')
  .replace(/(^|[^\p{L}\p{N}*])\*(?=\S)([^*\n]*?[^*\s])\*(?![\p{L}\p{N}*])/gmu, '$1$2');
