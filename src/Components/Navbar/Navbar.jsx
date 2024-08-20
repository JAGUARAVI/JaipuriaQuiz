import { useState } from 'react'
import { Navbar, NavbarBrand, NavbarMenu, NavbarMenuItem, NavbarMenuToggle, NavbarContent, NavbarItem, Link, cn, Dropdown, DropdownTrigger, DropdownMenu, DropdownItem, Avatar, Button } from '@nextui-org/react'
import { useNavigate, useLocation } from 'react-router-dom';
import supabase from '../../Supabase';

export default function MyNavbar({ session }) {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    return (
        <Navbar position='static' height='10vh' onMenuOpenChange={setIsMenuOpen} classNames={{
            item: cn(
                'flex',
                'relative',
                'h-full',
                'items-center',
                'cursor-pointer',
                'data-[active=true]:after:content-[\'\']',
                'data-[active=true]:after:absolute',
                'data-[active=true]:after:bottom-0',
                'data-[active=true]:after:left-0',
                'data-[active=true]:after:right-0',
                'data-[active=true]:after:h-[4px]',
                'data-[active=true]:after:rounded-[4px]',
                'data-[active=true]:after:bg-primary'),
        }}>
            <NavbarContent>
                <NavbarMenuToggle
                    aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
                    className='sm:hidden'
                />
                <NavbarBrand>
                    <p className='font-bold text-inherit text-xl'>Jaipuria Quiz</p>
                </NavbarBrand>
            </NavbarContent>


            <NavbarContent justify='center' className='hidden sm:flex'>
                <NavbarItem isActive={location.pathname === '/'} onClick={() => navigate('/')} >
                    Home
                </NavbarItem>
                <NavbarItem isActive={location.pathname === '/quizzes'} onClick={() => navigate('/quizzes')} >
                    Quizzes
                </NavbarItem>
                {session?.user?.role === 'admin' &&
                    <>
                        <NavbarItem isActive={location.pathname.match('\\/admin') && !location.pathname.match('\\/admin/realtime')} onClick={() => navigate('/admin/dashboard')} >
                            Dashboard
                        </NavbarItem>
                        <NavbarItem isActive={location.pathname.match('\\/admin/realtime')} onClick={() => navigate('/admin/realtime')} >
                            Realtime
                        </NavbarItem>
                    </>
                }
            </NavbarContent>
            {session?.user ? (
                <NavbarContent justify='end'>
                    <Dropdown placement='bottom' >
                        <DropdownTrigger>
                            <Avatar
                                size='lg'
                                color='primary'
                                as='button'
                                className='transition-transform'
                                src={session?.user?.user_metadata?.avatar_url || 'https://i.imgur.com/mCHMpLT.png'}
                            />
                        </DropdownTrigger>
                        <DropdownMenu aria-label='Profile Actions' variant='flat' onAction={(key) => {
                            if (key === 'logout') {
                                supabase.auth.signOut();
                            } else if (key === 'profile') {
                                navigate('/profile');
                            } else if (key === 'settings') {
                                navigate('/settings');
                            }
                        }}>
                            <DropdownItem key='profile' className='h-14 gap-2'>
                                <p className='font-semibold'>Signed in as</p>
                                <p className='font-semibold'>{session.user.email}</p>
                            </DropdownItem>
                            <DropdownItem key='settings'>
                                My Settings
                            </DropdownItem>
                            <DropdownItem key='help'>
                                Help & Feedback
                            </DropdownItem>
                            <DropdownItem key='logout' color='danger' className='text-danger'>
                                Log Out
                            </DropdownItem>
                        </DropdownMenu>
                    </Dropdown>
                </NavbarContent>
            ) : (
                <NavbarContent justify='end'>
                    <NavbarItem color='foreground'>
                        <Button color='primary' variant='flat' onPress={() => navigate('/login')}>Login</Button>
                    </NavbarItem>
                </NavbarContent>
            )
            }
            <NavbarMenu>
                <NavbarMenuItem>
                    <Link color={location.pathname === '/' ? 'primary' : 'foreground'} className='w-full' size='lg' onPress={() => navigate('/')}>
                        Home
                    </Link>
                </NavbarMenuItem>
                <NavbarMenuItem>
                    <Link color={location.pathname === '/quizzes' ? 'primary' : 'foreground'} className='w-full' size='lg' onPress={() => navigate('/quizzes')}>
                        quizzes
                    </Link>
                </NavbarMenuItem>
                {session?.user?.role === 'admin' &&
                    <>
                        <NavbarMenuItem>
                            <Link color='foreground' className='w-full' size='lg' onClick={() => navigate('/admin/dashboard')}>
                                Dashboard
                            </Link>
                        </NavbarMenuItem>
                        <NavbarMenuItem>
                            <Link color='foreground' className='w-full' size='lg' onClick={() => navigate('/admin/realtime')}>
                                Realtime
                            </Link>
                        </NavbarMenuItem>
                    </>
                }
            </NavbarMenu>
        </Navbar>
    );
}