import {
  createBrowserRouter,
  redirect,
  RouterProvider,
} from 'react-router-dom';
import Home from './ui/Home';
import Error from './ui/Error';
import Menu, { loader as menuLoader } from './features/menu/Menu';

import Cart from './features/cart/Cart';
import CreateOrder, {
  action as createOrderAction,
} from './features/order/CreateOrder';
import Order, { loader as orderLoader } from './features/order/Order';
import TrackOrder, {
  action as trackOrderAction,
} from './features/order/TrackOrder';
import AppLayout from './ui/AppLayout';
import AdminDashboard, {
  loader as adminDashboardLoader,
} from './features/admin/AdminDashboard';
import AdminLogin, {
  action as adminLoginAction,
} from './features/admin/AdminLogin';
import AdminLayout, {
  loader as adminLayoutLoader,
} from './features/admin/AdminLayout';
import AdminPizzas, {
  loader as adminPizzasLoader,
} from './features/admin/AdminPizzas';
import AdminMenuCategories, {
  loader as adminMenuCategoriesLoader,
} from './features/admin/AdminMenuCategories';
import AdminOrders, {
  loader as adminOrdersLoader,
} from './features/admin/AdminOrders';
import AdminPayments, {
  loader as adminPaymentsLoader,
} from './features/admin/AdminPayments';
import AdminPizzaSizes, {
  loader as adminPizzaSizesLoader,
} from './features/admin/AdminPizzaSizes';
import AdminIngredients, {
  loader as adminIngredientsLoader,
} from './features/admin/AdminIngredients';
import AdminPromotions, {
  loader as adminPromotionsLoader,
} from './features/admin/AdminPromotions';
import Promotions from './features/promotions/Promotions';
import CustomerLogin, {
  action as customerLoginAction,
} from './features/customer/CustomerLogin';
import CustomerRegister, {
  action as customerRegisterAction,
} from './features/customer/CustomerRegister';
import CustomerOrders, {
  loader as customerOrdersLoader,
} from './features/customer/CustomerOrders';
import CustomerSavedPizzas, {
  loader as customerSavedPizzasLoader,
} from './features/customer/CustomerSavedPizzas';
import CustomerProfile, {
  loader as customerProfileLoader,
} from './features/customer/CustomerProfile';
import PizzaBuilder from './features/builder/PizzaBuilder';
import PublicPizza, {
  loader as publicPizzaLoader,
} from './features/community/PublicPizza_old';
import CreatorProfile, {
  loader as creatorProfileLoader,
} from './features/community/CreatorProfile';
import Community, {
  loader as communityLoader,
} from './features/community/Community';
import AdminCommunity, {
  loader as adminCommunityLoader,
} from './features/admin/AdminCommunity';
import CustomerVincu, {
  loader as customerVincuLoader,
} from './features/customer/CustomerVincu';
import CustomerVincuCatalog, {
  loader as customerVincuCatalogLoader,
} from './features/customer/CustomerVincuCatalog';
import AdminSchedule, {
  loader as adminScheduleLoader,
} from './features/admin/AdminSchedule';
import HotelServices from './features/hotels/HotelServices';
import HotelLanding from './features/hotels/HotelLanding';
import HotelTerms from './features/hotels/HotelTerms';
import AdminHotels, {
  loader as adminHotelsLoader,
} from './features/admin/AdminHotels';
import AdminHotelDetail, {
  loader as adminHotelDetailLoader,
} from './features/admin/AdminHotelDetail';
import HotelDashboard, {
  loader as hotelDashboardLoader,
} from './features/hotels/HotelDashboard';
import AccountHotels, {
  loader as accountHotelsLoader,
} from './features/hotels/AccountHotels';

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <Error />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/servicios', loader: () => redirect('/servicios/hoteles') },
      { path: '/servicios/hoteles', element: <HotelServices /> },
      { path: '/servicios/hoteles/terminos', element: <HotelTerms /> },
      {
        path: '/servicios/hoteles/privacidad',
        element: <HotelTerms privacy />,
      },
      { path: '/hotel/:code', element: <HotelLanding /> },
      {
        path: '/carta',
        element: <Menu />,
        loader: menuLoader,
        errorElement: <Error />,
      },
      { path: '/menu', loader: () => redirect('/carta') },
      { path: '/cart', element: <Cart /> },
      { path: '/builder', element: <PizzaBuilder /> },
      { path: '/promociones', element: <Promotions /> },
      {
        path: '/comunidad',
        element: <Community />,
        loader: communityLoader,
        errorElement: <Error />,
      },
      {
        path: '/p/:slug',
        element: <PublicPizza />,
        loader: publicPizzaLoader,
        errorElement: <Error />,
      },
      {
        path: '/creadores/:slug',
        element: <CreatorProfile />,
        loader: creatorProfileLoader,
        errorElement: <Error />,
      },
      {
        path: '/order/new',
        element: <CreateOrder />,
        action: createOrderAction,
      },
      {
        path: '/order/track',
        element: <TrackOrder />,
        action: trackOrderAction,
      },
      {
        path: '/order/:orderId',
        element: <Order />,
        loader: orderLoader,
        errorElement: <Error />,
      },
      {
        path: '/login',
        element: <CustomerLogin />,
        action: customerLoginAction,
      },
      {
        path: '/register',
        element: <CustomerRegister />,
        action: customerRegisterAction,
      },
      {
        path: '/account/orders',
        element: <CustomerOrders />,
        loader: customerOrdersLoader,
        errorElement: <Error />,
      },
      {
        path: '/account/addresses',
        loader: () => redirect('/account/profile?section=addresses'),
      },
      {
        path: '/account/pizzas',
        element: <CustomerSavedPizzas />,
        loader: customerSavedPizzasLoader,
        errorElement: <Error />,
      },
      {
        path: '/account/profile',
        element: <CustomerProfile />,
        loader: customerProfileLoader,
        errorElement: <Error />,
      },
      {
        path: '/account/vincu',
        element: <CustomerVincu />,
        loader: customerVincuLoader,
        errorElement: <Error />,
      },
      {
        path: '/account/catalogo',
        element: <CustomerVincuCatalog />,
        loader: customerVincuCatalogLoader,
        errorElement: <Error />,
      },
      {
        path: '/account/hotels',
        element: <AccountHotels />,
        loader: accountHotelsLoader,
        errorElement: <Error />,
      },
      {
        path: '/account/hotels/new',
        element: <AccountHotels registration />,
        loader: accountHotelsLoader,
        errorElement: <Error />,
      },
      {
        path: '/account/hotels/:hotelId',
        element: <HotelDashboard />,
        loader: hotelDashboardLoader,
        errorElement: <Error />,
      },
      //{path: '/cart', element: <Cart />},
    ],
  },
  {
    path: '/admin/login',
    element: <AdminLogin />,
    action: adminLoginAction,
    errorElement: <Error />,
  },
  {
    path: '/hoteles/acceso',
    loader: () => redirect('/login?redirect=/account/hotels'),
  },
  { path: '/hoteles/panel', loader: () => redirect('/account/hotels') },
  {
    path: '/admin',
    element: <AdminLayout />,
    loader: adminLayoutLoader,
    errorElement: <Error />,
    children: [
      {
        index: true,
        element: <AdminDashboard />,
        loader: adminDashboardLoader,
      },
      {
        path: 'pizzas',
        element: <AdminPizzas />,
        loader: adminPizzasLoader,
      },
      {
        path: 'categories',
        element: <AdminMenuCategories />,
        loader: adminMenuCategoriesLoader,
      },
      {
        path: 'orders',
        element: <AdminOrders />,
        loader: adminOrdersLoader,
      },
      {
        path: 'payments',
        element: <AdminPayments />,
        loader: adminPaymentsLoader,
      },
      {
        path: 'schedule',
        element: <AdminSchedule />,
        loader: adminScheduleLoader,
      },
      {
        path: 'sizes',
        element: <AdminPizzaSizes />,
        loader: adminPizzaSizesLoader,
      },
      {
        path: 'ingredients',
        element: <AdminIngredients />,
        loader: adminIngredientsLoader,
      },
      {
        path: 'community',
        element: <AdminCommunity />,
        loader: adminCommunityLoader,
      },
      {
        path: 'promotions',
        element: <AdminPromotions />,
        loader: adminPromotionsLoader,
      },
      { path: 'hotels', element: <AdminHotels />, loader: adminHotelsLoader },
      {
        path: 'hotels/:hotelId',
        element: <AdminHotelDetail />,
        loader: adminHotelDetailLoader,
      },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
