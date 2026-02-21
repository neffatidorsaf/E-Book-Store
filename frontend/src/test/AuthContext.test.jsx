import { render, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { expect, vi, describe, it, beforeEach } from 'vitest';

// --- NOM DE LA CLASSE TESTÉE : AuthContext / AuthProvider ---

// --- DÉPENDANCES MOCKÉES ---
vi.mock('jwt-decode', () => ({
    jwtDecode: vi.fn()
}));

// Mock global localStorage
const localStorageMock = (() => {
    let store = {};
    return {
        getItem: vi.fn((key) => store[key] || null),
        setItem: vi.fn((key, value) => { store[key] = value.toString(); }),
        removeItem: vi.fn((key) => { delete store[key]; }),
        clear: vi.fn(() => { store = {}; })
    };
})();
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// Petit composant de test pour consommer le context
const TestComponent = () => {
    const { user, login, logout, isAdmin } = useAuth();
    return (
        <div>
            <div data-testid="user">{user ? user.email : 'no-user'}</div>
            <div data-testid="role">{isAdmin ? 'admin' : 'user'}</div>
            <button onClick={() => login('fake-token')} data-testid="login-btn">Login</button>
            <button onClick={logout} data-testid="logout-btn">Logout</button>
        </div>
    );
};

describe('AuthContext Unit Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        localStorageMock.clear();
    });

    it('vérifie l’état initial (aucun utilisateur)', () => {
        const { getByTestId } = render(
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        );
        // Vérifie que l'état initial est "no-user"
        expect(getByTestId('user').textContent).toBe('no-user');
    });

    it('vérifie l’action de login et le comportement attendu', async () => {
        const { jwtDecode } = await import('jwt-decode');
        jwtDecode.mockReturnValue({
            sub: '123',
            email: 'test@example.com',
            role: 'User',
            exp: (Date.now() / 1000) + 3600
        });

        const { getByTestId } = render(
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        );

        await act(async () => {
            getByTestId('login-btn').click();
        });

        // Vérifie que localStorage a stocké le token
        expect(localStorageMock.setItem).toHaveBeenCalledWith('token', 'fake-token');
        // Vérifie que l'utilisateur est maintenant connecté
        expect(getByTestId('user').textContent).toBe('test@example.com');
        expect(getByTestId('role').textContent).toBe('user');
    });

    it('vérifie le comportement du logout', async () => {
        const { jwtDecode } = await import('jwt-decode');
        jwtDecode.mockReturnValue({ sub: '123', email: 'test@example.com', role: 'Admin' });

        // Simuler un token déjà présent
        localStorageMock.getItem.mockReturnValue('existing-token');

        const { getByTestId } = render(
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        );

        await act(async () => {
            getByTestId('logout-btn').click();
        });

        // Vérifie que le token est supprimé
        expect(localStorageMock.removeItem).toHaveBeenCalledWith('token');
        // Vérifie que l'utilisateur est null
        expect(getByTestId('user').textContent).toBe('no-user');
    });
});
