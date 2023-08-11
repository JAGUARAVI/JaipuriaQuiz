import { useEffect, useMemo, useState } from 'react'
import { useLoaderData, useNavigate } from 'react-router-dom'
import { Button, Input, Skeleton, Pagination } from '@nextui-org/react';
import supabase from '../../Supabase';

function Home() {
    const navigate = useNavigate();
    const session = useLoaderData();

    const [quizes, setQuizes] = useState([]);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [pagesPerView, setPagesPerView] = useState(6);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const resizeListener = () => {
            if (window.innerWidth < 640) {
                setPagesPerView(6);
            }
            else if (window.innerWidth < 1280) {
                setPagesPerView(10);
            }
            else {
                setPagesPerView(15);
            }
        };

        window.addEventListener('resize', resizeListener);

        return () => {
            window.removeEventListener('resize', resizeListener);
        };
    }, []);

    const filterdItems = useMemo(() => {
        if (search.length > 0) {
            return quizes.filter(
                (quiz) => quiz.name.toLowerCase().includes(search.toLowerCase()
                ));
        }
        else return quizes;
    }, [search, quizes]);

    const pages = useMemo(() => {
        return Math.ceil(filterdItems.length / pagesPerView);
    }, [filterdItems, pagesPerView]);

    const items = useMemo(() => {
        return filterdItems.slice((page - 1) * pagesPerView, page * pagesPerView);
    }, [search, filterdItems, pagesPerView, page, pages]);

    useEffect(() => {
        if (!session) {
            navigate('/login');
        }
    }, [session]);

    useEffect(() => {
        const now = new Date().toLocaleString();
        supabase.from('quizes').select('*').eq('public', true).lte('start_timestamp', now).order('created_at', { ascending: false }).then((res, error) => {
            if (error) {
                console.log(error);
            }
            setQuizes(res.data);
            setLoading(false);
        });
    }, []);

    useEffect(() => {
        setPage(1);
    }, [search, page, pagesPerView, quizes]);

    return (
        <div className='w-full min-h-[90vh] flex justify-center content-center flex-wrap gap-8 flex-col'>
            <div className='grid grid-cols-1 gap-6 w-[80vw] sm:w-[80vw] lg:w-[60vw]'>
                <span className='text-3xl font-bold text-center w-full'>Available Quizes</span>
                <Input placeholder='Search' onValueChange={setSearch} value={search} />
                <Skeleton isLoaded={!loading} className='rounded-lg min-h-[10vh]'>
                    {
                        filterdItems.length === 0 ? (
                            <div>
                                <p className='text-xl font-medium w-full text-center mt-6'>No Quizes Found</p>
                            </div>
                        ) : (
                            <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4'>
                                {
                                    filterdItems.map((quiz) => (
                                        <Button color='primary' variant='ghost' key={quiz.id} onPress={() => navigate('/quiz/' + quiz.id)}>{quiz.name}</Button>
                                    ))
                                }
                            </div>
                        )
                    }
                </Skeleton>
                <div className='flex justify-center content-center flex-wrap'>
                    <Pagination isCompact showControls total={Math.max(pages, page)} page={page} onChange={setPage} />
                </div>
            </div>
        </div >
    )
}

export default Home
