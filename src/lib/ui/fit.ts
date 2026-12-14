// Fitting a chart to its container: the bars grow until the song fills the screen, and shrink
// before anything has to scroll.

const SMALLEST = 0.55;
const LARGEST = 2.2;
/** How much of the room a growing chart takes. */
const EASE = 0.9;
/** When even the smallest size does not fit, the chart scrolls anyway, so it may as well be readable. */
const SCROLLING = 0.8;

/**
 * Sets `--scale` on the container to the largest value at which its content still fits its
 * height (or to a readable size if nothing fits), then narrows the chords of any bar that became too wide for it (`--squeeze`).
 */
export function fitChart(container: HTMLElement): void {
	const fits = (scale: number) => {
		container.style.setProperty('--scale', scale.toFixed(3));
		return container.scrollHeight <= container.clientHeight;
	};

	let scale = SCROLLING;
	if (fits(LARGEST)) {
		scale = LARGEST;
	} else if (fits(SMALLEST)) {
		scale = SMALLEST;
		let tooBig = LARGEST;
		while (tooBig - scale > 0.01) {
			const middle = (scale + tooBig) / 2;
			if (fits(middle)) scale = middle;
			else tooBig = middle;
		}
	}
	// A chart that has room to grow stops a little short of the edges: big, but not crammed.
	if (scale > 1) scale = Math.max(1, scale * EASE);
	fits(scale);

	// Measure every bar before changing any, so the browser lays the chart out only once.
	const chords = [...container.querySelectorAll<HTMLElement>('.chords')];
	for (const element of chords) element.style.removeProperty('--squeeze');
	const squeezes = chords.map((element) => element.clientWidth / element.scrollWidth);
	chords.forEach((element, i) => {
		if (squeezes[i] < 1) element.style.setProperty('--squeeze', squeezes[i].toFixed(3));
	});
}
