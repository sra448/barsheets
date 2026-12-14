// View preferences that are about the player, not about a song. Kept in localStorage.

const NUMBERS = 'barsheets:numbers';
const FUNCTIONS = 'barsheets:functions';
const DARK = 'barsheets:dark';

let numbers = $state(localStorage.getItem(NUMBERS) === '1');
let functions = $state(localStorage.getItem(FUNCTIONS) === '1');
// app.html has already put the class on the page, before anything was drawn.
let dark = $state(localStorage.getItem(DARK) === '1');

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
	},

	/** Whether the app is shown in dark colours. Stage mode is dark either way. */
	get dark(): boolean {
		return dark;
	},
	set dark(value: boolean) {
		dark = value;
		localStorage.setItem(DARK, value ? '1' : '0');
		document.documentElement.classList.toggle('dark', value);
		document
			.querySelector('meta[name="theme-color"]')
			?.setAttribute('content', value ? '#121717' : '#f6f9f9');
	}
};
