// View preferences that are about the player, not about a song. Kept in localStorage.

const NUMBERS = 'barsheets:numbers';
const FUNCTIONS = 'barsheets:functions';

let numbers = $state(localStorage.getItem(NUMBERS) === '1');
let functions = $state(localStorage.getItem(FUNCTIONS) === '1');

export const prefs = {
	/** Whether chords are shown as numbers (steps of the key) instead of letters. */
	get numbers(): boolean {
		return numbers;
	},
	set numbers(value: boolean) {
		numbers = value;
		localStorage.setItem(NUMBERS, value ? '1' : '0');
	},

	/** Whether chords are marked with the colour of their function in the key. */
	get functions(): boolean {
		return functions;
	},
	set functions(value: boolean) {
		functions = value;
		localStorage.setItem(FUNCTIONS, value ? '1' : '0');
	}
};
