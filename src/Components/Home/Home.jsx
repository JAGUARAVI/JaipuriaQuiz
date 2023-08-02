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
            <span className='text-3xl font-bold text-center w-full'>Available Quizes</span>
            {
                quizes.map((quiz) => (
                    <Button color='primary' variant='ghost' key={quiz.id} onPress={() => navigate('/quiz/' + quiz.id)}>{quiz.name}</Button>
                ))
            }
        </div >
    )
}

export default Home
