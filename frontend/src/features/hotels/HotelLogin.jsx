import { Form, redirect, useActionData, useNavigation } from 'react-router-dom';
import { loginHotel } from '../../services/apiHotelAuth';
export async function action({ request }) {
  const data = Object.fromEntries(await request.formData());
  try {
    await loginHotel(data);
    return redirect('/hoteles/panel');
  } catch (err) {
    return { error: err.message };
  }
}
export default function HotelLogin() {
  const result = useActionData();
  const navigation = useNavigation();
  return (
    <div className="cn-paper grid min-h-screen place-items-center p-5">
      <Form
        method="post"
        className="w-full max-w-md border-[4px] border-stone-950 bg-[#fff8e8] p-7 shadow-[8px_8px_0_#f9bd16]"
      >
        <img src="/Logotipo-oficial.png" alt="Cosa Nostra" className="h-9" />
        <p className="mt-7 text-xs font-black uppercase tracking-[.2em] text-[#d7261e]">
          Aliados Cosa Nostra · Programa para hoteles
        </p>
        <h1 className="cn-display mt-1 text-4xl uppercase">Acceso al panel</h1>
        <label className="mt-6 grid gap-1 text-sm font-bold">
          Correo
          <input
            type="email"
            name="email"
            required
            className="input rounded-none border-2 border-stone-950"
          />
        </label>
        <label className="mt-4 grid gap-1 text-sm font-bold">
          Contraseña
          <input
            type="password"
            name="password"
            required
            className="input rounded-none border-2 border-stone-950"
          />
        </label>
        {result?.error && (
          <p className="mt-4 bg-red-100 p-3 text-sm font-bold text-red-800">
            {result.error}
          </p>
        )}
        <button
          disabled={navigation.state === 'submitting'}
          className="cn-shadow mt-6 w-full border-[3px] border-stone-950 bg-[#f9bd16] px-5 py-3 font-black uppercase"
        >
          Ingresar
        </button>
      </Form>
    </div>
  );
}
