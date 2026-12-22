/** Whether an action is running, to disable its buttons: `busy.run(() => save())`, then `loading={busy.now}`. */
export class Busy {
	now = $state(false);
	#action = $state('');

	/**
	 * Runs the work. `now` goes back to false even when it fails; the error goes on to the error toast. When buttons share
	 * one `Busy`, name the `action`, and give each button `loading={busy.on('approve')} disabled={busy.now}`.
	 */
	async run(work: () => Promise<unknown>, action = '') {
		this.now = true;
		this.#action = action;
		try {
			await work();
		} finally {
			this.now = false;
		}
	}

	/** Whether this one action is running: the spinner goes on the button that was pressed. */
	on(action: string) {
		return this.now && this.#action === action;
	}
}
