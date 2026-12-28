// Which shop page a product belongs to. Printed goods are split into coloring
// books and "others" (stickers, badges, gifts); downloads have their own page.
export const isPhysicalProduct = (p: any) =>
  p?.type === 'physical' || p?.is_physical === true || (!p?.is_digital && p?.type !== 'digital' && p?.type !== 'both');

export const isOthers = (p: any) => p?.shop_section === 'others';
