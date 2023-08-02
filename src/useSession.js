import { SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useState, useMemo } from 'react'

/**
 * 
 * @param {SupabaseClient} supabase 
 */
export default function useSession(supabase) {
    const [session, setSession] = useState(null);
    const [user, setUser] = useState(null);

    useEffect(() => {
        const { data: authListener } = supabase.auth.onAuthStateChange(
            (event, session) => {
                setSession(session);
                setUser(session?.user ?? null);
            }
        );

        (async () => {
            const supabaseSession = await supabase.auth.getSession();
            setSession(supabaseSession.data.session);
            setUser(supabaseSession?.data?.session?.user);
        })();

        return () => {
            authListener.subscription.unsubscribe();
        };
    }, [supabase]);

    return { session, user, fetchSession: useMemo(() => supabase.auth.getSession.bind(supabase.auth), [supabase.auth]) };
}