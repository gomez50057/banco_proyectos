'use client';
import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCsrfToken, getCurrentUser } from '@/shared/api/authApi';
import { getPrimaryGroup } from '@/shared/auth/groups';
import { readStorageValue, removeStorageValue, writeStorageValue } from '@/shared/storage/browserStorage';

const AuthContext = createContext();
const AUTH_USER_STORAGE_KEY = 'authUserSnapshot';
const LEGACY_AUTH_GROUP_STORAGE_KEY = 'authUserGroup';
const AUTH_REFRESH_INTERVAL_MS = 30 * 60 * 1000;

const normalizeUsername = (user) => String(user?.username || '').trim();

export const hasValidUsername = (user) => {
    const username = normalizeUsername(user);
    return Boolean(username) && username !== 'AnonymousUser';
};

const getStoredUser = () => {
    const storedUser = readStorageValue(AUTH_USER_STORAGE_KEY, null);
    return storedUser && typeof storedUser === 'object' ? storedUser : null;
};

const isSameUser = (firstUser, secondUser) => {
    const firstUsername = normalizeUsername(firstUser);
    const secondUsername = normalizeUsername(secondUser);
    return Boolean(firstUsername && secondUsername && firstUsername === secondUsername);
};

const getTrustedStoredGroup = (currentUser) => {
    const storedUser = getStoredUser();

    if (!isSameUser(currentUser, storedUser)) {
        return '';
    }

    return getPrimaryGroup(storedUser);
};

const withResolvedGroup = (currentUser, fallbackUser = null) => {
    const nextUser = {
        ...(fallbackUser && isSameUser(currentUser, fallbackUser) ? fallbackUser : {}),
        ...(currentUser || {}),
    };

    const currentGroup = getPrimaryGroup(nextUser);
    if (currentGroup) {
        return nextUser;
    }

    const fallbackGroup = isSameUser(currentUser, fallbackUser) ? getPrimaryGroup(fallbackUser) : '';
    const storedGroup = getTrustedStoredGroup(currentUser);
    const resolvedGroup = fallbackGroup || storedGroup;

    return resolvedGroup ? { ...nextUser, groups: [resolvedGroup] } : nextUser;
};

const persistSessionUser = (nextUser) => {
    removeStorageValue(LEGACY_AUTH_GROUP_STORAGE_KEY);
    writeStorageValue(AUTH_USER_STORAGE_KEY, nextUser);
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoadingAuth, setIsLoadingAuth] = useState(true);
    const refreshIdRef = useRef(0);

    const refreshAuth = useCallback(async (fallbackUser = null, options = {}) => {
        const refreshId = refreshIdRef.current + 1;
        refreshIdRef.current = refreshId;
        const shouldSetLoading = options?.setLoading !== false;
        const isLatestRefresh = () => refreshIdRef.current === refreshId;

        if (shouldSetLoading) {
            setIsLoadingAuth(true);
        }

        try {
            const response = await getCurrentUser();
            const hasInvalidStatus = response.data?.status && response.data.status !== 'ok';

            if (hasInvalidStatus) {
                throw new Error('Current user session is not active');
            }

            const currentUser = response.data || {};

            if (!hasValidUsername(currentUser)) {
                throw new Error('Current user session has no valid username');
            }

            const nextUser = withResolvedGroup(currentUser, fallbackUser);
            if (isLatestRefresh()) {
                persistSessionUser(nextUser);
                setUser(nextUser);
                setIsAuthenticated(true);
            }
            return nextUser;
        } catch (error) {
            if (isLatestRefresh()) {
                removeStorageValue(LEGACY_AUTH_GROUP_STORAGE_KEY);
                removeStorageValue(AUTH_USER_STORAGE_KEY);
                setUser(null);
                setIsAuthenticated(false);
            }
            return null;
        } finally {
            if (shouldSetLoading) {
                setIsLoadingAuth(false);
            }
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            refreshAuth();
        }, 0);

        return () => window.clearTimeout(timer);
    }, [refreshAuth]);

    useEffect(() => {
        const interval = window.setInterval(() => {
            refreshAuth(null, { setLoading: false });
            getCsrfToken().catch(() => {});
        }, AUTH_REFRESH_INTERVAL_MS);

        return () => window.clearInterval(interval);
    }, [refreshAuth]);

    const contextValue = useMemo(() => ({
        user,
        isAuthenticated,
        isLoadingAuth,
        refreshAuth,
    }), [isAuthenticated, isLoadingAuth, refreshAuth, user]);

    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
