import { useEffect, useState, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Card, CardBody, cn } from '@nextui-org/react'
import GoogleIcon from '../../Icons/Google'
import supabase from '../../Supabase'

export default function Login() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [message, setMessage] = useState('');

    const signIn = useCallback(async () => {
        let redirectLocation = window.location.origin;
        if (searchParams.has('redirect')) redirectLocation += searchParams.get('redirect');

        setMessage('');

        return supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                queryParams: {
                    access_type: 'offline',
                    prompt: 'consent',
                },
                redirectTo: redirectLocation,
            },
        }).then(({ data, error }) => {
            if (error) setMessage(error.message || 'An error occured');
            return { data, error };
        });
    }, [searchParams]);

    useEffect(() => {
        if (searchParams.has('error')) {
            setMessage(searchParams.get('error'));
        }
    }, [searchParams]);


    return (
        <div className='flex flex-col min-w-[100vw] min-h-[90vh] justify-center content-center flex-wrap'>
            <Card className='max-w-full min-w-[340px] min-h-[200px]'>
                <CardBody className='flex justify-center content-center flex-wrap gap-6'>

                    {
                        message &&
                        <Card isHoverable classNames={{ base: cn('bg-[hsl(var(--nextui-danger-50))] shadow-lg') }}>
                            <CardBody style={{
                                display: 'inline-flex',
                                justifyContent: 'center'
                            }}>
                                <span className='text-center text-[hsl(var(--nextui-danger-700))]'>{message}</span>
                            </CardBody>
                        </Card>
                    }

                    <Button className='bg-gradient-to-l from-indigo-300 to-cyan-300' size='lg' onPress={signIn} radius='sm'>
                        {GoogleIcon()}
                        <span className='text-md font-medium'>Login with Google</span>
                    </Button>
                </CardBody>
            </Card>
        </div>
    )
}