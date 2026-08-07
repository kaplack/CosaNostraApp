import { useEffect, useMemo, useRef, useState } from 'react';
import { FiArrowLeft, FiArrowRight, FiShare2, FiTag } from 'react-icons/fi';
import { Link, useLoaderData } from 'react-router-dom';
import { getBuilderPizzaSizes, getMenu, getMenuCategories } from '../../services/apiRestaurant';
import MenuItem from './MenuItem';
import ShareMenuModal from './ShareMenuModal';

function categoryItemCountLabel(category, count) {
  if (category.productType === 'beverage') return `${count} ${count === 1 ? 'bebida' : 'bebidas'}`;
  if (category.productType === 'pizza') return `${count} ${count === 1 ? 'pizza' : 'pizzas'}`;
  return `${count} ${count === 1 ? 'producto' : 'productos'}`;
}

function CategorySheetPreview({ category, pizzas, selectedSize }) {
  return (
    <>
      <header className="flex items-center justify-between gap-3 border-b-[4px] border-stone-950 bg-[#f9bd16] px-3 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="cn-display pr-2 text-3xl uppercase italic leading-none text-stone-800 sm:text-4xl">{category.name}</p>
          <p className="text-[9px] font-black uppercase text-stone-600">{categoryItemCountLabel(category, pizzas.length)}</p>
        </div>
      </header>
      <div className="h-[38px] border-b-2 border-stone-950 bg-[#fff8e8]/80" />
      <ul className="cn-newsprint-panel grid gap-7 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
        {pizzas.map((pizza, index) => (
          <MenuItem pizza={pizza} selectedSize={selectedSize} index={index} key={pizza.id} />
        ))}
      </ul>
    </>
  );
}

function Menu() {
  const { menu, categories } = useLoaderData();
  const [sizes, setSizes] = useState([]);
  const [selectedSizeId, setSelectedSizeId] = useState('');
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [openCategory, setOpenCategory] = useState('clasicas');
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnimatingSheet, setIsAnimatingSheet] = useState(false);
  const sheetRef = useRef(null);
  const dragStart = useRef(null);

  useEffect(function () {
    async function loadSizes() {
      const nextSizes = await getBuilderPizzaSizes();
      setSizes(nextSizes);
      const defaultSize = nextSizes.find((size) =>
        size.name.toLocaleLowerCase().includes('familiar'),
      ) || nextSizes.reduce(
        (largest, size) => (!largest || size.diameterCm > largest.diameterCm ? size : largest),
        null,
      );
      setSelectedSizeId(String(defaultSize?.id || ''));
    }
    loadSizes();
  }, []);

  const selectedSize = useMemo(
    () => sizes.find((size) => String(size.id) === selectedSizeId),
    [selectedSizeId, sizes],
  );

  const availableCategories = useMemo(
    () => categories.filter((category) => menu.some((pizza) => pizza.category?.slug === category.slug)),
    [categories, menu],
  );

  useEffect(() => {
    if (availableCategories.length > 0 && !availableCategories.some((category) => category.slug === openCategory)) {
      setOpenCategory(availableCategories[0].slug);
    }
  }, [availableCategories, openCategory]);

  const currentCategoryIndex = Math.max(0, availableCategories.findIndex((category) => category.slug === openCategory));
  const currentCategory = availableCategories[currentCategoryIndex];
  const currentCategoryPizzas = currentCategory
    ? menu.filter((pizza) => pizza.category?.slug === currentCategory.slug)
    : [];

  function moveCategory(direction) {
    if (availableCategories.length < 2) return;
    const nextIndex = (currentCategoryIndex + direction + availableCategories.length) % availableCategories.length;
    setOpenCategory(availableCategories[nextIndex].slug);
  }

  function finishSheetChange(direction) {
    if (isAnimatingSheet || availableCategories.length < 2) return;
    const width = sheetRef.current?.offsetWidth || window.innerWidth;
    setIsAnimatingSheet(true);
    setDragX(direction > 0 ? -(width + 80) : width + 80);
    window.setTimeout(() => {
      moveCategory(direction);
      setIsAnimatingSheet(false);
      setIsDragging(false);
      setDragX(0);
    }, 280);
  }

  function handlePointerDown(event) {
    if (availableCategories.length < 2 || isAnimatingSheet) return;
    if (event.target.closest('button, a, input, select, textarea')) return;
    dragStart.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      axis: null,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event) {
    const start = dragStart.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;

    if (!start.axis && (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8)) {
      start.axis = Math.abs(deltaX) > Math.abs(deltaY) ? 'x' : 'y';
      if (start.axis === 'x') setIsDragging(true);
    }
    if (start.axis !== 'x') return;

    setDragX(deltaX * 0.92);
  }

  function handlePointerEnd(event) {
    const start = dragStart.current;
    if (!start || start.pointerId !== event.pointerId) return;
    dragStart.current = null;
    const width = sheetRef.current?.offsetWidth || window.innerWidth;
    const shouldChange = start.axis === 'x' && Math.abs(dragX) > Math.min(120, width * 0.24);

    if (shouldChange) {
      finishSheetChange(dragX < 0 ? 1 : -1);
      return;
    }

    setIsAnimatingSheet(true);
    setDragX(0);
    window.setTimeout(() => {
      setIsAnimatingSheet(false);
      setIsDragging(false);
    }, 240);
  }

  const dragDirection = dragX > 0 ? -1 : 1;
  const sheetWidth = sheetRef.current?.offsetWidth || 360;
  const dragProgress = Math.min(1, Math.abs(dragX) / Math.max(1, sheetWidth));
  const stackedCategories = [1, 2]
    .map((depth) => availableCategories[(currentCategoryIndex + dragDirection * depth + availableCategories.length * 2) % availableCategories.length])
    .filter((category, index, items) => category && items.findIndex((item) => item.id === category.id) === index && category.id !== currentCategory?.id);

  return (
    <div className="overflow-hidden bg-[#d7261e]">
      <section className="cn-paper relative overflow-hidden border-b-[5px] border-stone-950 px-5 py-12 md:px-10 lg:px-16">
        <div className="absolute -left-12 -top-20 h-56 w-56 rotate-12 bg-stone-950 [clip-path:polygon(0_0,100%_20%,58%_100%,0_70%)]" />
        <div className="cn-halftone-blue absolute -right-6 -top-6 h-52 w-52 rotate-12 opacity-70" />
        <div className="relative mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <div className="relative z-10">
            <p className="mb-2 inline-block rotate-[-1deg] bg-[#f9bd16] px-3 py-1 text-xs font-black uppercase tracking-[0.2em]">Directo del horno</p>
            <h1 className="cn-display text-6xl uppercase italic leading-none text-stone-950 drop-shadow-[4px_4px_0_#d7261e] sm:text-8xl">Nuestra carta</h1>
            <p className="mt-4 max-w-xl text-sm font-semibold leading-6 text-stone-700 sm:text-base">Elige una pizza de la casa, selecciona el tamaño y nosotros nos encargamos del resto.</p>
          </div>
          <div className="relative z-10 flex flex-wrap gap-3">
            <Link to="/promociones" className="inline-flex items-center gap-2 border-[3px] border-stone-950 bg-[#d7261e] px-5 py-3 text-sm font-black uppercase text-white shadow-[4px_4px_0_#111312] transition hover:-translate-y-1">
              <FiTag className="text-lg" /> Ver promociones
            </Link>
            <button type="button" onClick={() => setIsShareOpen(true)} className="inline-flex items-center gap-2 border-[3px] border-stone-950 bg-[#fff8e8] px-5 py-3 text-sm font-black uppercase shadow-[4px_4px_0_#111312] transition hover:-translate-y-1">
              <FiShare2 className="text-lg" /> Compartir carta
            </button>
            <Link to="/builder" className="cn-shadow inline-flex items-center gap-3 border-[3px] border-stone-950 bg-[#f9bd16] px-6 py-3 text-sm font-black uppercase transition hover:-translate-y-1">
              Crear mi pizza <FiArrowRight className="text-xl" />
            </Link>
          </div>
        </div>
      </section>

      {sizes.length > 0 && currentCategory?.productType === 'pizza' && (
        <section className="border-b-[5px] border-stone-950 bg-[#f9bd16] px-5 py-3 md:px-10 lg:px-16">
          <div className="mx-auto max-w-[1320px]">
            <div className="flex items-center justify-between gap-3">
              <span className="shrink-0 text-[10px] font-black uppercase tracking-wide sm:text-xs">Tamaño</span>
              <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:max-w-md">
                {sizes.map((size) => (
                  <button
                    type="button"
                    key={size.id}
                    onClick={() => setSelectedSizeId(String(size.id))}
                    className={`whitespace-nowrap border-2 border-stone-950 px-2 py-2 text-[9px] font-black uppercase transition sm:px-4 sm:text-xs ${
                      selectedSizeId === String(size.id)
                        ? 'bg-stone-950 text-yellow-300 shadow-[2px_2px_0_#d7261e]'
                        : 'bg-[#fff8e8] text-stone-950'
                    }`}
                  >
                    {size.name} · {size.diameterCm} cm
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="relative px-5 py-14 md:px-10 lg:px-16">
        <div className="absolute left-0 top-0 h-16 w-full bg-stone-950 [clip-path:polygon(0_0,8%_42%,17%_5%,28%_45%,39%_8%,50%_48%,62%_6%,74%_43%,87%_4%,100%_40%,100%_0)]" />
        {currentCategory && (
          <div className="relative mx-auto max-w-[1320px] pb-4 pr-3">
            {stackedCategories.map((category, index) => {
              const depth = index + 1;
              const offset = depth * 9 * (1 - dragProgress * 0.65);
              const categoryPizzas = menu.filter((pizza) => pizza.category?.slug === category.slug);
              const revealProgress = depth === 1 ? dragProgress : 0;
              return (
                <div
                  key={category.id}
                  className="pointer-events-none absolute inset-0 overflow-hidden border-[4px] border-stone-950 bg-[#fff8e8]"
                  style={{
                    zIndex: 3 - depth,
                    boxShadow: '5px 5px 0 rgb(17 19 18 / 35%)',
                    transform: `translate3d(${offset}px, ${offset + 3}px, 0) rotate(${(depth % 2 ? 0.8 : -0.55) * (1 - revealProgress)}deg)`,
                    transition: isDragging ? 'none' : 'transform 280ms cubic-bezier(.2,.75,.25,1)',
                  }}
                  aria-hidden="true"
                >
                  <CategorySheetPreview category={category} pizzas={categoryPizzas} selectedSize={selectedSize} />
                </div>
              );
            })}

            <section
              ref={sheetRef}
              className={`cn-menu-sheet relative z-10 border-[4px] border-stone-950 bg-[#fff8e8] [touch-action:pan-y] ${isAnimatingSheet ? 'is-animating' : ''} ${isDragging ? 'cursor-grabbing select-none' : availableCategories.length > 1 ? 'cursor-grab' : ''}`}
              style={{
                boxShadow: '7px 7px 0 rgb(17 19 18 / 45%)',
                transform: `translate3d(${dragX}px, 0, 0) rotate(${Math.max(-2.5, Math.min(2.5, dragX / 90))}deg)`,
              }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
            >
            <header className="border-b-[4px] border-stone-950 bg-[#f9bd16] px-3 py-3 sm:px-6">
              <div className="min-w-0">
                <p className="cn-display pr-2 text-3xl uppercase italic leading-none sm:text-4xl">{currentCategory.name}</p>
                <p className="text-[9px] font-black uppercase text-stone-600">{categoryItemCountLabel(currentCategory, currentCategoryPizzas.length)}</p>
              </div>
            </header>

            {availableCategories.length > 1 && (
              <div className="flex items-center justify-between gap-3 border-b-2 border-stone-950 bg-[#fff8e8] px-3 py-2 sm:px-6">
                <p className="inline-flex items-center gap-2 text-[9px] font-black uppercase text-stone-500 sm:hidden"><FiArrowLeft /> Desliza para cambiar <FiArrowRight /></p>
                <div className="ml-auto flex gap-1.5" aria-label="Categorías disponibles">
                  {availableCategories.map((category, index) => (
                    <button key={category.id} type="button" onClick={() => setOpenCategory(category.slug)} className={`h-2.5 border border-stone-950 transition-all ${index === currentCategoryIndex ? 'w-7 bg-[#d7261e]' : 'w-2.5 bg-stone-300'}`} aria-label={`Ver ${category.name}`} aria-current={index === currentCategoryIndex ? 'true' : undefined} />
                  ))}
                </div>
              </div>
            )}

            <ul id={`menu-category-${currentCategory.slug}`} className="cn-newsprint-panel grid gap-7 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
              {currentCategoryPizzas.map((pizza, index) => (
                <MenuItem pizza={pizza} selectedSize={selectedSize} index={index} key={pizza.id} />
              ))}
            </ul>
            </section>
          </div>
        )}
      </section>
      {isShareOpen && <ShareMenuModal onClose={() => setIsShareOpen(false)} />}
    </div>
  );
}

export async function loader() {
  const [menu, categories] = await Promise.all([getMenu(), getMenuCategories()]);
  return { menu, categories };
}

export default Menu;
