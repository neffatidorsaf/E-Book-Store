import { render, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { CartProvider, useCart } from '../context/CartContext';
import CartService from '../services/cartService';
import { jwtDecode } from 'jwt-decode';
import { expect, vi, describe, it, beforeEach } from 'vitest';

// --- NOM DES SYSTÈMES TESTÉS : AuthContext + CartContext (Intégration) ---

// --- DÉPENDANCES MOCKÉES ---
vi.mock('jwt-decode', () => ({ jwtDecode: vi.fn() }));
vi.mock('../services/cartService', () => ({
    default: {
        getCart: vi.fn(),
        getCartItemCount: vi.fn(),
        addItem: vi.fn()
    }
}));

const IntegrationApp = () => {
    const { login, user } = useAuth();
    const { addToCart, itemCount } = useCart();

    return (
        <div>
            <div data-testid="user-email">{user?.email || 'guest'}</div>
            <div data-testid="cart-count">{itemCount}</div>
            <button onClick={() => login('token123')} data-testid="login-btn">Login</button>
            <button onClick={() => addToCart(99)} data-testid="add-btn">Add Book</button>
        </div>
    );
};

describe('Integration Test: Auth + Cart', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        localStorage.clear();
    });

    it('vérifie qu’un utilisateur authentifié peut ajouter un ebook au panier', async () => {
        // 1. Mock de décodage du token
        jwtDecode.mockReturnValue({ sub: 'user1', email: 'user@test.com', role: 'User', exp: Date.now() + 1000 });

        // 2. Mock du service Panier
        CartService.addItem.mockResolvedValue(true);
        CartService.getCartItemCount.mockResolvedValue(1);
        CartService.getCart.mockResolvedValue({ items: [{ id: 99 }] });

        const { getByTestId } = render(
            <AuthProvider>
                <CartProvider>
                    <IntegrationApp />
                </CartProvider>
            </AuthProvider>
        );

        // -- ACTION 1 : Connexion --
        await act(async () => {
            getByTestId('login-btn').click();
        });
        expect(getByTestId('user-email').textContent).toBe('user@test.com');

        // -- ACTION 2 : Ajout au panier --
        await act(async () => {
            getByTestId('add-btn').click();
        });

        // -- VÉRIFICATION FINALE --
        expect(CartService.addItem).toHaveBeenCalledWith(99, 1);
        expect(getByTestId('cart-count').textContent).toBe('1');
    });
});
