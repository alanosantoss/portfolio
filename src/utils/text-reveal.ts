export function splitTextIntoRevealLetters(
  element: HTMLElement,
  staggerMs: number
): HTMLElement[] {
  if (element.querySelector(".about-letter")) {
    return Array.from(element.querySelectorAll<HTMLElement>(".about-letter"));
  }

  let characterIndex = 0;
  Array.from(element.childNodes).forEach((node) => {
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent) return;

    const fragment = document.createDocumentFragment();
    const segments = node.textContent.match(/\s+|\S+/g) ?? [];
    segments.forEach((segment) => {
      if (/^\s+$/.test(segment)) {
        fragment.appendChild(document.createTextNode(segment));
        return;
      }

      const word = document.createElement("span");
      word.className = "about-word";
      Array.from(segment).forEach((character) => {
        const letter = document.createElement("span");
        letter.className = "about-letter";
        letter.style.setProperty("--letter-delay", `${characterIndex * staggerMs}ms`);
        letter.textContent = character;
        word.appendChild(letter);
        characterIndex += 1;
      });
      fragment.appendChild(word);
    });
    node.replaceWith(fragment);
  });

  return Array.from(element.querySelectorAll<HTMLElement>(".about-letter"));
}
