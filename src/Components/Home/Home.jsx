import { useState } from 'react'
import { useLoaderData, useNavigate } from 'react-router-dom'
import { Button, Skeleton } from '@nextui-org/react';
import supabase from '../../Supabase';

function Home() {
    const navigate = useNavigate();
    const session = useLoaderData();


    return session?.user ? (
        <div className='w-full min-h-[90vh] flex justify-center content-center flex-wrap gap-6'>
            <Button variant='shadow' size='lg' onClick={() => navigate('/quizzes')} className='bg-gradient-to-tr from-pink-500 to-yellow-500 text-white shadow-lg'>View Available quizzes</Button>
        </div >
    ) : (
        <div className='w-full min-h-[90vh] flex justify-center content-center flex-wrap gap-6'>
            <Button variant='shadow' size='lg' onClick={() => navigate('/login')} className='bg-gradient-to-tr from-pink-500 to-yellow-500 text-white shadow-lg'>Login to View quizzes</Button>
        </div >
    );
}

export default Home
