import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  BOOTSTRAP_SUPER_ADMIN_EMAIL,
  logOut,
  signInWithGoogle,
  testConnection,
} from '../lib/firebase';
import {
  DEFAULT_ADVERTISING_PACKAGES,
  DEFAULT_SITE_CONTENT,
  INITIAL_SAMPLE_PROPERTIES,
} from '../data/seedData';
import {
  fetchAdvertisingPackages,
  fetchNotifications,
  fetchPublicProperties,
  fetchSiteContent,
  syncUserProfile,
  updateUserProfile,
} from '../services/firestoreService';
import type {
  AdvertisingPackage,
  NotificationItem,
  Property,
  PropertyFilterState,
  SiteContentData,
  UserProfile,
} from '../types/realEstate';
import { DEFAULT_FILTERS } from '../utils/propertyFilters';
import { isValidFirestoreId } from '../utils/validation';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  currentPath: string;
  navigate: (path: string) => void;
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  isStaff: boolean;
  isSuperAdmin: boolean;
  signIn: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  properties: Property[];
  catalogFromDb: boolean;
  loadingCatalog: boolean;
  refreshCatalog: () => Promise<void>;
  packages: AdvertisingPackage[];
  siteContent: SiteContentData;
  refreshSiteData: () => Promise<void>;
  wishlistIds: string[];
  toggleWishlist: (propertyId: string) => Promise<void>;
  filters: PropertyFilterState;
  setFilters: React.Dispatch<React.SetStateAction<PropertyFilterState>>;
  notifications: NotificationItem[];
  refreshNotifications: () => Promise<void>;
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  searchOverlayOpen: boolean;
  setSearchOverlayOpen: (open: boolean) => void;
  filterBarOpen: boolean;
  setFilterBarOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const AppContext = createContext<AppContextValue | null>(null);

const GUEST_WISHLIST_KEY = 'taqwa_guest_wishlist_v1';

function getInitialAppPath(): string {
  if (typeof window === 'undefined') return '/';
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    return window.location.hash.slice(1);
  }
  let p = window.location.pathname;
  if (window.location.hostname.endsWith('github.io')) {
    p = p.replace(/^\/[^/]+/, '');
    if (!p || p === '') p = '/';
  }
  return p + window.location.search;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPath, setCurrentPath] = useState<string>(() => getInitialAppPath());

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [properties, setProperties] = useState<Property[]>(INITIAL_SAMPLE_PROPERTIES);
  const [catalogFromDb, setCatalogFromDb] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [packages, setPackages] = useState<AdvertisingPackage[]>(DEFAULT_ADVERTISING_PACKAGES);
  const [siteContent, setSiteContent] = useState<SiteContentData>(DEFAULT_SITE_CONTENT);

  const [guestWishlist, setGuestWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => isValidFirestoreId(id)).slice(0, 50)
        : [];
    } catch {
      return [];
    }
  });

  const [filters, setFilters] = useState<PropertyFilterState>(DEFAULT_FILTERS);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [filterBarOpen, setFilterBarOpen] = useState(false);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((path: string) => {
    if (typeof window !== 'undefined') {
      if (window.location.hostname.endsWith('github.io')) {
        window.location.hash = path;
        setCurrentPath(path);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      window.history.pushState({}, '', path);
      setCurrentPath(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onRoute = () => {
      setCurrentPath(getInitialAppPath());
    };
    window.addEventListener('popstate', onRoute);
    window.addEventListener('hashchange', onRoute);
    return () => {
      window.removeEventListener('popstate', onRoute);
      window.removeEventListener('hashchange', onRoute);
    };
  }, []);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const res = await fetchPublicProperties();
      setProperties(res.items);
      setCatalogFromDb(res.fromDatabase);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const refreshSiteData = useCallback(async () => {
    const [pkgs, content] = await Promise.all([
      fetchAdvertisingPackages(),
      fetchSiteContent(),
    ]);
    setPackages(pkgs);
    setSiteContent(content);
  }, []);

  const loadProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setUserProfile(null);
      setNotifications([]);
      return;
    }
    try {
      const profile = await syncUserProfile({
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || 'Member',
        photoUrl: user.photoURL || undefined,
      });
      setUserProfile(profile);
      const userNotifs = await fetchNotifications(user.uid);
      setNotifications(userNotifs);
    } catch (err) {
      console.error('Failed to sync profile:', err);
    }
  }, []);

  useEffect(() => {
    testConnection();
    refreshCatalog();
    refreshSiteData();

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await loadProfile(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, [loadProfile, refreshCatalog, refreshSiteData]);

  const refreshProfile = useCallback(async () => {
    await loadProfile(auth.currentUser);
  }, [loadProfile]);

  const refreshNotifications = useCallback(async () => {
    if (!auth.currentUser) return;
    const list = await fetchNotifications(auth.currentUser.uid);
    setNotifications(list);
  }, []);

  const signIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      pushToast('Signed in to Taqwa Realtor Ltd.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        pushToast('Unable to complete sign-in. Please try again.', 'error');
      }
    }
  }, [pushToast]);

  const signOutUser = useCallback(async () => {
    await logOut();
    setUserProfile(null);
    pushToast('Signed out.', 'info');
  }, [pushToast]);

  const wishlistIds = userProfile ? userProfile.wishlist : guestWishlist;

  const toggleWishlist = useCallback(
    async (propertyId: string) => {
      if (!isValidFirestoreId(propertyId)) return;
      const exists = wishlistIds.includes(propertyId);
      const next = exists
        ? wishlistIds.filter((id) => id !== propertyId)
        : [...wishlistIds, propertyId].slice(0, 50);

      if (userProfile) {
        setUserProfile({ ...userProfile, wishlist: next });
        try {
          await updateUserProfile(userProfile.uid, { wishlist: next });
          pushToast(
            exists ? 'Removed from saved properties.' : 'Saved to your property wishlist.',
            'success',
          );
        } catch {
          setUserProfile(userProfile);
          pushToast('Could not update wishlist.', 'error');
        }
      } else {
        setGuestWishlist(next);
        try {
          localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        pushToast(
          exists ? 'Removed from saved properties.' : 'Saved to your wishlist.',
          'success',
        );
      }
    },
    [wishlistIds, userProfile, pushToast],
  );

  const isSuperAdmin = Boolean(
    userProfile?.role === 'Super Admin' ||
      (firebaseUser?.email?.toLowerCase() === BOOTSTRAP_SUPER_ADMIN_EMAIL.toLowerCase() &&
        firebaseUser?.emailVerified),
  );

  const isStaff = Boolean(
    isSuperAdmin ||
      (userProfile?.role &&
        ['Super Admin', 'Property Manager', 'Content Manager', 'Agent'].includes(userProfile.role)),
  );

  return (
    <AppContext.Provider
      value={{
        currentPath,
        navigate,
        authReady,
        firebaseUser,
        userProfile,
        isStaff,
        isSuperAdmin,
        signIn,
        signOutUser,
        refreshProfile,
        properties,
        catalogFromDb,
        loadingCatalog,
        refreshCatalog,
        packages,
        siteContent,
        refreshSiteData,
        wishlistIds,
        toggleWishlist,
        filters,
        setFilters,
        notifications,
        refreshNotifications,
        toasts,
        pushToast,
        dismissToast,
        searchOverlayOpen,
        setSearchOverlayOpen,
        filterBarOpen,
        setFilterBarOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
