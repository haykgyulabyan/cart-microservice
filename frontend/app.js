const API_BASE = 'http://localhost:3000/api/carts';

let currentCartId = null;

// Utility functions
function showMessage(message, type = 'success') {
    const messagesDiv = document.getElementById('messages');
    const messageEl = document.createElement('div');
    messageEl.className = type;
    messageEl.textContent = message;
    messagesDiv.appendChild(messageEl);
    
    setTimeout(() => {
        messageEl.remove();
    }, 5000);
}

function clearMessages() {
    document.getElementById('messages').innerHTML = '';
}

// Cart Management
async function createCart() {
    clearMessages();
    try {
        const userId = document.getElementById('userId').value || undefined;
        const response = await fetch(API_BASE, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId })
        });

        if (!response.ok) throw new Error('Failed to create cart');

        const cart = await response.json();
        currentCartId = cart.id;
        updateCartInfo(cart);
        showMessage('Cart created successfully!', 'success');
        loadCartItems(cart);
        loadQuote(cart);
    } catch (error) {
        showMessage('Error creating cart: ' + error.message, 'error');
    }
}

async function loadCart() {
    clearMessages();
    const userId = document.getElementById('userId').value;
    
    if (!userId) {
        showMessage('Please enter a User ID', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/user/${userId}`);
        
        if (!response.ok) {
            if (response.status === 404) {
                showMessage('No cart found for this user. Create a new one.', 'error');
                return;
            }
            throw new Error('Failed to load cart');
        }

        const cart = await response.json();
        currentCartId = cart.id;
        updateCartInfo(cart);
        showMessage('Cart loaded successfully!', 'success');
        loadCartItems(cart);
        loadQuote(cart);
    } catch (error) {
        showMessage('Error loading cart: ' + error.message, 'error');
    }
}

function updateCartInfo(cart) {
    document.getElementById('cartId').textContent = cart.id;
    document.getElementById('cartCreated').textContent = new Date(cart.createdAt).toLocaleString();
    document.getElementById('cartInfo').style.display = 'block';
}

// Items
async function addItem() {
    if (!currentCartId) {
        showMessage('Please create or load a cart first', 'error');
        return;
    }

    clearMessages();
    const item = {
        productId: document.getElementById('productId').value,
        sku: document.getElementById('sku').value,
        name: document.getElementById('productName').value,
        unitPrice: parseFloat(document.getElementById('unitPrice').value),
        currency: 'USD',
        quantity: parseInt(document.getElementById('quantity').value) || 1
    };

    if (!item.productId || !item.sku || !item.name || !item.unitPrice) {
        showMessage('Please fill in all required fields', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/${currentCartId}/items`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item)
        });

        if (!response.ok) throw new Error('Failed to add item');

        const cart = await response.json();
        showMessage('Item added successfully!', 'success');
        loadCartItems(cart);
        loadQuote(cart);
        
        // Clear form
        document.getElementById('productId').value = '';
        document.getElementById('sku').value = '';
        document.getElementById('productName').value = '';
        document.getElementById('unitPrice').value = '';
        document.getElementById('quantity').value = '1';
    } catch (error) {
        showMessage('Error adding item: ' + error.message, 'error');
    }
}

async function updateItemQuantity(productId, sku, newQuantity) {
    if (!currentCartId) return;

    try {
        const response = await fetch(`${API_BASE}/${currentCartId}/items/${productId}/${sku}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quantity: newQuantity })
        });

        if (!response.ok) throw new Error('Failed to update quantity');

        const cart = await response.json();
        loadCartItems(cart);
        loadQuote(cart);
    } catch (error) {
        showMessage('Error updating quantity: ' + error.message, 'error');
    }
}

async function removeItem(productId, sku) {
    if (!currentCartId) return;

    try {
        const response = await fetch(`${API_BASE}/${currentCartId}/items/${productId}/${sku}`, {
            method: 'DELETE'
        });

        if (!response.ok) throw new Error('Failed to remove item');

        const cart = await response.json();
        showMessage('Item removed', 'success');
        loadCartItems(cart);
        loadQuote(cart);
    } catch (error) {
        showMessage('Error removing item: ' + error.message, 'error');
    }
}

function loadCartItems(cart) {
    const itemsList = document.getElementById('itemsList');
    
    if (!cart.items || cart.items.length === 0) {
        itemsList.innerHTML = '<p style="color: #999; text-align: center; padding: 20px;">Cart is empty</p>';
        return;
    }

    itemsList.innerHTML = '<ul class="items-list"></ul>';
    const ul = itemsList.querySelector('ul');

    cart.items.forEach(item => {
        const li = document.createElement('li');
        li.className = 'item';
        li.innerHTML = `
            <div class="item-info">
                <div class="item-name">${item.name}</div>
                <div class="item-details">
                    Product ID: ${item.productId} | SKU: ${item.sku} | 
                    Price: $${item.unitPrice.toFixed(2)} | 
                    Quantity: ${item.quantity} | 
                    Total: $${(item.unitPrice * item.quantity).toFixed(2)}
                </div>
            </div>
            <div class="item-actions">
                <input type="number" class="quantity-input" value="${item.quantity}" 
                       min="1" onchange="updateItemQuantity('${item.productId}', '${item.sku}', this.value)">
                <button onclick="removeItem('${item.productId}', '${item.sku}')" class="danger">Remove</button>
            </div>
        `;
        ul.appendChild(li);
    });
}

// Shipping
async function updateShipping() {
    if (!currentCartId) {
        showMessage('Please create or load a cart first', 'error');
        return;
    }

    clearMessages();
    const estimation = {
        country: document.getElementById('shippingCountry').value,
        region: document.getElementById('shippingRegion').value || undefined,
        postalCode: document.getElementById('shippingPostal').value || undefined
    };

    try {
        const response = await fetch(`${API_BASE}/${currentCartId}/shipping`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(estimation)
        });

        if (!response.ok) throw new Error('Failed to update shipping');

        const cart = await response.json();
        showMessage('Shipping updated!', 'success');
        loadQuote(cart);
    } catch (error) {
        showMessage('Error updating shipping: ' + error.message, 'error');
    }
}

// Promotions
async function applyPromotion() {
    if (!currentCartId) {
        showMessage('Please create or load a cart first', 'error');
        return;
    }

    clearMessages();
    const discountType = document.getElementById('discountType').value;
    const discountValue = parseFloat(document.getElementById('discountValue').value);
    const promoCode = document.getElementById('promoCode').value;

    if (!discountValue) {
        showMessage('Please enter a discount value', 'error');
        return;
    }

    const promotion = {
        promotionId: `promo-${Date.now()}`,
        code: promoCode || undefined,
        name: promoCode ? `Promo: ${promoCode}` : 'Special Discount',
        discountAmount: discountValue,
        discountType: discountType,
        description: `${discountType === 'percentage' ? discountValue + '%' : '$' + discountValue} discount`
    };

    try {
        const response = await fetch(`${API_BASE}/${currentCartId}/promotions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(promotion)
        });

        if (!response.ok) throw new Error('Failed to apply promotion');

        const cart = await response.json();
        showMessage('Promotion applied!', 'success');
        loadQuote(cart);
    } catch (error) {
        showMessage('Error applying promotion: ' + error.message, 'error');
    }
}

async function repriceCart() {
    if (!currentCartId) {
        showMessage('Please create or load a cart first', 'error');
        return;
    }

    clearMessages();
    try {
        const response = await fetch(`${API_BASE}/${currentCartId}/reprice`, {
            method: 'POST'
        });

        if (!response.ok) throw new Error('Failed to reprice cart');

        const cart = await response.json();
        showMessage('Cart repriced!', 'success');
        loadQuote(cart);
    } catch (error) {
        showMessage('Error repricing cart: ' + error.message, 'error');
    }
}

function loadQuote(cart) {
    const quoteSection = document.getElementById('quoteSection');
    const quote = cart.quote;

    if (!quote) {
        quoteSection.innerHTML = '<p style="color: #999;">No quote available</p>';
        return;
    }

    let html = '<div class="quote-section">';
    
    html += '<div class="quote-row">';
    html += `<span>Subtotal:</span><span>$${quote.subtotal.toFixed(2)}</span>`;
    html += '</div>';

    if (quote.discount > 0) {
        html += '<div class="quote-row">';
        html += `<span>Discount:</span><span>-$${quote.discount.toFixed(2)}</span>`;
        html += '</div>';
    }

    html += '<div class="quote-row">';
    html += `<span>Tax:</span><span>$${quote.tax.toFixed(2)}</span>`;
    html += '</div>';

    html += '<div class="quote-row">';
    html += `<span>Shipping:</span><span>$${quote.shipping.toFixed(2)}</span>`;
    html += '</div>';

    html += '<div class="quote-row total">';
    html += `<span>Total:</span><span>$${quote.total.toFixed(2)} ${quote.currency}</span>`;
    html += '</div>';

    if (quote.appliedPromotions && quote.appliedPromotions.length > 0) {
        html += '<div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid rgba(255,255,255,0.2);">';
        html += '<strong>Applied Promotions:</strong><br>';
        quote.appliedPromotions.forEach(promo => {
            html += `<span class="promotion">${promo.name} (${promo.description || ''})</span>`;
        });
        html += '</div>';
    }

    html += '</div>';

    quoteSection.innerHTML = html;
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('Cart Microservice Test Frontend loaded');
    console.log('Make sure the backend is running on http://localhost:3000');
});
