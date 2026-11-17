// Class merging for `$ui` components. A caller's `class` wins over the component's own: `<Button class="rounded-lg">`
// replaces `rounded-full` instead of fighting it in the CSS order. Use `tv` for components with variants.
import type { ClassValue } from 'svelte/elements';
import { cnMerge, createTV } from 'tailwind-variants/config';

// `rounded-card` comes from `--radius-card` in app.css. Tell the merger that it belongs with the other radii.
const config = { twMergeConfig: { extend: { theme: { radius: ['card'] } } } };

type Input = ClassValue | boolean | null | undefined;

/** Joins class values (strings, arrays, objects; falsy skipped) and resolves conflicts: the last one wins. */
export const cn = (...inputs: Input[]) => cnMerge(...(inputs as string[]))(config);
export const tv = createTV(config);
