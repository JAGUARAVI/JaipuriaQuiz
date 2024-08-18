import { useEffect, useState, useCallback, Suspense, lazy } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { Spinner, Divider } from '@nextui-org/react'

import Navbar from './Components/Navbar/Navbar.jsx'

import supabase from './Supabase.js'
import useSession from './useSession'
import './App.css'
import Home from './Components/Home/Home.jsx'

const Quizzes = lazy(() => import('./Components/Home/Quizzes'));
const Login = lazy(() => import('./Components/Login/Login.jsx'));
const Quiz = lazy(() => import('./Components/Quiz/Quiz.jsx'));
const QuizReport = lazy(() => import('./Components/Quiz/QuizReport.jsx'));
const Dashboard = lazy(() => import('./Components/Admin/Dashboard.jsx'));
const Edit = lazy(() => import('./Components/Admin/Edit.jsx'));
const New = lazy(() => import('./Components/Admin/New.jsx'));
const Entries = lazy(() => import('./Components/Admin/Entries.jsx'));
const Realtime = lazy(() => import('./Components/Admin/Realtime.jsx'));

function App() {
  const { session, user, fetchSession } = useSession(supabase);

  const sessionLoader = useCallback(async () => session ?? (await fetchSession())?.data?.session, [session, fetchSession]);

  const fallback = <div className='flex w-full min-h-[90vh] justify-center content-center flex-wrap'>
    <Spinner size="lg" />
  </div>;

  const renderElement = (element, session) => {
    return (
      <>
        <Navbar session={session} />
        <Suspense fallback={fallback}>
          {element}
        </Suspense>
      </>
    );
  }

  const router = createBrowserRouter([
    {
      path: '/',
      index: true,
      element: <>
        <Navbar session={session} />
        <Home />
      </>,
      loader: sessionLoader
    },
    {
      path: '/quizzes',
      element: renderElement(<Quizzes />, session),
      loader: sessionLoader
    },
    {
      path: '/login',
      element: renderElement(<Login />, session),
    },
    {
      path: '/quiz/:id',
      element: renderElement(<Quiz />, session),
      loader: sessionLoader
    },
    {
      path: '/quiz/:id/report',
      element: renderElement(<QuizReport />, session),
      loader: sessionLoader
    },
    {
      path: '/quiz/:id/report/:user',
      element: renderElement(<QuizReport />, session),
      loader: sessionLoader
    },
    {
      path: '/admin/dashboard',
      element: renderElement(<Dashboard />, session),
      loader: sessionLoader
    },
    {
      path: '/admin/dashboard/new',
      element: renderElement(<New />, session),
      loader: sessionLoader
    },
    {
      path: '/admin/realtime',
      element: renderElement(<Realtime/>, session),
      loader: sessionLoader
    },
    {
      path: '/admin/realtime/:id',
      element: renderElement(<Realtime/>, session),
      loader: sessionLoader
    },
    {
      path: '/admin/edit/:id',
      element: renderElement(<Edit />, session),
      loader: sessionLoader
    },
    {
      path: '/admin/entries/:id',
      element: renderElement(<Entries />, session),
      loader: sessionLoader
    },
    {
      path: '*',
      element: renderElement(<div className='flex w-full min-h-[90vh] justify-center items-center flex-wrap'>
        <div className='flex h-10 items-center space-x-4 text-2xl'>
          <div>404</div>
          <Divider orientation='vertical' />
          <div>Page Not Found</div>
        </div>
      </div>, session),
      loader: sessionLoader
    },
  ]);

  /*useEffect(() => {
    const domain = user?.email.match(/[^.@]*?\.\w{2,}$|[^.@]*?\.com?\.\w{2}$/)?.[0];
    if (domain && domain != 'jaipuria.com') {
      supabase.auth.signOut();
      router.navigate('/login?error=Please+login+with+your+@jaipuria.com+email');
    }
  }, [session, user]);*/

  return (
    <>
      <RouterProvider router={router}>
      </RouterProvider>
    </>
  )
}

export default App
