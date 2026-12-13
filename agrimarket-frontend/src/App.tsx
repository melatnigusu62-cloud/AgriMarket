import { useEffect, useState, type FormEvent } from 'react';
import  { api } from './api/client';
import type { AppNotification, Category, Order, OrderStatus, Product, ReportSummary, User, UserRole } from './types/models';

type Tab = 'market' | 'orders' | 'notifications' | 'seller' | 'admin' | 'auth';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [tab, setTab] = useState<Tab>('market');
  const [message, setMessage] = useState('');

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [report, setReport] = useState<ReportSummary | null>(null);

  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [location, setLocation] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [isRegister, setIsRegister] = useState(false);
  const [authForm, setAuthForm] = useState({
    name: '', email: 'dawit.buyer@agrimarket.edu.et', password: 'buyer123',
    phone: '', role: 'BUYER' as UserRole, location: 'Injibara',
  });

  const [orderQty, setOrderQty] = useState<Record<number, number>>({});
  const [orderNotes, setOrderNotes] = useState<Record<number, string>>({});

  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [productForm, setProductForm] = useState({
    productName: '', categoryId: '1', description: '',
    price: '', quantity: '', unit: 'kg', location: 'Injibara Town',
  });
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });

  const loadMarketplace = async () => {
    try {
      const [cats, prods] = await Promise.all([
        api.getCategories(),
        api.getProducts({ q, categoryId, location, maxPrice }),
      ]);
      setCategories(cats);
      setProducts(prods);
    } catch (err) {
      setMessage(`Backend error: ${(err as Error).message}`);
    }
  };

  const loadUserWorkspace = async (currentUser: User | null) => {
    if (!currentUser) return;
    try {
      const [orderData, notifData] = await Promise.all([
        currentUser.role === 'SELLER' ? api.getOrders({ sellerId: currentUser.userId })
        : currentUser.role === 'BUYER' ? api.getOrders({ buyerId: currentUser.userId })
        : api.getOrders({}),
        api.getNotifications(currentUser.userId),
      ]);
      setOrders(orderData);
      setNotifications(notifData);
      if (currentUser.role === 'ADMIN') {
        setUsersList(await api.getUsers());
      }
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  useEffect(() => { loadMarketplace(); }, []);
  useEffect(() => { loadUserWorkspace(user); }, [user]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage('');
    try {
      if (isRegister) {
        const created = await api.register(authForm);
        setUser(created);
        setMessage(`Registered as ${created.name} (${created.role}).`);
      } else {
        const res = await api.login(authForm.email, authForm.password);
        setUser(res.user);
        setMessage(`Signed in as ${res.user.name} (${res.user.role}).`);
      }
      setTab('market');
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const handleSubmitOrder = async (product: Product) => {
    if (!user) { setTab('auth'); setMessage('Please sign in as a Buyer first.'); return; }
    try {
      const res = await api.createOrder({
        buyerId: user.userId,
        productId: product.productId,
        quantity: orderQty[product.productId] || 1,
        notes: orderNotes[product.productId] || '',
      });
      setMessage(`Order #${res.order.orderId} submitted! TCP notified: ${res.tcpNotified ? 'Yes' : 'TCP offline'}.`);
      await loadMarketplace();
      await loadUserWorkspace(user);
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProductForm({ productName: '', categoryId: '1', description: '', price: '', quantity: '', unit: 'kg', location: 'Injibara Town' });
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      if (editingProductId) {
        await api.updateProduct({
          productId: editingProductId,
          categoryId: Number(productForm.categoryId),
          productName: productForm.productName,
          description: productForm.description,
          price: Number(productForm.price),
          quantity: Number(productForm.quantity),
          unit: productForm.unit,
          location: productForm.location,
        });
        setMessage(`Updated "${productForm.productName}" (UDP price alert sent).`);
      } else {
        const created = await api.createProduct({
          sellerId: user.userId,
          categoryId: Number(productForm.categoryId),
          productName: productForm.productName,
          description: productForm.description,
          price: Number(productForm.price),
          quantity: Number(productForm.quantity),
          unit: productForm.unit,
          location: productForm.location,
        });
        setMessage(`Listed "${created.productName}" (UDP alert broadcast sent).`);
      }
      resetProductForm();
      await loadMarketplace();
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const handleEditClick = (p: Product) => {
    setEditingProductId(p.productId);
    setProductForm({
      productName: p.productName,
      categoryId: String(p.categoryId),
      description: p.description || '',
      price: String(p.price),
      quantity: String(p.quantity),
      unit: p.unit,
      location: p.location,
    });
  };

  const handleDeleteProduct = async (productId: number) => {
    try {
      await api.deleteProduct(productId);
      setMessage(`Deleted product #${productId}.`);
      await loadMarketplace();
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    try {
      const res = await api.updateOrderStatus(orderId, status);
      setMessage(`Order #${orderId} → ${status} (TCP notified: ${res.tcpNotified ? 'Yes' : 'Offline'}).`);
      await loadUserWorkspace(user);
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const handleMarkRead = async (notificationId: number) => {
    try {
      await api.markNotificationRead(notificationId);
      await loadUserWorkspace(user);
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const handleToggleUser = async (target: User) => {
    try {
      await api.toggleUserActive(target.userId, !target.active);
      setMessage(`${target.name} is now ${!target.active ? 'Active' : 'Deactivated'}.`);
      await loadUserWorkspace(user);
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const handleLoadReport = async () => {
    try {
      setReport(await api.getReportSummary());
      setMessage('Loaded report via Java RMI.');
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.createCategory(newCategory.name, newCategory.description);
      setNewCategory({ name: '', description: '' });
      await loadMarketplace();
      setMessage('Category added.');
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const sellerProducts = products.filter((p) => p.sellerId === user?.userId);

  return (
    <div>
      <header className="topbar">
        <div>
          <h1>AgriMarket — Injibara University</h1>
        </div>
        <div className="row-actions">
          {user ? (
            <>
              <span className="badge">{user.name} · {user.role}</span>
              <button className="btn secondary" onClick={() => { setUser(null); setOrders([]); setNotifications([]); }}>Sign Out</button>
            </>
          ) : (
            <button className="btn warn" onClick={() => setTab('auth')}>Sign In / Register</button>
          )}
        </div>
      </header>

      <main className="container">
        {message && <div className="alert">{message}</div>}

        <nav className="tabs">
          <button className={`tab ${tab === 'market' ? 'active' : ''}`} onClick={() => setTab('market')}>Marketplace</button>
          {user && <button className={`tab ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>Orders ({orders.length})</button>}
          {user && <button className={`tab ${tab === 'notifications' ? 'active' : ''}`} onClick={() => setTab('notifications')}>Notifications ({unreadCount} unread)</button>}
          {user?.role === 'SELLER' && <button className={`tab ${tab === 'seller' ? 'active' : ''}`} onClick={() => setTab('seller')}>Seller Inventory</button>}
          {user?.role === 'ADMIN' && <button className={`tab ${tab === 'admin' ? 'active' : ''}`} onClick={() => setTab('admin')}>Admin &amp; RMI Reports</button>}
          <button className={`tab ${tab === 'auth' ? 'active' : ''}`} onClick={() => setTab('auth')}>Account</button>
        </nav>

        {tab === 'market' && (
          <>
            <section className="card">
              <div className="filter-bar">
                <input placeholder="Search product..." value={q} onChange={(e) => setQ(e.target.value)} />
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">All Categories</option>
                  {categories.map((c) => <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}
                </select>
                <input placeholder="Location (e.g. Injibara)" value={location} onChange={(e) => setLocation(e.target.value)} />
                <input type="number" placeholder="Max price (ETB)" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
                <button className="btn" onClick={loadMarketplace}>Search &amp; Filter</button>
              </div>
            </section>

            <section className="grid">
              {products.map((p) => (
                <article key={p.productId} className="card">
                  <span className="badge">{p.categoryName}</span>
                  <h3>{p.productName}</h3>
                  <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>{p.description}</p>
                  <p><strong>{p.price} ETB</strong> / {p.unit} · Stock: {p.quantity} {p.unit}</p>
                  <p style={{ fontSize: '0.88rem' }}>Seller: <strong>{p.sellerName}</strong> ({p.sellerPhone})<br />Location: {p.location}</p>
                  {(!user || user.role === 'BUYER') && p.quantity > 0 && (
                    <div style={{ display: 'grid', gap: '0.45rem', marginTop: '0.75rem' }}>
                      <input type="number" min={1} max={p.quantity} value={orderQty[p.productId] ?? 1}
                        onChange={(e) => setOrderQty({ ...orderQty, [p.productId]: Number(e.target.value) })} />
                      <input placeholder="Pickup/delivery note..." value={orderNotes[p.productId] ?? ''}
                        onChange={(e) => setOrderNotes({ ...orderNotes, [p.productId]: e.target.value })} />
                      <button className="btn" onClick={() => handleSubmitOrder(p)}>Submit Purchase Request</button>
                    </div>
                  )}
                </article>
              ))}
            </section>
          </>
        )}

        {tab === 'orders' && (
          <section className="card">
            <h2>{user?.role === 'SELLER' ? 'Incoming Purchase Requests' : 'Order History & Tracking'}</h2>
            <table>
              <thead><tr><th>ID</th><th>Product</th><th>Buyer</th><th>Qty</th><th>Total (ETB)</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.orderId}>
                    <td>#{o.orderId}</td><td>{o.productName}</td><td>{o.buyerName}</td><td>{o.quantity}</td><td>{o.totalPrice}</td>
                    <td><span className={`badge status-${o.status}`}>{o.status}</span></td>
                    <td>
                      {user?.role === 'SELLER' && (
                        <div className="row-actions">
                          <button className="btn" onClick={() => handleStatusChange(o.orderId, 'ACCEPTED')}>Accept</button>
                          <button className="btn warn" onClick={() => handleStatusChange(o.orderId, 'COMPLETED')}>Complete</button>
                          <button className="btn danger" onClick={() => handleStatusChange(o.orderId, 'REJECTED')}>Reject</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {tab === 'notifications' && (
          <section className="card">
            <h2>Order &amp; System Notifications</h2>
            {notifications.length === 0 ? <p>No notifications yet.</p> : (
              <table>
                <thead><tr><th>Channel</th><th>Message</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {notifications.map((n) => (
                    <tr key={n.notificationId}>
                      <td><span className="badge">{n.channel}</span></td>
                      <td>{n.message}</td>
                      <td>{n.read ? 'Read' : <strong>Unread</strong>}</td>
                      <td>
                        {!n.read && <button className="btn secondary" onClick={() => handleMarkRead(n.notificationId)}>Mark Read</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}

        {tab === 'seller' && user?.role === 'SELLER' && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <section className="card">
              <h2>{editingProductId ? `Edit Product #${editingProductId}` : 'Add New Agricultural Product'}</h2>
              <form onSubmit={handleSaveProduct} style={{ display: 'grid', gap: '0.75rem', maxWidth: 520 }}>
                <input required placeholder="Product Name" value={productForm.productName} onChange={(e) => setProductForm({ ...productForm, productName: e.target.value })} />
                <select value={productForm.categoryId} onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}>
                  {categories.map((c) => <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}
                </select>
                <textarea placeholder="Description" value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} />
                <input required type="number" step="0.01" placeholder="Price (ETB)" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} />
                <input required type="number" placeholder="Quantity" value={productForm.quantity} onChange={(e) => setProductForm({ ...productForm, quantity: e.target.value })} />
                <input placeholder="Unit (kg, quintal)" value={productForm.unit} onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })} />
                <input placeholder="Location" value={productForm.location} onChange={(e) => setProductForm({ ...productForm, location: e.target.value })} />
                <div className="row-actions">
                  <button className="btn" type="submit">{editingProductId ? 'Save Changes (UDP Alert)' : 'Publish Product (UDP Alert)'}</button>
                  {editingProductId && <button className="btn secondary" type="button" onClick={resetProductForm}>Cancel</button>}
                </div>
              </form>
            </section>

            <section className="card">
              <h2>My Listed Products ({sellerProducts.length})</h2>
              <table>
                <thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Location</th><th>Actions</th></tr></thead>
                <tbody>
                  {sellerProducts.map((p) => (
                    <tr key={p.productId}>
                      <td>{p.productName}</td>
                      <td>{p.price} ETB/{p.unit}</td>
                      <td>{p.quantity}</td>
                      <td>{p.location}</td>
                      <td className="row-actions">
                        <button className="btn secondary" onClick={() => handleEditClick(p)}>Edit</button>
                        <button className="btn danger" onClick={() => handleDeleteProduct(p.productId)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}

        {tab === 'admin' && user?.role === 'ADMIN' && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div className="grid">
              <section className="card">
                <h2>RMI Marketplace Report</h2>
                <div className="row-actions" style={{ marginBottom: '1rem' }}>
                  <button className="btn" onClick={handleLoadReport}>Generate via RMI</button>
                  <a className="btn secondary" href={api.reportCsvUrl()} style={{ textDecoration: 'none', padding: '0.55rem 1rem', borderRadius: 8 }}>Export CSV</a>
                </div>
                {report && (
                  <div>
                    <p>Users: <strong>{report.totalUsers}</strong> · Products: <strong>{report.totalProducts}</strong> · Orders: <strong>{report.totalOrders}</strong></p>
                    <p>Total Order Value: <strong>{report.totalOrderValue} ETB</strong></p>
                    <pre>{JSON.stringify(report.ordersByStatus, null, 2)}</pre>
                  </div>
                )}
              </section>
              <section className="card">
                <h2>Manage Categories</h2>
                <form onSubmit={handleCreateCategory} style={{ display: 'grid', gap: '0.65rem' }}>
                  <input required placeholder="Category Name" value={newCategory.name} onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} />
                  <input placeholder="Description" value={newCategory.description} onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })} />
                  <button className="btn" type="submit">Add Category</button>
                </form>
              </section>
            </div>

            <section className="card">
              <h2>User Moderation ({usersList.length})</h2>
              <table>
                <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Location</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {usersList.map((u) => (
                    <tr key={u.userId}>
                      <td>#{u.userId}</td><td>{u.name}</td><td>{u.email}</td><td><span className="badge">{u.role}</span></td><td>{u.location}</td>
                      <td>{u.active ? 'Active' : 'Deactivated'}</td>
                      <td>
                        {u.role !== 'ADMIN' && (
                          <button className={`btn ${u.active ? 'danger' : ''}`} onClick={() => handleToggleUser(u)}>
                            {u.active ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}

        {tab === 'auth' && (
          <section className="card" style={{ maxWidth: 480 }}>
            <h2>{isRegister ? 'Register Account' : 'Sign In'}</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
              Seeded accounts: <code>dawit.buyer@agrimarket.edu.et / buyer123</code>,{' '}
              <code>abebe.seller@agrimarket.edu.et / seller123</code>,{' '}
              <code>admin@agrimarket.edu.et / admin123</code>
            </p>
            <form onSubmit={handleAuthSubmit} style={{ display: 'grid', gap: '0.75rem' }}>
              {isRegister && (
                <>
                  <input required placeholder="Full Name" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} />
                  <input required placeholder="Phone (+251...)" value={authForm.phone} onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })} />
                  <select value={authForm.role} onChange={(e) => setAuthForm({ ...authForm, role: e.target.value as UserRole })}>
                    <option value="BUYER">Buyer</option>
                    <option value="SELLER">Seller</option>
                  </select>
                  <input placeholder="Location" value={authForm.location} onChange={(e) => setAuthForm({ ...authForm, location: e.target.value })} />
                </>
              )}
              <input required type="email" placeholder="Email" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} />
              <input required type="password" placeholder="Password" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} />
              <button className="btn" type="submit">{isRegister ? 'Register' : 'Sign In'}</button>
            </form>
            <button className="btn secondary" style={{ marginTop: '0.75rem' }} onClick={() => setIsRegister(!isRegister)}>
              {isRegister ? 'Already have an account? Sign In' : 'Need an account? Register'}
            </button>
          </section>
        )}
      </main>
    </div>
  );
}