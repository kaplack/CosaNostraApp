import { useEffect, useState } from 'react';
import { FiSend, FiTrash2, FiX } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { getStoredCustomer } from '../../services/apiCustomerAuth';
import {
  createPublicPizzaComment,
  deletePublicPizzaComment,
  getPublicPizzaComments,
} from '../../services/apiCommunity';

function initials(name) {
  return String(name || '?').trim().slice(0, 2).toUpperCase();
}

function CommunityCommentsModal({ pizza, onClose, onCountChange }) {
  const [comments, setComments] = useState([]);
  const [body, setBody] = useState('');
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const customer = getStoredCustomer();

  useEffect(() => {
    getPublicPizzaComments(pizza.slug)
      .then((data) => { setComments(data); setStatus('idle'); })
      .catch((err) => { setError(err.message); setStatus('error'); });
  }, [pizza.slug]);

  async function submitComment(event) {
    event.preventDefault();
    if (!customer) return navigate('/login');
    const text = body.trim();
    if (!text) return;
    try {
      setStatus('saving');
      const comment = await createPublicPizzaComment(pizza.slug, text);
      setComments((current) => [...current, comment]);
      onCountChange(comments.length + 1);
      setBody('');
      setStatus('idle');
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }

  async function removeComment(commentId) {
    try {
      await deletePublicPizzaComment(commentId);
      const next = comments.filter((comment) => comment.id !== commentId);
      setComments(next);
      onCountChange(next.length);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-stone-950/75 sm:items-center sm:justify-center sm:p-6" role="dialog" aria-modal="true" aria-label={`Comentarios de ${pizza.name}`}>
      <div className="flex max-h-[88vh] w-full flex-col border-[3px] border-stone-950 bg-[#fff8e8] shadow-[8px_8px_0_#d7261e] sm:max-w-xl">
        <header className="flex items-center justify-between border-b-[3px] border-stone-950 bg-[#f9bd16] px-4 py-3">
          <div><p className="text-[10px] font-black uppercase tracking-widest">Comentarios</p><h2 className="cn-display text-2xl uppercase italic">{pizza.name}</h2></div>
          <button type="button" onClick={onClose} className="border-2 border-stone-950 bg-white p-2" aria-label="Cerrar comentarios"><FiX /></button>
        </header>
        <div className="min-h-44 flex-1 overflow-y-auto p-4">
          {status === 'loading' && <p className="text-sm font-semibold text-stone-500">Cargando comentarios...</p>}
          {status !== 'loading' && comments.length === 0 && <p className="text-sm font-semibold text-stone-500">Sé el primero en comentar esta creación.</p>}
          <div className="grid gap-4">
            {comments.map((comment) => (
              <div key={comment.id} className="flex gap-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-stone-950 bg-[#1779a8] text-xs font-black text-white">{initials(comment.author.publicName)}</div>
                <div className="min-w-0 flex-1"><p className="text-xs font-black">{comment.author.publicName}</p><p className="mt-1 whitespace-pre-wrap text-sm">{comment.body}</p></div>
                {comment.canDelete && <button type="button" onClick={() => removeComment(comment.id)} className="self-start p-2 text-[#d7261e]" aria-label="Eliminar comentario"><FiTrash2 /></button>}
              </div>
            ))}
          </div>
          {error && <p className="mt-4 text-xs font-bold text-[#d7261e]">{error}</p>}
        </div>
        <form onSubmit={submitComment} className="flex gap-2 border-t-[3px] border-stone-950 p-3">
          <input value={body} onChange={(event) => setBody(event.target.value)} maxLength="500" placeholder={customer ? 'Escribe un comentario...' : 'Inicia sesión para comentar'} className="min-w-0 flex-1 border-2 border-stone-950 bg-white px-3 py-2 text-sm" />
          <button type="submit" disabled={status === 'saving'} className="grid w-11 place-items-center border-2 border-stone-950 bg-[#f9bd16] text-lg disabled:opacity-60" aria-label="Publicar comentario"><FiSend /></button>
        </form>
      </div>
    </div>
  );
}

export default CommunityCommentsModal;
