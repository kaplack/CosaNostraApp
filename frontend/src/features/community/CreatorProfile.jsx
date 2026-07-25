import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useLoaderData } from 'react-router-dom';
import { FiArrowRight } from 'react-icons/fi';
import { getPublicCreator } from '../../services/apiCommunity';
import { addItem } from '../cart/cartSlice';
import CommunityPost from './CommunityPost';
import { createSharedPizzaCartItem } from './sharedPizza';

function CreatorProfile() {
  const loaded = useLoaderData();
  const { creator } = loaded;
  const [pizzas, setPizzas] = useState(() => loaded.pizzas.map((pizza) => ({ ...pizza, creator })));
  const dispatch = useDispatch();

  function orderPizza(pizza) {
    dispatch(addItem(createSharedPizzaCartItem(pizza, creator)));
  }

  function updatePizza(updatedPizza) {
    setPizzas((current) => current.map((pizza) => pizza.id === updatedPizza.id ? updatedPizza : pizza));
  }

  return (
    <div className="cn-paper min-h-full border-x-[3px] border-stone-950">
      <section className="relative overflow-hidden border-b-[5px] border-stone-950 bg-[#f9bd16] px-5 py-10 sm:px-10 lg:px-16">
        <div className="absolute -right-12 -top-16 h-48 w-48 rotate-12 bg-[#d7261e]" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl">
          <div className="flex items-center gap-4">
            {creator.profilePhotoUrl ? <img src={creator.profilePhotoUrl} alt={creator.publicName} className="h-20 w-20 rounded-full border-[3px] border-stone-950 object-cover shadow-[4px_4px_0_#111312] sm:h-28 sm:w-28" /> : <span className="grid h-20 w-20 place-items-center rounded-full border-[3px] border-stone-950 bg-[#1779a8] text-2xl font-black text-white shadow-[4px_4px_0_#111312] sm:h-28 sm:w-28 sm:text-4xl">{creator.publicName.slice(0, 2).toUpperCase()}</span>}
            <div>
            <h1 className="cn-display text-5xl uppercase italic leading-none sm:text-7xl">{creator.publicName}</h1>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-10 lg:px-12">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[#d7261e]">Recetas originales</p>
            <h2 className="cn-display mt-1 text-4xl uppercase italic sm:text-5xl">Sus creaciones</h2>
          </div>
          <Link to="/builder" className="inline-flex items-center gap-2 border-2 border-stone-950 bg-[#f9bd16] px-4 py-2 text-xs font-black uppercase shadow-[3px_3px_0_#111312]">
            Crea la tuya <FiArrowRight />
          </Link>
        </div>

        {pizzas.length === 0 ? (
          <div className="border-[3px] border-stone-950 bg-white p-6 text-sm font-semibold shadow-[5px_5px_0_#111312]">
            Este creador no tiene pizzas públicas por ahora.
          </div>
        ) : (
          <div className="mx-auto grid max-w-[680px] gap-8">
            {pizzas.map((pizza) => <CommunityPost key={pizza.id} pizza={pizza} onOrder={orderPizza} onUpdate={updatePizza} />)}
          </div>
        )}
      </section>
    </div>
  );
}

export async function loader({ params }) {
  return getPublicCreator(params.slug);
}

export default CreatorProfile;
