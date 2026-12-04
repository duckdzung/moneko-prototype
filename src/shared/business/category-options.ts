import type { CategoryNode } from './Selectors';

export const flattenCategories = (groups: CategoryNode[]) => groups.filter(g => !g.archived).flatMap(g => [{
  ...g,
  path: g.value,
  parentId: g.id
}, ...(g.children ?? []).filter(c => !c.archived).map(c => ({
  ...c,
  path: g.value + ' / ' + c.value,
  parentId: g.id
}))]);
