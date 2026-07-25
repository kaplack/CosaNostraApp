import { useState } from 'react';
import { FiHeart, FiMessageCircle, FiShare2, FiShoppingCart, FiUser } from 'react-icons/fi';
import { Link, useNavigate } from 'react-router-dom';
import { getStoredCustomer } from '../../services/apiCustomerAuth';
import { setPublicPizzaLike } from '../../services/apiCommunity';
import PizzaRecipePreview from './PizzaRecipePreview';
import CommunityCommentsModal from './CommunityCommentsModal';

function initials(name) {
  return String(name || '?').trim().slice(0, 2).toUpperCase();
}

function CommunityPost({ pizza, onOrder, onUpdate }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [liking, setLiking] = useState(false);
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();
  const ingredients = [...new Set(pizza.recipe.items
    .filter((item) => item.category !== 'base')
    .map((item) => item.name))];

  async function toggleLike() {
    if (!getStoredCustomer()) return navigate('/login');
    try {
      setLiking(true);
      const social = await setPublicPizzaLike(pizza.slug, !pizza.likedByCurrentUser);
      onUpdate({ ...pizza, ...social });
    } finally {
      setLiking(false);
    }
  }

  async function sharePizza() {
    const url = `${window.location.origin}/p/${pizza.slug}`;
    const text = `Mira ${pizza.name}, creada por ${pizza.creator.publicName} en Cosa Nostra.`;
    try {
      if (navigator.share) await navigator.share({ title: pizza.name, text, url });
      else {
        await navigator.clipboard.writeText(url);
        setNotice('Enlace copiado');
        window.setTimeout(() => setNotice(''), 1800);
      }
    } catch (error) {
      if (error.name !== 'AbortError') setNotice('No se pudo compartir');
    }
  }

  function orderPizza() {
    onOrder(pizza);
    setNotice('Pizza agregada al carrito');
    window.setTimeout(() => setNotice(''), 1800);
  }

  return (
    <article className="overflow-hidden border-[3px] border-stone-950 bg-[#fff8e8] shadow-[6px_6px_0_#111312]">
      <header className="flex items-center justify-between gap-3 border-b-[3px] border-stone-950 px-4 py-3">
        <Link to={`/creadores/${pizza.creator.slug}`} className="flex min-w-0 items-center gap-3">
          {pizza.creator.profilePhotoUrl ? <img src={pizza.creator.profilePhotoUrl} alt="" className="h-10 w-10 shrink-0 rounded-full border-2 border-stone-950 object-cover" /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-stone-950 bg-[#1779a8] text-xs font-black text-white">{initials(pizza.creator.publicName)}</span>}
          <span className="min-w-0"><span className="block truncate text-xs font-black uppercase">{pizza.creator.publicName}</span><span className="flex items-center gap-1 text-[10px] font-semibold text-stone-500"><FiUser /> Pizzaiolo creador</span></span>
        </Link>
        <span className="text-[10px] font-bold uppercase text-stone-500">{new Date(pizza.publishedAt).toLocaleDateString('es-PE')}</span>
      </header>

      <div className="border-b-[3px] border-stone-950 bg-[#f9bd16]">
        {pizza.realPhotoUrl ? (
          <img src={pizza.realPhotoUrl} alt={`Pizza ${pizza.name}`} className="aspect-square w-full object-cover" />
        ) : (
          <div className="p-5"><PizzaRecipePreview recipe={pizza.recipe} /></div>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-1">
            <button type="button" onClick={toggleLike} disabled={liking} className={`flex min-h-12 w-10 flex-col items-center justify-center text-2xl transition hover:-translate-y-0.5 ${pizza.likedByCurrentUser ? 'text-[#d7261e]' : 'text-stone-950'}`} aria-label={pizza.likedByCurrentUser ? 'Quitar like' : 'Dar like'}>
              <FiHeart className={pizza.likedByCurrentUser ? 'fill-current' : ''} />
              {pizza.likesCount > 0 && <span className="mt-1 text-[9px] font-black leading-none text-stone-950">{pizza.likesCount}</span>}
            </button>
            <button type="button" onClick={() => setCommentsOpen(true)} className="flex min-h-12 w-10 flex-col items-center justify-center text-2xl" aria-label="Ver comentarios">
              <FiMessageCircle />
              {pizza.commentsCount > 0 && <span className="mt-1 text-[9px] font-black leading-none">{pizza.commentsCount}</span>}
            </button>
            <button type="button" onClick={sharePizza} className="grid h-10 w-10 place-items-center text-2xl" aria-label="Compartir pizza"><FiShare2 /></button>
          </div>
          <button type="button" onClick={orderPizza} className="grid h-11 w-11 place-items-center border-2 border-stone-950 bg-[#f9bd16] text-xl shadow-[2px_2px_0_#111312]" aria-label="Comprar esta pizza"><FiShoppingCart /></button>
        </div>

        <div className="mt-3">
          <h2 className="cn-display text-3xl uppercase italic leading-none">{pizza.name}</h2>
          {pizza.publicDescription && <p className="mt-2 text-sm leading-5">{pizza.publicDescription}</p>}
        </div>
        <p className="mt-3 text-xs font-semibold text-stone-600"><span className="font-black text-stone-950">Ingredientes:</span> {ingredients.join(' · ')}</p>
        {notice && <p className="mt-3 border-2 border-stone-950 bg-[#f9bd16] px-3 py-2 text-center text-[10px] font-black uppercase" role="status">{notice}</p>}
      </div>

      {commentsOpen && <CommunityCommentsModal pizza={pizza} onClose={() => setCommentsOpen(false)} onCountChange={(commentsCount) => onUpdate({ ...pizza, commentsCount })} />}
    </article>
  );
}

export default CommunityPost;
