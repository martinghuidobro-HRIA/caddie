// Hoyos que alternan dos greens: cada uno trae su línea, sus distancias y sus obstáculos.
export const nombresGreen = ({ nombreGreen, alterno }) => (alterno ? [nombreGreen, alterno.nombreGreen] : []);

// El hoyo con el green elegido. Sin elección válida, el primero.
export const conGreen = (hoyo, elegido) => (hoyo.alterno && hoyo.alterno.nombreGreen === elegido ? { ...hoyo, ...hoyo.alterno } : hoyo);
