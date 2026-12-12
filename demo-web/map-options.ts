export const mapAttributes = ["width", "height", "maxrooms"];

function integerAttribute(element: HTMLElement, name: string, minimum: number, fallback: number) {
	const value = Number(element.getAttribute(name));
	return Number.isSafeInteger(value) && value >= minimum ? value : fallback;
}

export function readMapOptions(element: HTMLElement) {
	return {
		mapWidth: integerAttribute(element, "width", 7, 40),
		mapHeight: integerAttribute(element, "height", 5, 25),
		maxRooms: integerAttribute(element, "maxrooms", 1, 8),
	};
}
