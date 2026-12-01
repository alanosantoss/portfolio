/** Ajustes da animação letra por letra da apresentação da seção Sobre. */
export const ABOUT_TEXT_MOTION = {
  /** Intervalo entre o início do fade de cada letra, em milissegundos. */
  staggerMs: 10,
  /** Duração do fade e do movimento de cada letra, em milissegundos. */
  durationMs: 3000,
  /** Deslocamento vertical inicial relativo ao tamanho da fonte. */
  offsetEm: 0.035,
  /** Opacidade inicial da letra antes de começar a animação (0 a 1). */
  fadeFrom: 0,
  /** Opacidade final da letra quando a animação termina (0 a 1). */
  fadeTo: 4,
  /** Curva de aceleração CSS usada no fade e no movimento. */
  easing: "cubic-bezier(0.22, 1, 0.36, 1)"
} as const;

/** Ajustes da entrada da foto na seção Sobre. */
export const ABOUT_IMAGE_MOTION = {
  /** Duração da entrada da foto, em milissegundos. */
  durationMs: 800,
  /** Atraso antes de começar a entrada, em milissegundos. */
  delayMs: 120,
  /** Deslocamento vertical inicial, em pixels. */
  offsetPx: 18,
  /** Opacidade inicial da imagem antes da entrada (0 a 1). */
  fadeFrom: 0,
  /** Opacidade final da imagem quando a entrada termina (0 a 1). */
  fadeTo: 1,
  /** Curva de aceleração CSS da entrada. */
  easing: "cubic-bezier(0.22, 1, 0.36, 1)"
} as const;
