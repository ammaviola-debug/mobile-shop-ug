const exchangeRates = { UGX: 1, KES: 0.037, USD: 0.00027 };
const currencySymbols = { UGX: 'UGX', KES: 'KES', USD: '$' };

function formatPrice(amountInUGX, currency = 'UGX') {
  const converted = amountInUGX * exchangeRates[currency];
  if (currency === 'USD') return '$' + converted.toFixed(2);
  return currencySymbols[currency] + ' ' + Math.round(converted).toLocaleString();
}

function changeCurrency(currency) {
  localStorage.setItem('currency', currency);
  document.querySelectorAll('[data-price]').forEach(el => {
    el.textContent = formatPrice(parseInt(el.getAttribute('data-price')), currency);
  });
}

function addToCart(productId) {
  fetch('/cart/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId, qty: 1 })
  }).then(r => r.json()).then(data => {
    if (data.success) {
      const badge = document.querySelector('.cart-badge');
      if (badge) badge.textContent = data.cartCount;
      else {
        const btn = document.querySelector('.cart-btn');
        if (btn) {
          const s = document.createElement('span');
          s.className = 'cart-badge';
          s.textContent = data.cartCount;
          btn.appendChild(s);
        }
      }
      alert('Added to cart!');
    }
  }).catch(() => alert('Could not add to cart'));
}

function removeFromCart(productId) {
  fetch('/cart/remove', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId })
  }).then(() => location.reload());
}

document.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('currency') || 'UGX';
  const select = document.getElementById('currencySelect');
  if (select) { select.value = saved; changeCurrency(saved); }

  document.querySelectorAll('.sidebar-item.has-dropdown').forEach(item => {
    const link = item.querySelector('.sidebar-link');
    if (!link) return;
    link.addEventListener('click', function(e) {
      e.preventDefault();
      document.querySelectorAll('.sidebar-item.has-dropdown.open').forEach(o => {
        if (o !== item) o.classList.remove('open');
      });
      item.classList.toggle('open');
    });
  });
});
