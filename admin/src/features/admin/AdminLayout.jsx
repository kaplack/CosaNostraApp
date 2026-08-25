import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  redirect,
  useLoaderData,
  useLocation,
  useNavigation,
} from 'react-router-dom';
import {
  FiBox,
  FiChevronLeft,
  FiChevronRight,
  FiChevronDown,
  FiCreditCard,
  FiGrid,
  FiLogOut,
  FiLayers,
  FiMaximize,
  FiPieChart,
  FiTag,
  FiShoppingBag,
  FiUsers,
  FiVolume2,
  FiVolumeX,
  FiClock,
  FiBell,
  FiBellOff,
} from 'react-icons/fi';
import { clearSession, getCurrentAdmin } from '../../services/apiAuth';
import { getAdminOrders } from '../../services/apiAdminOrders';
import Loader from '../../ui/Loader';
import InstallPwaButton from '../../ui/InstallPwaButton';
import {
  deletePushSubscription,
  getPushConfiguration,
  savePushSubscription,
} from '../../services/apiAdminPush';

const ORDER_POLL_INTERVAL_MS = 15000;
const ORDER_SOUND_REPEAT_MS = 25000;
const ORDER_SOUND_MAX_DURATION_MS = 10 * 60 * 1000;
const ORDER_SOUND_PREFERENCE_KEY = 'cosanostra_admin_order_sound';

function urlBase64ToUint8Array(value) {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  return Uint8Array.from([...raw].map((character) => character.charCodeAt(0)));
}

const navigationGroups = [
  {
    id: 'general',
    label: 'General',
    items: [{ to: '/', label: 'Dashboard', end: true, icon: FiGrid }],
  },
  {
    id: 'operation',
    label: 'Operación',
    items: [{ to: '/orders', label: 'Pedidos', icon: FiShoppingBag }],
  },
  {
    id: 'menu',
    label: 'Carta y promociones',
    items: [
      { to: '/pizzas', label: 'Carta', icon: FiPieChart },
      { to: '/categories', label: 'Categorías', icon: FiLayers },
      { to: '/promotions', label: 'Promociones', icon: FiTag },
    ],
  },
  {
    id: 'builder',
    label: 'Crea tu pizza',
    items: [
      { to: '/ingredients', label: 'Insumos', icon: FiBox },
      { to: '/sizes', label: 'Tamaños', icon: FiMaximize },
    ],
  },
  {
    id: 'settings',
    label: 'Configuración',
    items: [
      { to: '/payments', label: 'Pagos', icon: FiCreditCard },
      { to: '/schedule', label: 'Horario', icon: FiClock },
    ],
  },
  {
    id: 'relations',
    label: 'Comunidad y alianzas',
    items: [
      { to: '/community', label: 'Comunidad', icon: FiUsers },
      { to: '/hotels', label: 'Hoteles', icon: FiUsers },
    ],
  },
];

const defaultOpenGroups = {
  general: true,
  operation: true,
  menu: true,
  builder: true,
  settings: false,
  relations: false,
};

function AdminSidebar({ isCollapsed = false, onNavigate, onToggleCollapse }) {
  const user = useLoaderData();
  const location = useLocation();
  const [openGroups, setOpenGroups] = useState(() => {
    try {
      return {
        ...defaultOpenGroups,
        ...JSON.parse(
          window.localStorage.getItem('adminSidebarGroups') || '{}',
        ),
      };
    } catch {
      return defaultOpenGroups;
    }
  });

  useEffect(() => {
    const activeGroup = navigationGroups.find((group) =>
      group.items.some((item) =>
        item.end
          ? location.pathname === item.to
          : location.pathname.startsWith(item.to),
      ),
    );
    if (activeGroup)
      setOpenGroups((current) =>
        current[activeGroup.id]
          ? current
          : { ...current, [activeGroup.id]: true },
      );
  }, [location.pathname]);

  function toggleGroup(id) {
    setOpenGroups((current) => {
      const next = { ...current, [id]: !current[id] };
      window.localStorage.setItem('adminSidebarGroups', JSON.stringify(next));
      return next;
    });
  }

  function handleLogout() {
    clearSession();
    window.location.assign('/login');
  }

  return (
    <div className="flex h-full flex-col bg-stone-950 text-stone-100">
      <div
        className={`relative flex min-h-[98px] shrink-0 items-center border-b border-stone-800 ${isCollapsed ? 'justify-center px-2' : 'justify-between gap-3 px-5'}`}
      >
        {isCollapsed ? (
          <span
            className="grid h-10 w-10 place-items-center rounded-md bg-yellow-400 text-sm font-black text-stone-950"
            title="Cosa Nostra Administracion"
          >
            CN
          </span>
        ) : (
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-yellow-400">
              Cosa Nostra
            </p>
            <p className="mt-1 text-lg font-semibold">Administracion</p>
          </div>
        )}
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={
              isCollapsed ? 'Expandir menu lateral' : 'Colapsar menu lateral'
            }
            title={isCollapsed ? 'Expandir menu' : 'Colapsar menu'}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-md border border-stone-700 text-stone-300 hover:bg-stone-800 hover:text-white ${isCollapsed ? 'absolute left-[70px] top-7 bg-stone-950 shadow-md' : ''}`}
          >
            {isCollapsed ? <FiChevronRight /> : <FiChevronLeft />}
          </button>
        )}
      </div>

      <nav
        className={`min-h-0 flex-1 overflow-y-auto overscroll-contain py-4 [scrollbar-color:#57534e_transparent] [scrollbar-width:thin] ${isCollapsed ? 'space-y-1 px-2' : 'space-y-3 px-3'}`}
        aria-label="Navegacion admin"
      >
        {navigationGroups.map((group) => (
          <div key={group.id}>
            {!isCollapsed && (
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                aria-expanded={openGroups[group.id]}
                className="flex w-full items-center justify-between px-3 py-1.5 text-left text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400 hover:text-stone-200"
              >
                <span>{group.label}</span>
                <FiChevronDown
                  className={`transition-transform ${openGroups[group.id] ? 'rotate-180' : ''}`}
                />
              </button>
            )}
            <div
              className={`${!isCollapsed && !openGroups[group.id] ? 'hidden' : 'space-y-1'}`}
            >
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    title={isCollapsed ? item.label : undefined}
                    aria-label={isCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `flex items-center rounded-md py-3 text-sm font-semibold transition-colors ${
                        isCollapsed
                          ? 'justify-center px-2 text-xl'
                          : 'gap-3 px-4'
                      } ${
                        isActive
                          ? 'bg-yellow-400 text-stone-950'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                  >
                    <Icon aria-hidden="true" className="shrink-0" />
                    {!isCollapsed && <span>{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div
        className={`shrink-0 border-t border-stone-800 bg-stone-950 ${isCollapsed ? 'p-2' : 'p-4'}`}
      >
        {!isCollapsed && (
          <>
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="mb-3 truncate text-xs text-stone-400">{user.email}</p>
          </>
        )}
        <InstallPwaButton variant="sidebar" compact={isCollapsed} />
        <button
          type="button"
          onClick={handleLogout}
          aria-label="Cerrar sesion"
          title={isCollapsed ? 'Cerrar sesion' : undefined}
          className={`flex w-full items-center justify-center rounded-full border border-stone-700 py-2 text-xs font-semibold uppercase text-stone-200 hover:border-stone-500 hover:bg-stone-800 ${isCollapsed ? 'px-2 text-lg' : 'gap-2 px-4'} mt-2`}
        >
          <FiLogOut aria-hidden="true" />
          {!isCollapsed && 'Cerrar sesion'}
        </button>
      </div>
    </div>
  );
}

function AdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(
    () => window.localStorage.getItem('adminSidebarCollapsed') === 'true',
  );
  const [soundEnabled, setSoundEnabled] = useState(
    () => window.localStorage.getItem(ORDER_SOUND_PREFERENCE_KEY) === 'true',
  );
  const [soundError, setSoundError] = useState('');
  const [newOrderNotice, setNewOrderNotice] = useState(null);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState('');
  const knownOrderIdsRef = useRef(null);
  const audioContextRef = useRef(null);
  const navigation = useNavigation();
  const isLoading = navigation.state === 'loading';
  const pushSupported =
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window;

  useEffect(function () {
    if (!pushSupported) return undefined;
    let cancelled = false;
    navigator.serviceWorker.ready
      .then((registration) => registration.pushManager.getSubscription())
      .then((subscription) => {
        if (!cancelled) setPushEnabled(Boolean(subscription));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [pushSupported]);

  function toggleSidebarCollapse() {
    setIsSidebarCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem('adminSidebarCollapsed', String(next));
      return next;
    });
  }

  const playNewOrderSound = useCallback(async function () {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;

    try {
      const context = audioContextRef.current || new AudioContext();
      audioContextRef.current = context;

      if (context.state === 'suspended') await context.resume();
      if (context.state !== 'running') return false;

      const startAt = context.currentTime + 0.05;
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 10;
      compressor.ratio.value = 8;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.25;
      compressor.connect(context.destination);

      [739.99, 987.77, 739.99, 987.77, 739.99, 1174.66].forEach(
        (frequency, index) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const noteStart = startAt + index * 0.16;

          oscillator.type = 'square';
          oscillator.frequency.value = frequency;
          gain.gain.setValueAtTime(0.0001, noteStart);
          gain.gain.exponentialRampToValueAtTime(0.38, noteStart + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.26);
          oscillator.connect(gain);
          gain.connect(compressor);
          oscillator.start(noteStart);
          oscillator.stop(noteStart + 0.28);
        },
      );

      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (!soundEnabled) return undefined;

    async function unlockAudio() {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      try {
        const context = audioContextRef.current || new AudioContext();
        audioContextRef.current = context;
        if (context.state === 'suspended') await context.resume();
        if (context.state === 'running') {
          setSoundError('');
          window.removeEventListener('pointerdown', unlockAudio);
          window.removeEventListener('keydown', unlockAudio);
        }
      } catch {
        setSoundError('Toca la pantalla para reactivar el sonido.');
      }
    }

    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, [soundEnabled]);

  useEffect(
    function () {
      let cancelled = false;

      async function checkForNewOrders() {
        try {
          const orders = await getAdminOrders();
          if (cancelled) return;

          const nextIds = new Set(orders.map((order) => order.id));
          const knownIds = knownOrderIdsRef.current;

          if (knownIds) {
            const newOrders = orders.filter(
              (order) => order.status === 'pending' && !knownIds.has(order.id),
            );

            if (newOrders.length > 0) {
              if (soundEnabled) {
                const played = await playNewOrderSound();
                if (!played) {
                  setSoundError(
                    'Toca la pantalla para permitir que suene el timbre.',
                  );
                }
              }
              setNewOrderNotice((current) => {
                const ids = new Set(current?.ids || []);
                newOrders.forEach((order) => ids.add(order.id));
                return { ids: [...ids], startedAt: Date.now() };
              });
              window.dispatchEvent(new CustomEvent('admin:new-orders'));
            }
          }

          knownOrderIdsRef.current = nextIds;
        } catch {
          // El monitor se reintenta silenciosamente en el siguiente intervalo.
        }
      }

      checkForNewOrders();
      const intervalId = window.setInterval(
        checkForNewOrders,
        ORDER_POLL_INTERVAL_MS,
      );

      return () => {
        cancelled = true;
        window.clearInterval(intervalId);
      };
    },
    [playNewOrderSound, soundEnabled],
  );

  useEffect(
    function () {
      if (!newOrderNotice || !soundEnabled) return undefined;

      const intervalId = window.setInterval(async () => {
        if (
          Date.now() - newOrderNotice.startedAt >=
          ORDER_SOUND_MAX_DURATION_MS
        ) {
          window.clearInterval(intervalId);
          return;
        }

        const played = await playNewOrderSound();
        if (!played) {
          setSoundError('Toca la pantalla para permitir que suene el timbre.');
        }
      }, ORDER_SOUND_REPEAT_MS);

      return () => window.clearInterval(intervalId);
    },
    [newOrderNotice, playNewOrderSound, soundEnabled],
  );

  useEffect(function () {
    function handleOrderViewed(event) {
      const viewedId = event.detail?.orderId;
      setNewOrderNotice((current) => {
        if (!current) return null;
        if (!viewedId) return null;

        const ids = current.ids.filter((id) => id !== viewedId);
        return ids.length > 0 ? { ...current, ids } : null;
      });
    }

    window.addEventListener('admin:order-viewed', handleOrderViewed);
    return () =>
      window.removeEventListener('admin:order-viewed', handleOrderViewed);
  }, []);

  function acknowledgeAllNewOrders() {
    setNewOrderNotice(null);
  }

  async function toggleOrderSound() {
    if (soundEnabled) {
      setSoundEnabled(false);
      window.localStorage.setItem(ORDER_SOUND_PREFERENCE_KEY, 'false');
      setSoundError('');
      return;
    }

    const played = await playNewOrderSound();
    setSoundEnabled(played);
    window.localStorage.setItem(ORDER_SOUND_PREFERENCE_KEY, String(played));
    setSoundError(
      played
        ? ''
        : 'No pudimos activar el audio. Revisa el volumen y los permisos del sitio.',
    );
  }

  async function togglePushNotifications() {
    if (!pushSupported || pushBusy) return;
    setPushBusy(true);
    setPushError('');
    try {
      const registration = await navigator.serviceWorker.ready;
      const current = await registration.pushManager.getSubscription();
      if (current) {
        await deletePushSubscription(current.endpoint);
        await current.unsubscribe();
        setPushEnabled(false);
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        throw new Error('Debes permitir las notificaciones en la configuración del sitio.');
      }
      const configuration = await getPushConfiguration();
      if (!configuration?.enabled || !configuration.publicKey) {
        throw new Error('Las notificaciones todavía no están configuradas en el servidor.');
      }
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(configuration.publicKey),
      });
      await savePushSubscription(subscription.toJSON());
      setPushEnabled(true);
    } catch (error) {
      setPushError(error.message || 'No pudimos activar las notificaciones.');
    } finally {
      setPushBusy(false);
    }
  }

  return (
    <div
      className={`min-h-screen bg-stone-50 lg:grid ${isSidebarCollapsed ? 'lg:grid-cols-[80px_minmax(0,1fr)]' : 'lg:grid-cols-[240px_minmax(0,1fr)]'}`}
    >
      {isLoading && <Loader />}

      <div className="fixed bottom-4 right-4 z-40 flex gap-2">
        {pushSupported && (
          <button
            type="button"
            onClick={togglePushNotifications}
            disabled={pushBusy}
            aria-label={pushEnabled ? 'Desactivar notificaciones' : 'Activar notificaciones'}
            aria-pressed={pushEnabled}
            title={pushEnabled ? 'Notificaciones activas' : 'Activar notificaciones con la app cerrada'}
            className={`grid h-12 w-12 place-items-center rounded-full border text-xl shadow-lg transition-transform hover:scale-105 disabled:opacity-60 ${pushEnabled ? 'border-blue-300 bg-blue-100 text-blue-900' : 'border-stone-300 bg-white text-stone-800'}`}
          >
            {pushEnabled ? <FiBell aria-hidden="true" /> : <FiBellOff aria-hidden="true" />}
          </button>
        )}
        <div className="group relative">
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-md bg-stone-950 px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
        >
          {soundEnabled
            ? 'Sonido de pedidos activo'
            : 'Activar sonido de pedidos'}
        </span>
        <button
          type="button"
          onClick={toggleOrderSound}
          aria-label={
            soundEnabled
              ? 'Desactivar sonido de pedidos'
              : 'Activar sonido de pedidos'
          }
          aria-pressed={soundEnabled}
          className={`grid h-12 w-12 place-items-center rounded-full border text-xl shadow-lg transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-stone-950 focus:ring-offset-2 ${
            soundEnabled
              ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
              : 'border-stone-300 bg-white text-stone-800'
          }`}
        >
          {soundEnabled ? (
            <FiVolume2 aria-hidden="true" />
          ) : (
            <FiVolumeX aria-hidden="true" />
          )}
        </button>
        </div>
      </div>

      {soundError && (
        <p className="fixed bottom-20 right-4 z-40 max-w-xs rounded-md bg-red-100 px-3 py-2 text-xs font-semibold text-red-800 shadow-lg">
          {soundError}
        </p>
      )}

      {pushError && (
        <p className="fixed bottom-20 right-4 z-40 max-w-xs rounded-md bg-red-100 px-3 py-2 text-xs font-semibold text-red-800 shadow-lg">
          {pushError}
        </p>
      )}

      {newOrderNotice && (
        <div
          role="alert"
          className="fixed left-1/2 top-4 z-50 flex w-[min(92vw,520px)] -translate-x-1/2 items-center justify-between gap-4 rounded-lg border-2 border-yellow-500 bg-stone-950 px-4 py-3 text-white shadow-2xl"
        >
          <div>
            <p className="font-semibold">
              {newOrderNotice.ids.length === 1
                ? `Nuevo pedido #${newOrderNotice.ids[0]}`
                : `${newOrderNotice.ids.length} pedidos nuevos`}
            </p>
            <Link
              to="/orders"
              onClick={acknowledgeAllNewOrders}
              className="text-sm font-semibold text-yellow-400 underline"
            >
              Revisar pedidos
            </Link>
          </div>
          <button
            type="button"
            onClick={acknowledgeAllNewOrders}
            aria-label="Marcar pedidos nuevos como vistos y detener el sonido"
            className="rounded-full border border-yellow-400 px-3 py-2 text-xs font-bold uppercase text-yellow-300"
          >
            Ya lo vi
          </button>
        </div>
      )}

      <aside className="sticky top-0 hidden h-screen lg:block">
        <AdminSidebar
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapse}
        />
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3 lg:hidden">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">
              Cosa Nostra
            </p>
            <p className="font-semibold">Administracion</p>
          </div>
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            aria-expanded={isSidebarOpen}
            aria-controls="admin-mobile-sidebar"
            className="rounded-full bg-stone-950 px-4 py-2 text-sm font-semibold text-white"
          >
            Menu
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl">
          <Outlet />
        </main>
      </div>

      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menu admin"
            onClick={() => setIsSidebarOpen(false)}
            className="absolute inset-0 bg-black/60"
          />
          <aside
            id="admin-mobile-sidebar"
            className="relative h-full w-[min(82vw,300px)] shadow-2xl"
          >
            <AdminSidebar onNavigate={() => setIsSidebarOpen(false)} />
          </aside>
        </div>
      )}
    </div>
  );
}

export async function loader() {
  try {
    const user = await getCurrentAdmin();
    if (!user) return redirect('/login');

    return user;
  } catch {
    clearSession();
    return redirect('/login');
  }
}

export default AdminLayout;
