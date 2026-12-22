// Class merging for `$ui` components. A caller's `class` wins over the component's own: `<Button class="rounded-full">`
// replaces `rounded-control` instead of fighting it in the CSS order. Use `tv` for components with variants.
import type { ClassValue } from 'svelte/elements';
import { cnMerge, createTV } from 'tailwind-variants/config';

// `rounded-card` and `rounded-control` come from app.css. Tell the merger that they belong with the other radii.
const config = { twMergeConfig: { extend: { theme: { radius: ['card', 'control'] } } } };

type Input = ClassValue | boolean | null | undefined;

/** Joins class values (strings, arrays, objects; falsy skipped) and resolves conflicts: the last one wins. */
export const cn = (...inputs: Input[]) => cnMerge(...(inputs as string[]))(config);
export const tv = createTV(config);
