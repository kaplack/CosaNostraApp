import { Link } from 'react-router-dom';
export default function HotelTerms({ privacy = false }) {
  return (
    <article className="cn-paper mx-auto max-w-4xl border-x-[3px] border-stone-950 px-5 py-10 sm:px-10">
      <p className="text-xs font-black uppercase tracking-[.2em] text-[#d7261e]">
        Aliados Cosa Nostra · Programa para hoteles
      </p>
      <h1 className="cn-display mt-2 text-5xl uppercase">
        {privacy ? 'Privacidad' : 'Términos y condiciones'}
      </h1>
      <p className="mt-2 text-sm font-bold">Versión 19 de agosto de 2026</p>
      {privacy ? (
        <div className="mt-8 space-y-5 leading-7">
          <p>
            Cosa Nostra utilizará los datos del establecimiento y su
            representante para evaluar la solicitud, contactarlo y administrar
            la relación comercial.
          </p>
          <p>
            La ubicación se solicita para verificar cobertura. Los datos no se
            venderán ni se usarán para fines ajenos al programa. El hotel podrá
            solicitar la corrección o eliminación de sus datos, salvo aquellos
            que debamos conservar por obligaciones comerciales o legales.
          </p>
          <p>
            Los datos de pedidos visibles para el hotel se limitan a habitación,
            fecha, hora y valores necesarios para verificar sus comisiones.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-5 leading-7">
          <p>
            El hotel participa como canal comercial mediante un QR propio. Cosa
            Nostra conserva la responsabilidad por la carta, precios,
            promociones, cobro, preparación, entrega y reclamos.
          </p>
          <p>
            Los pedidos se entregan únicamente en recepción. El hotel no cobra
            en nombre de Cosa Nostra. Las comisiones se generan en pedidos
            entregados y cobrados sobre pizzas, combos y productos marcados como
            comisionables; no incluyen bebidas, delivery ni recargos.
          </p>
          <p>
            El porcentaje se acuerda individualmente. Las liquidaciones se
            realizan los lunes y pueden incluir ajustes identificables por
            cancelaciones o devoluciones. Cosa Nostra podrá suspender un QR por
            uso indebido y comunicará previamente los cambios materiales de
            estas condiciones.
          </p>
        </div>
      )}
      <Link
        to="/servicios/hoteles"
        className="mt-10 inline-block font-black underline"
      >
        Volver al servicio
      </Link>
    </article>
  );
}
