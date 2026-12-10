import { timeCode, type SavedSegment } from './domain.ts';

export function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error('Elemento ausente: ' + id);
  return node as T;
}

export function renderSegments(rows: SavedSegment[], canUse: (segment: SavedSegment) => boolean, use: (segment: SavedSegment) => void, remove: (segment: SavedSegment) => void) {
  const list = element('segments');
  list.replaceChildren();
  for (const row of rows) {
    const item = document.createElement('li');
    const info = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = row.name;
    const detail = document.createElement('p');
    detail.textContent = [timeCode(row.a) + ' → ' + timeCode(row.b), row.note].filter(Boolean).join(' · ');
    info.append(name, detail);
    const buttons = document.createElement('aside');
    for (const [label, handler] of [['Carregar', use], ['Remover', remove]] as const) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.disabled = label === 'Carregar' && !canUse(row);
      button.setAttribute('aria-label', label + ' trecho ' + row.name);
      button.onclick = () => handler(row);
      buttons.append(button);
    }
    item.append(info, buttons);
    list.append(item);
  }
}
