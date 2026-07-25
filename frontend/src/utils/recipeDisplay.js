export function recipeSelectionLabel(category, portions) {
  const amount = Math.max(0, Number(portions) || 0);

  if (category === 'base') return 'Incluida';
  if (category === 'sauce' || category === 'cheese') {
    if (amount === 0) return 'Sin';
    if (amount <= 0.5) return 'Poca';
    if (amount <= 1) return 'Normal';
    return 'Extra';
  }

  return `×${amount}`;
}

export function recipeItemLabel(item) {
  return `${item.name} · ${recipeSelectionLabel(item.category, item.portions)}`;
}
