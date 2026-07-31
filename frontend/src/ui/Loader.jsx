function Loader() {
  const burstShape = {
    clipPath:
      'polygon(50% 0%, 59% 18%, 74% 6%, 77% 27%, 96% 21%, 84% 39%, 100% 50%, 82% 58%, 94% 77%, 74% 72%, 69% 96%, 55% 80%, 43% 100%, 37% 79%, 17% 91%, 22% 68%, 0% 63%, 18% 49%, 2% 34%, 25% 32%, 20% 10%, 41% 21%)',
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/45 backdrop-blur-sm"
      role="status"
      aria-live="polite"
      aria-label="Cargando página"
    >
      <div className="relative grid h-36 w-36 place-items-center drop-shadow-[7px_7px_0_#111312]" aria-hidden="true">
        <div className="absolute inset-0 bg-stone-950" style={burstShape} />
        <div className="absolute inset-[5px] bg-[#d7261e]" style={burstShape} />
        <div className="absolute inset-[11px] bg-[#f9bd16]" style={burstShape} />
        <div className="loader relative z-10" />
      </div>
    </div>
  );
}

export default Loader;
