import { render, act } from '@testing-library/react';
import { CartProvider, useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import CartService from '../services/cartService';
import { expect, vi, describe, it, beforeEach } from 'vitest';

// --- NOM DE LA CLASSE TESTÉE : CartContext / CartProvider ---

// --- DÉPENDANCES MOCKÉES ---
vi.mock('../services/cartService', () => ({
    default: {
        getCart: vi.fn(),
        getCartItemCount: vi.fn(),
        addItem: vi.fn(),
        removeItem: vi.fn()
    }
}));

vi.mock('../context/AuthContext', () => ({
    useAuth: vi.fn()
}));

const TestCartComponent = () => {
    const { cart, itemCount, addToCart } = useCart();
    return (
        <div>
            <div data-testid="count">{itemCount}</div>
            <div data-testid="cart-exists">{cart ? 'yes' : 'no'}</div>
            <button onClick={() => addToCart(1, 1)} data-testid="add-btn">Add Item</button>
        </div>
    );
};

describe('CartContext Unit Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('vérifie l’état initial (panier vide si non connecté)', () => {
        // Mock de useAuth pour simuler un utilisateur non connecté
        useAuth.mockReturnValue({ user: null });

        const { getByTestId } = render(
            <CartProvider>
                <TestCartComponent />
            </CartProvider>
        );

        expect(getByTestId('count').textContent).toBe('0');
        expect(getByTestId('cart-exists').textContent).toBe('no');
    });

    it('vérifie l’ajout au panier pour un utilisateur connecté', async () => {
        // Mock de useAuth pour simuler un utilisateur connecté
        useAuth.mockReturnValue({ user: { id: 1 } });

        // Configuration des mocks de service
        CartService.addItem.mockResolvedValue(true);
        CartService.getCart.mockResolvedValue({ items: [{ id: 1, title: 'Ebook' }] });
        CartService.getCartItemCount.mockResolvedValue(1);

        const { getByTestId } = render(
            <CartProvider>
                <TestCartComponent />
            </CartProvider>
        );

        // Action principale : Ajout au panier
        await act(async () => {
            getByTestId('add-btn').click();
        });

        // Comportement attendu
        expect(CartService.addItem).toHaveBeenCalledWith(1, 1);
        expect(getByTestId('count').textContent).toBe('1');
        expect(getByTestId('cart-exists').textContent).toBe('yes');
    });
});
