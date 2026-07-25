import { forwardRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import PizzaRecipePreview from './PizzaRecipePreview';

const SharePizzaPoster = forwardRef(function SharePizzaPoster(
  { pizza, shareUrl },
  ref,
) {
  const longName = pizza.name.length > 10;

  return (
    <div
      ref={ref}
      className="relative aspect-[9/16] w-full max-w-[360px] overflow-hidden border-[4px] border-stone-950 bg-[#f9bd16] text-stone-950"
      style={{
        backgroundImage:
          'radial-gradient(circle, rgba(17,19,18,.18) 0 1px, transparent 1.5px)',
        backgroundSize: '10px 10px',
      }}
    >
      <div className="absolute inset-x-0 top-0 h-[54px] bg-[#d7261e]" />
      <div className="absolute -left-8 top-[60px] h-[150px] w-[120%] -rotate-3 border-y-[4px] border-stone-950 bg-[#f9bd16]" />
      <div className="absolute -left-12 bottom-[72px] h-[104px] w-[130%] rotate-3 border-y-[4px] border-stone-950 bg-[#d7261e]" />
      <div className="absolute -left-12 bottom-0 h-[86px] w-48 rotate-[18deg] bg-[#1779a8]" />
      <div className="absolute -right-10 top-[210px] h-32 w-36 -rotate-[16deg] bg-[#1779a8]" />
      <div className="absolute left-2 top-[86px] text-[28px] text-[#1779a8] [text-shadow:2px_2px_0_#111312]">★</div>
      <div className="absolute right-4 top-[105px] text-[20px] text-[#1779a8] [text-shadow:2px_2px_0_#111312]">★</div>

      <div className="relative z-10 flex h-full flex-col px-3 py-3">
        <div className="mx-auto -rotate-2 border-[3px] border-stone-950 bg-[#fff8e8] px-7 py-2 shadow-[5px_5px_0_#111312]">
          <p className="cn-display text-center text-[27px] uppercase leading-none tracking-wide">Cosa Nostra</p>
        </div>

        <div className="relative z-20 mt-3 flex h-[120px] items-center justify-center text-center">
          <h2
            className={`cn-display max-w-full uppercase italic leading-[0.78] text-[#d7261e] [text-shadow:4px_4px_0_#111312] ${longName ? 'text-[53px]' : 'text-[67px]'}`}
          >
            {pizza.name}
          </h2>
        </div>

        <div className="relative z-10 mx-auto -mt-5 aspect-square w-[103%] shrink-0 rotate-1 overflow-hidden rounded-full border-[5px] border-stone-950 bg-[#fff8e8] shadow-[7px_7px_0_#111312]">
          {pizza.realPhotoUrl ? (
            <img src={pizza.realPhotoUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <PizzaRecipePreview recipe={pizza.recipe} className="h-full" />
          )}
        </div>

        <div className="relative z-20 mx-auto -mt-7 w-[84%] border-[3px] border-[#f9bd16] bg-stone-950 px-4 pb-3 pt-5 text-center text-[#fff8e8] shadow-[0_0_0_3px_#111312]">
          <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-[55%] text-[25px] leading-none text-[#f9bd16]">♛</div>
          <div className="absolute -left-5 top-1/2 h-5 w-5 -translate-y-1/2 rotate-45 border-b-[3px] border-l-[3px] border-[#f9bd16]" />
          <div className="absolute -right-5 top-1/2 h-5 w-5 -translate-y-1/2 rotate-45 border-r-[3px] border-t-[3px] border-[#f9bd16]" />
          <p className="text-[7px] font-black uppercase tracking-[0.2em]">Creada por</p>
          <p className="cn-display truncate text-[31px] uppercase leading-none">{pizza.creator.publicName}</p>
        </div>

        <div className="relative z-20 mt-auto grid grid-cols-[1fr_92px] items-end gap-2">
          <div className="-rotate-1 border-[3px] border-stone-950 bg-[#d7261e] px-3 py-4 text-[#fff8e8] shadow-[4px_4px_0_#111312]">
            <p className="cn-display text-[29px] uppercase italic leading-[0.82]">¿Te atreves</p>
            <p className="cn-display text-[34px] uppercase italic leading-[0.82] text-[#f9bd16]">a probarla?</p>
          </div>
          <div className="border-[3px] border-stone-950 bg-[#fff8e8] p-2 text-center shadow-[4px_4px_0_#111312]">
            <QRCodeSVG value={shareUrl} size={72} level="M" bgColor="#fff8e8" fgColor="#111312" />
            <p className="mt-1 text-[6px] font-black uppercase tracking-wide">Escanea y pídela</p>
          </div>
        </div>
      </div>
    </div>
  );
});

export default SharePizzaPoster;
