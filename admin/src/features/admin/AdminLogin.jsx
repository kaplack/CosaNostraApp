import { useState } from 'react';
import { Form, redirect, useActionData, useNavigation } from 'react-router-dom';
import Button from '../../ui/Button';
import { loginAdmin } from '../../services/apiAuth';
import InstallPwaButton from '../../ui/InstallPwaButton';

function AdminLogin() {
  const actionData = useActionData();
  const navigation = useNavigation();
  const [email, setEmail] = useState('admin@cosanostra.local');
  const isSubmitting = navigation.state === 'submitting';

  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:py-10">
      <div className="mb-8 text-center">
        <img
          src="/Logotipo-oficial.png"
          alt="Cosa Nostra"
          className="mx-auto w-[min(68vw,240px)]"
        />
        <h1 className="mt-6 text-2xl font-semibold">Administración</h1>
        <p className="mt-2 text-sm text-stone-500">
          Ingresa para gestionar la operación del restaurante.
        </p>
      </div>

      <Form method="POST" className="space-y-5">
        <div className="space-y-2">
          <label className="block text-sm font-medium">Email</label>
          <input
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="input w-full"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium">Password</label>
          <input
            type="password"
            name="password"
            required
            className="input w-full"
          />
        </div>

        {actionData?.error && (
          <p className="rounded-md bg-red-100 p-3 text-sm text-red-700">
            {actionData.error}
          </p>
        )}

        <Button disabled={isSubmitting} type="primary">
          {isSubmitting ? 'Ingresando...' : 'Ingresar'}
        </Button>
      </Form>

      <div className="mt-10 border-t border-stone-300 pt-6 text-center">
        <p className="text-sm font-semibold text-stone-800">
          Recibe avisos aunque cierres el navegador
        </p>
        <p className="mt-1 text-xs text-stone-500">
          Instala el panel y activa la campana después de ingresar.
        </p>
        <InstallPwaButton variant="login" />
      </div>
    </div>
  );
}

export async function action({ request }) {
  const formData = await request.formData();
  const email = formData.get('email');
  const password = formData.get('password');

  try {
    await loginAdmin({ email, password });
    return redirect('/');
  } catch (err) {
    return { error: err.message };
  }
}

export default AdminLogin;
