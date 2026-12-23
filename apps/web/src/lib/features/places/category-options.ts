import { categories } from '@tercero/shared';

/** The categories as the choices of a `Select`. */
export const categoryOptions = categories.map((c) => ({ value: c.slug, label: c.name }));
