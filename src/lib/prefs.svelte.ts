// View preferences that are about the player, not about a song. Kept in localStorage.

const NUMBERS = 'barsheets:numbers';

let numbers = $state(localStorage.getItem(NUMBERS) === '1');

export const prefs = {
	/** Whether chords are shown as numbers (steps of the key) instead of letters. */
	get numbers(): boolean {
		return numbers;
	},
	set numbers(value: boolean) {
		numbers = value;
		localStorage.setItem(NUMBERS, value ? '1' : '0');
	}
};
