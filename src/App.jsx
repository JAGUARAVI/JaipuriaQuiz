import { useEffect, useState, useCallback } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import Home from './Components/Home/Home.jsx'
import Login from './Components/Login/Login.jsx'
import Navbar from './Components/Navbar/Navbar.jsx'
import Quiz from './Components/Quiz/Quiz.jsx'
import QuizReport from './Components/Quiz/QuizReport.jsx'
import Dashboard from './Components/Admin/Dashboard.jsx'
import Edit from './Components/Admin/Edit.jsx'
import New from './Components/Admin/New.jsx'
import supabase from './Supabase.js'
import useSession from './useSession'
import './App.css'
import Entries from './Components/Admin/Entries.jsx'

function App() {
  const { session, user, fetchSession } = useSession(supabase);

  const sessionLoader = useCallback(async () => session ?? (await fetchSession())?.data?.session, [session, fetchSession]);

  const router = createBrowserRouter([
    {
      path: '*',
      element: <>
        <Navbar session={session} />
        <Home />
      </>,
      loader: sessionLoader
    },
    {
      path: '/login',
      element: <>
        <Navbar session={session} />
        <Login />
      </>,
    },
    {
      path: '/quiz/:id',
      element: <>
        <Navbar session={session} />
        <Quiz />
      </>,
      loader: sessionLoader
    },
    {
      path: '/quiz/:id/report',
      element: <>
        <Navbar session={session} />
        <QuizReport />
      </>,
      loader: sessionLoader
    },
    {
      path: '/quiz/:id/report/:user',
      element: <>
        <Navbar session={session} />
        <QuizReport />
      </>,
      loader: sessionLoader
    },
    {
      path: '/admin/dashboard',
      element: <>
        <Navbar session={session} />
        <Dashboard />
      </>,
      loader: sessionLoader
    },
    {
      path: '/admin/edit/:id',
      element: <>
        <Navbar session={session} />
        <Edit />
      </>,
      loader: sessionLoader
    },
    {
      path: '/admin/entries/:id',
      element: <>
        <Navbar session={session} />
        <Entries />
      </>,
      loader: sessionLoader
    },
    {
      path: '/admin/dashboard/new',
      element: <>
        <Navbar session={session} />
        <New />
      </>,
      loader: sessionLoader
    }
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
