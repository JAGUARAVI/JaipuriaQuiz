import { useEffect, useState } from 'react'
import { useLoaderData, useNavigate } from 'react-router-dom'
import { Button, Skeleton } from '@nextui-org/react';
import supabase from '../../Supabase';

function Home() {
    const navigate = useNavigate();
    const session = useLoaderData();

    const [quizes, setQuizes] = useState([]);

    useEffect(() => {
        if (!session) {
            navigate('/login');
        }
    }, [session]);

    useEffect(() => {
        // only if quiz.pulic == true
        supabase.from('quizes').select('*').filter('public', 'eq', true).then((res) => {
            setQuizes(res.data);
        });
    }, []);

    return (
        <div className='w-full min-h-[90vh] flex justify-center content-center flex-wrap gap-6'>
            <Button variant='flat' size='lg' onClick={() => navigate('/quizes')} color='primary'>View Available Quizes</Button>
        </div >
    )
}

export default Home
