import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPublicHotel, storeHotelAttribution } from '../../services/apiHotels';
import Loader from '../../ui/Loader';

export default function HotelLanding() {
  const { code } = useParams(); const [hotel, setHotel] = useState(null); const [error, setError] = useState('');
  useEffect(() => { getPublicHotel(code).then((data) => { storeHotelAttribution(data); setHotel(data); }).catch((err) => setError(err.message)); }, [code]);
  if (error) return <div className="cn-paper mx-auto max-w-2xl border-x-[3px] border-stone-950 p-10 text-center"><h1 className="cn-display text-5xl uppercase">Enlace no disponible</h1><p className="mt-4">{error}</p><Link to="/carta" className="mt-6 inline-block border-[3px] border-stone-950 bg-[#f9bd16] px-5 py-3 font-black uppercase">Ver carta regular</Link></div>;
  if (!hotel) return <div className="grid min-h-[50vh] place-items-center"><Loader /></div>;
  return <section className="cn-paper mx-auto max-w-4xl border-x-[3px] border-stone-950 px-5 py-14 text-center sm:px-10">
    <p className="text-xs font-black uppercase tracking-[0.2em] text-[#d7261e]">Cosa Nostra para hoteles</p>
    <h1 className="cn-display mt-3 text-5xl uppercase italic sm:text-7xl">Bienvenido, huésped de {hotel.name}</h1>
    <p className="mx-auto mt-5 max-w-2xl text-lg font-semibold">Pide desde nuestra carta regular. Prepararemos tu pedido y lo entregaremos en la recepción del hotel.</p>
    <div className="mx-auto mt-8 max-w-xl border-[3px] border-stone-950 bg-[#fff8e8] p-5 text-left shadow-[5px_5px_0_#111312]"><p className="font-black uppercase">Importante</p><p className="mt-2 text-sm">Al finalizar te pediremos tu número de habitación. Si pagas en efectivo, te esperaremos en recepción.</p></div>
    <Link to="/carta" className="cn-shadow mt-9 inline-block border-[3px] border-stone-950 bg-[#f9bd16] px-7 py-4 text-sm font-black uppercase transition hover:-translate-y-1">Ver la carta</Link>
  </section>;
}
