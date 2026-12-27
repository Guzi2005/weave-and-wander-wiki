import {nationalCatalogs} from './national.js';
let pending;
export function loadHeritageCatalog(){
  if (!pending) {
    pending = fetch('/library/ich/catalog.json').then(response => {
      if (!response.ok) throw new Error('非遗目录未能加载');
      return response.json();
    }).catch(error => {
      pending = undefined;
      throw error;
    });
  }
  return pending;
}

export async function loadGraphHeritage(){
  const [world,national]=await Promise.all([loadHeritageCatalog(),nationalCatalogs()]);
  return {...world,national};
}
