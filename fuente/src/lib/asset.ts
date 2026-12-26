/** Antepone la carpeta de GitHub Pages a los archivos de /public. */
export const asset = (path: string): string =>
  (process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/" + path.replace(/^\.?\//, "");
