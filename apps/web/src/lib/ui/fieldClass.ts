/** The height of every control: big enough for a finger on a touch screen, compact with a mouse. */
export const controlHeight = 'min-h-11 pointer-fine:min-h-10';

/** The look of every text control (Input, Select, Textarea). Restyle them here. The text is 16px on touch: iOS zooms in on less. */
export const fieldClass =
	'w-full rounded-control border border-line bg-surface px-3 py-1.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft pointer-fine:text-sm';
