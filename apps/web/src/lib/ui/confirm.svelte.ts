// Asks before something that is hard to take back. `ConfirmDialog` (one per app, in the root layout) draws it.

export type Question = {
	/** The question, naming the thing: "Delete Small World Coffee?" */
	title: string;
	/** What happens next, in one or two sentences. */
	body?: string;
	/** The button that does it, as a verb: "Delete". */
	action: string;
	tone?: 'normal' | 'danger';
};

class Confirmation {
	question = $state<Question | null>(null);
	#answer: ((yes: boolean) => void) | null = null;

	ask(question: Question): Promise<boolean> {
		this.answer(false); // a new question replaces one that is still open
		this.question = question;
		return new Promise((resolve) => {
			this.#answer = resolve;
		});
	}
	answer(yes: boolean) {
		this.question = null;
		this.#answer?.(yes);
		this.#answer = null;
	}
}
export const confirmation = new Confirmation();

/** Resolves to true when the person chooses the action, and false when they cancel or press Escape. */
export const confirmAction = (question: Question) => confirmation.ask(question);
