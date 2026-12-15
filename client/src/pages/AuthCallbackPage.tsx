import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

export default function AuthCallbackPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { setUser } = useAuth();

  useEffect(() => {
    let active = true;

    const completeLogin = (sessionUser: NonNullable<Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session']>['user'], isReset: boolean) => {
      if (!active) return;
      setUser(sessionUser);
      if (isReset) {
        toast({
          title: 'Verified',
          description: 'Please enter your new password.',
        });
        setLocation('/reset-password');
      } else {
        toast({
          title: 'Email verified!',
          description: 'Your account is confirmed and you are now logged in.',
        });
        setLocation('/products');
      }
    };

    const handleAuthCallback = async () => {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const isReset =
          searchParams.get('reset') === 'true' ||
          searchParams.get('type') === 'recovery' ||
          hashParams.get('type') === 'recovery';

        const authError =
          searchParams.get('error_description') ||
          hashParams.get('error_description') ||
          searchParams.get('error') ||
          hashParams.get('error');
        if (authError) {
          throw new Error(authError);
        }

        const code = searchParams.get('code');
        if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          if (data.session?.user) {
            completeLogin(data.session.user, isReset);
            return;
          }
        }

        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          throw error;
        }

        if (session?.user) {
          completeLogin(session.user, isReset);
          return;
        }

        // Fallback: wait briefly for Supabase client to parse hash fragments
        const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          if (nextSession?.user) {
            authListener.subscription.unsubscribe();
            completeLogin(nextSession.user, isReset);
          }
        });

        setTimeout(async () => {
          authListener.subscription.unsubscribe();
          if (!active) return;
          const retry = await supabase.auth.getSession();
          if (retry.data.session?.user) {
            completeLogin(retry.data.session.user, isReset);
          } else {
            toast({
              title: 'Verification complete',
              description: 'Please log in with your email and password.',
            });
            setLocation('/login');
          }
        }, 2500);
      } catch (error: any) {
        if (!active) return;
        console.error('Auth callback error:', error);
        toast({
          title: 'Authentication failed',
          description: error.message || 'Please try logging in again',
          variant: 'destructive',
        });
        setLocation('/login');
      }
    };

    handleAuthCallback();
    return () => {
      active = false;
    };
  }, [setLocation, toast, setUser]);

  return (
    <div className="container flex items-center justify-center min-h-screen">
      <div className="text-center">
        <h1 className="mb-4 text-3xl">Completing authentication...</h1>
        <p className="text-muted-foreground dark:text-gray-400">Please wait while we verify your account.</p>
      </div>
    </div>
  );
}
