const storageKey = 'antique-coffee-demo-cart';
const cart = JSON.parse(sessionStorage.getItem(storageKey) || '{}');
for (const form of document.querySelectorAll('form:has([name=product_id])')) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    const {product_id, product_name, product_price} = form.elements;
    const item = cart[product_id.value] ||= {name: product_name.value, price: Number(product_price.value), quantity: 0};
    item.quantity++;
    sessionStorage.setItem(storageKey, JSON.stringify(cart));
    form.querySelector('button').textContent = 'Added · ' + item.quantity + ' in cart';
  });
}
const summary = document.querySelector('.order-summary');
if (summary && Object.keys(cart).length) {
  const list = summary.querySelector('.text-center');
  list.replaceChildren();
  let total = 0;
  for (const item of Object.values(cart)) {
    const line = document.createElement('span');
    line.style.display = 'block';
    line.textContent = item.name + ' × ' + item.quantity + ' — ₱' + item.quantity * item.price;
    list.append(line);
    total += item.price * item.quantity;
  }
  summary.querySelector('.order-total').textContent = 'Total: ₱' + total;
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'btn btn-light';
  clear.textContent = 'Clear demo cart';
  clear.onclick = () => { sessionStorage.removeItem(storageKey); location.reload(); };
  summary.append(clear);
}
