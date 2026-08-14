import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiCheck, FiShoppingCart, FiX } from 'react-icons/fi';
import { getPromotions } from '../../services/apiPromotions';
import { getMenu } from '../../services/apiRestaurant';
import { formatCurrency } from '../../utils/helpers';
import { addItem } from '../cart/cartSlice';

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const FULL_DAYS = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function scheduleLabel(promotion) {
  return promotion.activeDays?.length
    ? promotion.activeDays.map((day) => DAYS[day]).join(' · ')
    : 'Todos los días';
}
function limaDay() {
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima',
    weekday: 'short',
  }).format(new Date());
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(weekday);
}
function availabilityLabel(promotion, today) {
  if (promotion.isAvailable) return 'Disponible ahora';
  if (!promotion.activeDays?.length || promotion.activeDays.includes(today)) {
    if (promotion.startTime)
      return `Hoy desde las ${promotion.startTime.slice(0, 5)}`;
    return 'No disponible en este momento';
  }
  const nextDay = WEEK_ORDER.concat(WEEK_ORDER).find(
    (day, index) =>
      index > WEEK_ORDER.indexOf(today) && promotion.activeDays?.includes(day),
  );
  return nextDay === undefined
    ? 'Disponible próximamente'
    : `Vuelve el ${FULL_DAYS[nextDay].toLowerCase()}`;
}

function PromotionPicker({ promotion, products, onClose }) {
  const dispatch = useDispatch();
  const groups =
    promotion.type === 'combo' ? promotion.content?.groups || [] : [];
  const [choices, setChoices] = useState(() =>
    Object.fromEntries(
      groups.flatMap((group, index) => {
        const validProductIds = group.productIds.filter((id) =>
          products.some((product) => product.id === Number(id)),
        );
        return validProductIds.length === 1
          ? [[index, Number(validProductIds[0])]]
          : [];
      }),
    ),
  );
  const complete =
    groups.length > 0 && groups.every((_, index) => choices[index]);
  function addCombo() {
    const selected = groups
      .map((group, index) =>
        products.find((product) => product.id === Number(choices[index])),
      )
      .filter(Boolean);
    dispatch(
      addItem({
        pizzaId: `promotion-${promotion.id}-${Date.now()}`,
        promotionId: promotion.id,
        name: promotion.name,
        promotionType: promotion.type,
        promotionSelections: selected.map((product) => ({
          id: product.id,
          name: product.name,
          presentation: product.presentation,
        })),
        quantity: 1,
        unitPrice: promotion.fixedPrice,
        totalPrice: promotion.fixedPrice,
      }),
    );
    onClose();
  }
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-3 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Elegir ${promotion.name}`}
      onClick={onClose}
    >
      <div
        className="cn-paper flex max-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col overflow-hidden border-[4px] border-stone-950 bg-[#fff8e8] shadow-[6px_6px_0_#d7261e] sm:max-h-[calc(100dvh-2rem)] sm:shadow-[8px_8px_0_#d7261e]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b-2 border-stone-950 p-4 sm:border-b-0 sm:p-5 sm:pb-0">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#d7261e]">
              Combo configurable
            </p>
            <h2 className="cn-display text-4xl uppercase italic">
              {promotion.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center border-2 border-stone-950 bg-white"
            aria-label="Cerrar"
          >
            <FiX />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
          <div className="space-y-4 sm:space-y-5">
            {groups.map((group, groupIndex) => {
              const groupProducts = group.productIds
                .map((id) => products.find((item) => item.id === Number(id)))
                .filter(Boolean);
              return (
                <fieldset key={`${group.name}-${groupIndex}`}>
                  <legend className="mb-2 text-xs font-black uppercase">
                    {group.name}
                  </legend>
                  {groupProducts.length === 1 ? (
                    <button
                      type="button"
                      className="flex w-full items-center justify-between border-2 border-stone-950 bg-[#f9bd16] px-3 py-3 text-left text-xs font-black uppercase sm:hidden"
                      aria-label={`${groupProducts[0].name}, incluido`}
                    >
                      <span>
                        {groupProducts[0].name}
                        {groupProducts[0].presentation
                          ? ` · ${groupProducts[0].presentation}`
                          : ''}
                      </span>
                      <FiCheck />
                    </button>
                  ) : (
                    <select
                      value={choices[groupIndex] || ''}
                      onChange={(event) =>
                        setChoices((current) => ({
                          ...current,
                          [groupIndex]: Number(event.target.value),
                        }))
                      }
                      className="w-full border-2 border-stone-950 bg-white px-3 py-3 text-xs font-black uppercase sm:hidden"
                      aria-label={group.name}
                    >
                      <option value="">Selecciona una opción</option>
                      {groupProducts.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                          {product.presentation ? ` · ${product.presentation}` : ''}
                        </option>
                      ))}
                    </select>
                  )}
                  <div className="hidden gap-2 sm:grid sm:grid-cols-2">
                    {groupProducts.map((product) => {
                      const selected = Number(choices[groupIndex]) === product.id;
                      return (
                        <button
                          type="button"
                          key={product.id}
                          onClick={() =>
                            setChoices((current) => ({
                              ...current,
                              [groupIndex]: product.id,
                            }))
                          }
                          className={`flex items-center justify-between border-2 border-stone-950 px-3 py-3 text-left text-xs font-black uppercase ${selected ? 'bg-[#f9bd16]' : 'bg-white'}`}
                        >
                          {product.name}
                          {selected && <FiCheck />}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>
        </div>
        <div className="shrink-0 border-t-2 border-stone-950 bg-[#fff8e8] p-4 sm:border-t-0 sm:p-5 sm:pt-0">
          <button
            type="button"
            disabled={!complete}
            onClick={addCombo}
            className="inline-flex w-full items-center justify-center gap-2 border-[3px] border-stone-950 bg-[#d7261e] px-5 py-3 text-xs font-black uppercase text-white shadow-[3px_3px_0_#111312] disabled:opacity-40"
          >
            <FiShoppingCart /> Agregar por {formatCurrency(promotion.fixedPrice)}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PromotionShowcase({
  limit,
  compact = false,
  weekly = false,
}) {
  const dispatch = useDispatch();
  const [promotions, setPromotions] = useState([]);
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState(null);
  const today = limaDay();
  const [selectedDay, setSelectedDay] = useState(today);
  useEffect(() => {
    Promise.all([getPromotions(), getMenu()])
      .then(([nextPromotions, nextProducts]) => {
        setPromotions(nextPromotions);
        setProducts(nextProducts);
      })
      .catch(() => {});
  }, []);
  const activePromotions = useMemo(
    () => promotions.filter((promotion) => promotion.isAvailable),
    [promotions],
  );
  const dayPromotions = useMemo(
    () =>
      promotions.filter(
        (promotion) =>
          !promotion.activeDays?.length ||
          promotion.activeDays.includes(selectedDay),
      ),
    [promotions, selectedDay],
  );
  const visible = useMemo(
    () =>
      (weekly ? dayPromotions : activePromotions).slice(
        0,
        limit || promotions.length,
      ),
    [activePromotions, dayPromotions, limit, promotions.length, weekly],
  );
  if (!weekly && !visible.length) return null;
  function addBattleEntry(promotion, entry) {
    const product = products.find(
      (item) => item.id === Number(entry.productId),
    );
    if (!product) return;
    const price = Number(entry.price);
    dispatch(
      addItem({
        pizzaId: `promotion-${promotion.id}-product-${product.id}-${Date.now()}`,
        promotionId: promotion.id,
        sourcePizzaId: product.id,
        name: `${product.name} · ${promotion.name}`,
        baseName: product.name,
        promotionType: 'battle',
        quantity: 1,
        unitPrice: price,
        totalPrice: price,
      }),
    );
  }
  function promotionCard(promotion) {
    const enabled = promotion.isAvailable;
    return (
      <article
        key={promotion.id}
        className={`cn-paper relative overflow-hidden border-[4px] border-stone-950 shadow-[6px_6px_0_#111312] ${enabled ? 'bg-[#fff8e8]' : 'bg-stone-100 text-stone-600'}`}
      >
        <span
          className={`absolute left-3 top-3 z-10 border-2 border-stone-950 px-3 py-1 text-[10px] font-black uppercase shadow-[2px_2px_0_#111312] ${enabled ? 'bg-[#f9bd16] text-stone-950' : 'bg-white text-stone-600'}`}
        >
          {availabilityLabel(promotion, today)}
        </span>
        {promotion.imageUrl && (
          <img
            src={promotion.imageUrl}
            alt=""
            className={`h-44 w-full border-b-[4px] border-stone-950 object-cover ${enabled ? '' : 'opacity-55 grayscale'}`}
          />
        )}
        <div className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p
                className={`text-[9px] font-black uppercase tracking-[0.15em] ${enabled ? 'text-[#1779a8]' : 'text-stone-500'}`}
              >
                {promotion.type === 'combo' ? 'Combo' : 'Batalla de pizzas'} ·{' '}
                {scheduleLabel(promotion)}
              </p>
              <h3 className="cn-display mt-1 text-4xl uppercase italic leading-none">
                {promotion.name}
              </h3>
            </div>
            {promotion.fixedPrice != null && (
              <span
                className={`shrink-0 px-3 py-2 font-black ${enabled ? 'bg-[#d7261e] text-white' : 'bg-stone-300 text-stone-600'}`}
              >
                {formatCurrency(promotion.fixedPrice)}
              </span>
            )}
          </div>
          <p className="mt-3 text-sm font-semibold">{promotion.description}</p>
          {enabled &&
            (promotion.type === 'combo' ? (
              <button
                type="button"
                onClick={() => setSelected(promotion)}
                className="mt-5 inline-flex items-center gap-2 border-[3px] border-stone-950 bg-[#f9bd16] px-5 py-3 text-xs font-black uppercase text-stone-950 shadow-[3px_3px_0_#111312]"
              >
                Elegir promo <FiArrowRight />
              </button>
            ) : (
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {(promotion.content?.entries || []).map((entry) => {
                  const product = products.find(
                    (item) => item.id === Number(entry.productId),
                  );
                  return product ? (
                    <button
                      type="button"
                      key={entry.productId}
                      onClick={() => addBattleEntry(promotion, entry)}
                      className="flex items-center justify-between border-[3px] border-stone-950 bg-white px-3 py-3 text-left text-xs font-black uppercase text-stone-950"
                    >
                      <span>{product.name}</span>
                      <span className="text-[#d7261e]">
                        {formatCurrency(entry.price)}
                      </span>
                    </button>
                  ) : null;
                })}
              </div>
            ))}
          {!enabled && (
            <p className="mt-5 border-t-2 border-stone-300 pt-3 text-xs font-black uppercase">
              {availabilityLabel(promotion, today)}
            </p>
          )}
        </div>
      </article>
    );
  }
  return (
    <section
      className={`${compact ? 'border-y-[5px]' : 'min-h-[60vh] border-b-[5px]'} border-stone-950 bg-[#f9bd16] px-5 py-10 md:px-10 lg:px-16`}
    >
      <div className="mx-auto max-w-[1320px]">
        {!weekly && (
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#d7261e]">
                Solo por tiempo limitado
              </p>
              <h2 className="cn-display text-5xl uppercase italic">
                Promociones
              </h2>
            </div>
            {compact && (
              <Link
                to="/promociones"
                className="inline-flex items-center gap-2 text-xs font-black uppercase underline"
              >
                Ver todas <FiArrowRight />
              </Link>
            )}
          </div>
        )}
        {weekly && (
            <section>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1779a8]">
                Cartelera semanal
              </p>
              <h2 className="cn-display text-5xl uppercase italic">
                Elige un día
              </h2>
              <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7">
                {WEEK_ORDER.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    aria-pressed={selectedDay === day}
                    className={`border-[2px] border-stone-950 px-2 py-2 text-[10px] font-black uppercase ${selectedDay === day ? 'bg-stone-950 text-[#f9bd16]' : 'bg-[#fff8e8] text-stone-950'}`}
                  >
                    {DAYS[day]}
                    {day === today ? ' · Hoy' : ''}
                  </button>
                ))}
              </div>
              <h3 className="mt-6 text-sm font-black uppercase">
                Promociones del {FULL_DAYS[selectedDay].toLowerCase()}
              </h3>
            </section>
        )}
        <div className={`${weekly ? 'mt-4' : ''} grid gap-6 lg:grid-cols-2`}>
          {visible.map(promotionCard)}
        </div>
        {weekly && !visible.length && (
          <p className="mt-4 border-2 border-dashed border-stone-950 bg-[#fff8e8] p-5 text-sm font-bold">
            No hay promociones programadas para este día.
          </p>
        )}
      </div>
      {selected && (
        <PromotionPicker
          promotion={selected}
          products={products}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}
