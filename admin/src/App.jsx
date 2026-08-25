import { createBrowserRouter, redirect, RouterProvider } from 'react-router-dom';
import AdminCommunity, { loader as adminCommunityLoader } from './features/admin/AdminCommunity';
import AdminDashboard, { loader as adminDashboardLoader } from './features/admin/AdminDashboard';
import AdminHotelDetail, { loader as adminHotelDetailLoader } from './features/admin/AdminHotelDetail';
import AdminHotels, { loader as adminHotelsLoader } from './features/admin/AdminHotels';
import AdminIngredients, { loader as adminIngredientsLoader } from './features/admin/AdminIngredients';
import AdminLayout, { loader as adminLayoutLoader } from './features/admin/AdminLayout';
import AdminLogin, { action as adminLoginAction } from './features/admin/AdminLogin';
import AdminMenuCategories, { loader as adminMenuCategoriesLoader } from './features/admin/AdminMenuCategories';
import AdminOrders, { loader as adminOrdersLoader } from './features/admin/AdminOrders';
import AdminPayments, { loader as adminPaymentsLoader } from './features/admin/AdminPayments';
import AdminPizzas, { loader as adminPizzasLoader } from './features/admin/AdminPizzas';
import AdminPizzaSizes, { loader as adminPizzaSizesLoader } from './features/admin/AdminPizzaSizes';
import AdminPromotions, { loader as adminPromotionsLoader } from './features/admin/AdminPromotions';
import AdminSchedule, { loader as adminScheduleLoader } from './features/admin/AdminSchedule';
import Error from './ui/Error';
import InstallPwaButton from './ui/InstallPwaButton';

const router = createBrowserRouter([
  { path: '/admin/*', loader: () => redirect('/') },
  {
    path: '/login',
    element: <AdminLogin />,
    action: adminLoginAction,
    errorElement: <Error />,
  },
  {
    path: '/',
    element: <AdminLayout />,
    loader: adminLayoutLoader,
    errorElement: <Error />,
    children: [
      { index: true, element: <AdminDashboard />, loader: adminDashboardLoader },
      { path: 'pizzas', element: <AdminPizzas />, loader: adminPizzasLoader },
      { path: 'categories', element: <AdminMenuCategories />, loader: adminMenuCategoriesLoader },
      { path: 'orders', element: <AdminOrders />, loader: adminOrdersLoader },
      { path: 'payments', element: <AdminPayments />, loader: adminPaymentsLoader },
      { path: 'schedule', element: <AdminSchedule />, loader: adminScheduleLoader },
      { path: 'sizes', element: <AdminPizzaSizes />, loader: adminPizzaSizesLoader },
      { path: 'ingredients', element: <AdminIngredients />, loader: adminIngredientsLoader },
      { path: 'community', element: <AdminCommunity />, loader: adminCommunityLoader },
      { path: 'promotions', element: <AdminPromotions />, loader: adminPromotionsLoader },
      { path: 'hotels', element: <AdminHotels />, loader: adminHotelsLoader },
      { path: 'hotels/:hotelId', element: <AdminHotelDetail />, loader: adminHotelDetailLoader },
    ],
  },
]);

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <InstallPwaButton />
    </>
  );
}
