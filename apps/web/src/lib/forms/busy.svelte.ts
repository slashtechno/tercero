/** Whether an action is running, to disable its buttons: `busy.run(() => save())`, then `loading={busy.now}`. */
export class Busy {
	now = $state(false);

	/** Runs the work. `now` goes back to false even when it fails; the error goes on to the error toast. */
	async run(work: () => Promise<unknown>) {
		this.now = true;
		try {
			await work();
		} finally {
			this.now = false;
		}
	}
}
