'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { getPrimaryGroup, getRouteForGroup, userHasAllowedGroup } from '@/shared/auth/groups';

const PrivateRoute = ({ children = [], allowedGroups = [] }) => {
    const { user, isAuthenticated, isLoadingAuth, refreshAuth } = useAuth();
    const router = useRouter();
    const [hasCheckedCredentials, setHasCheckedCredentials] = useState(false);
    const canAccess = userHasAllowedGroup(user, allowedGroups);
    const isCheckingAccess = isLoadingAuth || !hasCheckedCredentials;

    useEffect(() => {
        let active = true;

        refreshAuth().finally(() => {
            if (active) {
                setHasCheckedCredentials(true);
            }
        });

        return () => {
            active = false;
        };
    }, [refreshAuth]);

    useEffect(() => {
        if (isCheckingAccess) {
            return;
        }

        if (!isAuthenticated) {
            router.replace('/login');
            return;
        }

        if (!canAccess) {
            const fallbackRoute = getRouteForGroup(getPrimaryGroup(user)) || '/login';
            router.replace(fallbackRoute);
        }
    }, [canAccess, isAuthenticated, isCheckingAccess, router, user]);

    if (isCheckingAccess || !isAuthenticated || !canAccess) {
        return null;
    }

    return children;
};

export default PrivateRoute;
