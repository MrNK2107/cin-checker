/**
 * A tiny element builder. Text is always set with textContent, never as HTML, so anything a person
 * pastes is displayed literally and can never run as markup.
 */

/** Attributes accepted by {@link h}. `false`, null and undefined values are left off. */
export type Attrs = Readonly<Record<string, string | number | boolean | null | undefined>>;

/** A child: an element, or text to append as a text node. Null and false are skipped. */
export type Child = Node | string | number | null | false;

/** Creates an element with attributes and children. `class` and `data-*` go through as attributes. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  children: readonly Child[] = [],
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;
    element.setAttribute(name, value === true ? "" : String(value));
  }
  append(element, children);
  return element;
}

/** Appends children, turning strings and numbers into text nodes. */
export function append(parent: Node, children: readonly Child[]): void {
  for (const child of children) {
    if (child === null || child === false) continue;
    parent.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

/** Finds a required element by id, failing loudly at start-up if the page markup changed. */
export function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`Missing #${id} in index.html`);
  return element;
}
