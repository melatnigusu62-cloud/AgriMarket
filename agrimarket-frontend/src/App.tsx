import { useEffect, useState, type FormEvent } from 'react';
import { api } from './api/client';
import type { AppNotification, Category, Order, OrderStatus, Product, ReportSummary, User, UserRole } from './types/models';

type Page = 'overview' | 'market' | 'orders' | 'notifications' | 'seller' | 'admin';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState<Page>('overview');
  const [toast, setToast] = useState<{ text: string; kind: 'ok' | 'err' | 'info' } | null>(null);

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({
    name: '', email: '', password: '', phone: '', role: 'BUYER' as UserRole, location: 'Injibara',
  });

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [report, setReport] = useState<ReportSummary | null>(null);

  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [location, setLocation] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [orderQty, setOrderQty] = useState<Record<number, number>>({});
  const [orderNotes, setOrderNotes] = useState<Record<number, string>>({});

  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [productForm, setProductForm] = useState({
    productName: '', categoryId: '1', description: '',
    price: '', quantity: '', unit: 'kg', location: 'Injibara Town',
  });
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });

  const notify = (text: string, kind: 'ok' | 'err' | 'info' = 'info') => setToast({ text, kind });

  const loadMarketplace = async () => {
    try {
      const [cats, prods, allProds] = await Promise.all([
        api.getCategories(),
        api.getProducts({ q, categoryId, location, maxPrice }),
        api.getProducts({}),
      ]);
      setCategories(cats);
      setProducts(prods);
      setAllProducts(allProds);
    } catch (err) {
      notify(`Backend error: ${(err as Error).message}`, 'err');
    }
  };

  const loadWorkspace = async (activeUser: User) => {
    try {
      const [cats, prods, allProds, orderData, notifData] = await Promise.all([
        api.getCategories(),
        api.getProducts({ q, categoryId, location, maxPrice }),
        api.getProducts({}),
        activeUser.role === 'SELLER' ? api.getOrders({ sellerId: activeUser.userId })
          : activeUser.role === 'BUYER' ? api.getOrders({ buyerId: activeUser.userId })
          : api.getOrders({}),
        api.getNotifications(activeUser.userId),
      ]);
      setCategories(cats);
      setProducts(prods);
      setAllProducts(allProds);
      setOrders(orderData);
      setNotifications(notifData);
      if (activeUser.role === 'ADMIN') {
        setUsersList(await api.getUsers());
      }
    } catch (err) {
      notify((err as Error).message, 'err');
    }
  };

  useEffect(() => {
    if (user) {
      loadWorkspace(user);
    }
  }, [user]);

  const fillDemo = (role: UserRole) => {
    setAuthMode('login');
    if (role === 'BUYER') setAuthForm({ ...authForm, email: 'dawit.buyer@agrimarket.edu.et', password: 'buyer123' });
    if (role === 'SELLER') setAuthForm({ ...authForm, email: 'abebe.seller@agrimarket.edu.et', password: 'seller123' });
    if (role === 'ADMIN') setAuthForm({ ...authForm, email: 'admin@agrimarket.edu.et', password: 'admin123' });
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setToast(null);
    try {
      if (authMode === 'register') {
        const created = await api.register(authForm);
        setUser(created);
        setPage('overview');
        notify(`Welcome, ${created.name}! Your ${created.role} account is ready.`, 'ok');
      } else {
        const res = await api.login(authForm.email, authForm.password);
        setUser(res.user);
        setPage('overview');
        notify(`Signed in as ${res.user.name}.`, 'ok');
      }
    } catch (err) {
      notify((err as Error).message, 'err');
    }
  };

  const handleSignOut = () => {
    setUser(null);
    setOrders([]);
    setNotifications([]);
    setReport(null);
    setToast(null);
    setPage('overview');
  };

  const setProductQty = (productId: number, maxStock: number, nextVal: number) => {
    const safe = Math.max(1, Math.min(maxStock, nextVal));
    setOrderQty({ ...orderQty, [productId]: safe });
  };

  const handleSubmitOrder = async (product: Product) => {
    if (!user) return;
    const quantity = orderQty[product.productId] ?? 1;
    try {
      const res = await api.createOrder({
        buyerId: user.userId,
        productId: product.productId,
        quantity,
        notes: orderNotes[product.productId] || '',
      });
      setOrderNotes({ ...orderNotes, [product.productId]: '' });
      notify(`Order #${res.order.orderId} submitted! TCP alert: ${res.tcpNotified ? 'Delivered' : 'TCP offline'}.`, 'ok');
      await loadWorkspace(user);
    } catch (err) {
      notify((err as Error).message, 'err');
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProductForm({ productName: '', categoryId: '1', description: '', price: '', quantity: '', unit: 'kg', location: 'Injibara Town' });
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const priceNum = Number(productForm.price);
    const qtyNum = Number(productForm.quantity);
    if (Number.isNaN(priceNum) || priceNum <= 0) {
      notify('Price must be greater than 0 ETB.', 'err');
      return;
    }
    if (Number.isNaN(qtyNum) || qtyNum < 0) {
      notify('Quantity cannot be negative.', 'err');
      return;
    }

    try {
      if (editingProductId) {
        await api.updateProduct({
          productId: editingProductId,
          categoryId: Number(productForm.categoryId),
          productName: productForm.productName,
          description: productForm.description,
          price: priceNum,
          quantity: qtyNum,
          unit: productForm.unit,
          location: productForm.location,
        });
        notify(`Updated "${productForm.productName}" (UDP alert broadcast).`, 'ok');
      } else {
        const created = await api.createProduct({
          sellerId: user.userId,
          categoryId: Number(productForm.categoryId),
          productName: productForm.productName,
          description: productForm.description,
          price: priceNum,
          quantity: qtyNum,
          unit: productForm.unit,
          location: productForm.location,
        });
        notify(`Published "${created.productName}" (UDP alert broadcast).`, 'ok');
      }
      resetProductForm();
      await loadWorkspace(user);
    } catch (err) {
      notify((err as Error).message, 'err');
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
    setPage('seller');
  };

  const handleDeleteProduct = async (productId: number) => {
    if (!user) return;
    try {
      await api.deleteProduct(productId);
      notify(`Deleted product #${productId}.`, 'info');
      await loadWorkspace(user);
    } catch (err) {
      notify((err as Error).message, 'err');
    }
  };

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    if (!user) return;
    try {
      const res = await api.updateOrderStatus(orderId, status);
      notify(`Order #${orderId} → ${status} (TCP: ${res.tcpNotified ? 'Delivered' : 'Offline'}).`, 'ok');
      await loadWorkspace(user);
    } catch (err) {
      notify((err as Error).message, 'err');
    }
  };

  const handleMarkRead = async (id: number) => {
    if (!user) return;
    try {
      await api.markNotificationRead(id);
      await loadWorkspace(user);
    } catch (err) {
      notify((err as Error).message, 'err');
    }
  };

  const handleToggleUser = async (target: User) => {
    if (!user) return;
    try {
      await api.toggleUserActive(target.userId, !target.active);
      notify(`${target.name} is now ${!target.active ? 'Active' : 'Deactivated'}.`, 'info');
      await loadWorkspace(user);
    } catch (err) {
      notify((err as Error).message, 'err');
    }
  };

  const handleLoadReport = async () => {
    try {
      setReport(await api.getReportSummary());
      notify('Marketplace report generated via Java RMI.', 'ok');
    } catch (err) {
      notify((err as Error).message, 'err');
    }
  };

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await api.createCategory(newCategory.name, newCategory.description);
      setNewCategory({ name: '', description: '' });
      notify('Category added.', 'ok');
      await loadWorkspace(user);
    } catch (err) {
      notify((err as Error).message, 'err');
    }
  };

  if (!user) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
            <h1 style={{ margin: 0, fontSize: '1.65rem', color: 'var(--green-900)' }}>AgriMarket</h1>
            <p style={{ margin: '0.3rem 0 0', fontSize: '0.9rem', color: 'var(--muted)' }}>
              Injibara Agricultural Marketplace
            </p>
          </div>

          <div className="auth-switch">
            <button type="button" className={authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')}>
              Sign In
            </button>
            <button type="button" className={authMode === 'register' ? 'active' : ''} onClick={() => setAuthMode('register')}>
              Create Account
            </button>
          </div>

          {toast && (
            <div className={`toast ${toast.kind}`}>
              <span>{toast.text}</span>
              <button type="button" onClick={() => setToast(null)}>×</button>
            </div>
          )}

          {authMode === 'login' && (
            <div className="demo-box">
              Quick Demo Fill:
              <div className="demo-pills">
                <button type="button" onClick={() => fillDemo('BUYER')}>Buyer</button>
                <button type="button" onClick={() => fillDemo('SELLER')}>Seller</button>
                <button type="button" onClick={() => fillDemo('ADMIN')}>Admin</button>
              </div>
            </div>
          )}

          <form onSubmit={handleAuthSubmit}>
            {authMode === 'register' && (
              <>
                <div className="field">
                  <label>Full Name</label>
                  <input required placeholder="e.g. Hana Tesfaye" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} />
                </div>
                <div className="field">
                  <label>Phone Number</label>
                  <input required placeholder="+2519..." value={authForm.phone} onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })} />
                </div>
                <div className="field">
                  <label>Role</label>
                  <select value={authForm.role} onChange={(e) => setAuthForm({ ...authForm, role: e.target.value as UserRole })}>
                    <option value="BUYER">Buyer</option>
                    <option value="SELLER">Seller</option>
                  </select>
                </div>
                <div className="field">
                  <label>Location</label>
                  <input placeholder="e.g. Injibara Town" value={authForm.location} onChange={(e) => setAuthForm({ ...authForm, location: e.target.value })} />
                </div>
              </>
            )}

            <div className="field">
              <label>Email Address</label>
              <input required type="email" placeholder="Enter your email" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} />
            </div>

            <div className="field">
              <label>Password</label>
              <input required type="password" placeholder="Enter password" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} />
            </div>

            <button className="btn full" type="submit">
              {authMode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const sellerProducts = products.filter((p) => p.sellerId === user.userId);
  const pendingOrders = orders.filter((o) => o.status === 'PENDING').length;
  const completedOrders = orders.filter((o) => o.status === 'COMPLETED').length;
  const availableProductNames = Array.from(
    new Set(allProducts.filter((p) => p.quantity > 0).map((p) => p.productName))
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="sidebar-brand">
            <h2>AgriMarket</h2>
            <small>Injibara University</small>
          </div>

          <nav className="nav-list">
            <button className={`nav-item ${page === 'overview' ? 'active' : ''}`} onClick={() => setPage('overview')}>
              <span>Dashboard</span>
            </button>
            <button className={`nav-item ${page === 'market' ? 'active' : ''}`} onClick={() => setPage('market')}>
              <span>Marketplace</span>
            </button>
            <button className={`nav-item ${page === 'orders' ? 'active' : ''}`} onClick={() => setPage('orders')}>
              <span>Orders</span>
              {pendingOrders > 0 && <span className="nav-pill">{pendingOrders}</span>}
            </button>
            <button className={`nav-item ${page === 'notifications' ? 'active' : ''}`} onClick={() => setPage('notifications')}>
              <span>Notifications</span>
              {unreadCount > 0 && <span className="nav-pill">{unreadCount}</span>}
            </button>
            {user.role === 'SELLER' && (
              <button className={`nav-item ${page === 'seller' ? 'active' : ''}`} onClick={() => setPage('seller')}>
                <span>My Inventory</span>
              </button>
            )}
            {user.role === 'ADMIN' && (
              <button className={`nav-item ${page === 'admin' ? 'active' : ''}`} onClick={() => setPage('admin')}>
                <span>Admin &amp; RMI</span>
              </button>
            )}
          </nav>
        </div>

        <div className="profile-box">
          <strong>{user.name}</strong>
          <span>{user.role} · {user.location}</span>
          <button className="btn secondary full" onClick={handleSignOut}>Sign Out</button>
        </div>
      </aside>

      <main className="main-area">
        {toast && (
          <div className={`toast ${toast.kind}`}>
            <span>{toast.text}</span>
            <button type="button" onClick={() => setToast(null)}>×</button>
          </div>
        )}

        {page === 'overview' && (
          <>
            <div className="page-header">
              <div>
                <h1>Welcome, {user.name}</h1>
                <p>Here is a quick overview of your {user.role.toLowerCase()} workspace.</p>
              </div>
              <div className="row-actions">
                {user.role === 'BUYER' && <button className="btn" onClick={() => setPage('market')}>Browse Marketplace</button>}
                {user.role === 'SELLER' && <button className="btn" onClick={() => setPage('seller')}>+ Publish Product</button>}
                {user.role === 'ADMIN' && <button className="btn" onClick={() => { setPage('admin'); handleLoadReport(); }}>Generate RMI Report</button>}
              </div>
            </div>

            <section className="stats-grid">
              <div className="stat-card">
                <small>{user.role === 'SELLER' ? 'My Products' : 'Available Products'}</small>
                <strong>{user.role === 'SELLER' ? sellerProducts.length : products.length}</strong>
              </div>
              <div className="stat-card">
                <small>Pending Orders</small>
                <strong>{pendingOrders}</strong>
              </div>
              <div className="stat-card">
                <small>Completed Orders</small>
                <strong>{completedOrders}</strong>
              </div>
              <div className="stat-card">
                <small>Unread Alerts</small>
                <strong>{unreadCount}</strong>
              </div>
            </section>

                     <section className="card">
           <h3>Recent Orders</h3>
           {orders.length === 0 ? (
             <p style={{ color: 'var(--muted)' }}>No orders yet. Visit the Marketplace to get started.</p>
           ) : (
             <table>
               <thead><tr><th>Order</th><th>Product</th><th>Qty</th><th>Total</th><th>Status</th></tr></thead>
               <tbody>
                 {orders.slice(0, 5).map((o) => (
                   <tr key={o.orderId}>
                     <td>#{o.orderId}</td>
                     <td>{o.productName}</td>
                     <td>{o.quantity}</td>
                     <td>{o.totalPrice} ETB</td>
                     <td><span className={`badge status-${o.status}`}>{o.status}</span></td>
                   </tr>
                 ))}
               </tbody>
             </table>
           )}
         </section>
          </>
        )}

        {page === 'market' && (
          <>
            <div className="page-header">
              <div>
                <h1>Agricultural Marketplace</h1>
                <p>Search fresh produce from verified Injibara &amp; Awi Zone sellers.</p>
              </div>
            </div>

            <section className="card">
              <div className="filter-bar">
                <input
                  list="available-products-list"
                  placeholder="Search or choose available product..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <datalist id="available-products-list">
                  {availableProductNames.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">All Categories</option>
                  {categories.map((c) => <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}
                </select>
                <input placeholder="Location (e.g. Injibara)" value={location} onChange={(e) => setLocation(e.target.value)} />
                <input
                  type="number" min="0" placeholder="Max price (ETB)"
                  value={maxPrice}
                  onKeyDown={(e) => ['-', 'e', 'E'].includes(e.key) && e.preventDefault()}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
                <button className="btn" onClick={loadMarketplace}>Search &amp; Filter</button>
              </div>
            </section>

            <section className="grid">
              {products.map((p) => {
                const qty = orderQty[p.productId] ?? 1;
                return (
                  <article key={p.productId} className={`card product-card ${p.quantity === 0 ? 'sold-out' : ''}`}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="badge">{p.categoryName}</span>
                        {p.quantity === 0 ? (
                          <span className="stock-pill stock-out">SOLD OUT</span>
                        ) : p.quantity <= 5 ? (
                          <span className="stock-pill stock-low">Low Stock: {p.quantity}</span>
                        ) : (
                          <span className="stock-pill stock-ok">In Stock: {p.quantity} {p.unit}</span>
                        )}
                      </div>
                      <h3 style={{ marginBottom: '0.35rem' }}>{p.productName}</h3>
                      <p style={{ color: 'var(--muted)', fontSize: '0.88rem', minHeight: '2.4rem' }}>{p.description}</p>
                      <p style={{ margin: '0.5rem 0' }}>
                        <strong style={{ fontSize: '1.15rem', color: 'var(--green-700)' }}>{p.price} ETB</strong> / {p.unit}
                      </p>
                      <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                        Seller: <strong>{p.sellerName}</strong> ({p.sellerPhone})<br />
                        Location: {p.location}
                      </p>
                    </div>

                    {p.quantity === 0 ? (
                      <div className="sold-out-banner">
                        Out of Stock — Seller has been notified to restock
                      </div>
                    ) : (
                      user.role === 'BUYER' && (
                        <div style={{ display: 'grid', gap: '0.5rem', marginTop: '0.85rem' }}>
                          <div className="qty-row">
                            <button type="button" onClick={() => setProductQty(p.productId, p.quantity, qty - 1)}>-</button>
                            <input
                              type="number" min={1} max={p.quantity} value={qty}
                              onKeyDown={(e) => ['-', 'e', 'E', '.'].includes(e.key) && e.preventDefault()}
                              onChange={(e) => setProductQty(p.productId, p.quantity, Number(e.target.value) || 1)}
                            />
                            <button type="button" onClick={() => setProductQty(p.productId, p.quantity, qty + 1)}>+</button>
                            <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>= {(qty * p.price).toFixed(0)} ETB</span>
                          </div>
                          <input
                            placeholder="Pickup/delivery note..."
                            value={orderNotes[p.productId] ?? ''}
                            onChange={(e) => setOrderNotes({ ...orderNotes, [p.productId]: e.target.value })}
                          />
                          <button className="btn full" onClick={() => handleSubmitOrder(p)}>Submit Purchase Request</button>
                        </div>
                      )
                    )}
                  </article>
                );
              })}
            </section>
          </>
        )}

             {page === 'orders' && (
       <section className="card">
         <h2>{user.role === 'SELLER' ? 'Incoming Purchase Requests' : 'Order History & Tracking'}</h2>
         <table>
           <thead><tr><th>ID</th><th>Product</th><th>Buyer</th><th>Qty</th><th>Total (ETB)</th><th>Notes</th><th>Status</th><th>Actions</th></tr></thead>
           <tbody>
             {orders.map((o) => (
               <tr key={o.orderId}>
                 <td>#{o.orderId}</td>
                 <td>{o.productName}</td>
                 <td>{o.buyerName}</td>
                 <td>{o.quantity}</td>
                 <td>{o.totalPrice}</td>
                 <td style={{ color: 'var(--muted)' }}>{o.notes || '—'}</td>
                 <td><span className={`badge status-${o.status}`}>{o.status}</span></td>
                 <td>
                   {user.role === 'SELLER' && o.status !== 'CANCELLED' && (
                     <div className="row-actions">
                       <button className="btn" onClick={() => handleStatusChange(o.orderId, 'ACCEPTED')}>Accept</button>
                       <button className="btn warn" onClick={() => handleStatusChange(o.orderId, 'COMPLETED')}>Complete</button>
                       <button className="btn danger" onClick={() => handleStatusChange(o.orderId, 'REJECTED')}>Reject</button>
                     </div>
                   )}
                   {user.role === 'BUYER' && o.status === 'PENDING' && (
                     <button className="btn danger" onClick={() => handleStatusChange(o.orderId, 'CANCELLED')}>
                       Cancel Order
                     </button>
                   )}
                 </td>
               </tr>
             ))}
           </tbody>
         </table>
       </section>
     )}

        {page === 'notifications' && (
          <section className="card">
            <h2>Order &amp; System Notifications</h2>
            {notifications.length === 0 ? <p style={{ color: 'var(--muted)' }}>No notifications yet.</p> : (
              <table>
                <thead><tr><th>Channel</th><th>Message</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {notifications.map((n) => (
                    <tr key={n.notificationId}>
                      <td><span className="badge">{n.channel}</span></td>
                      <td>{n.message}</td>
                      <td>{n.read ? 'Read' : <strong>Unread</strong>}</td>
                      <td>{!n.read && <button className="btn secondary" onClick={() => handleMarkRead(n.notificationId)}>Mark Read</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}

        {page === 'seller' && user.role === 'SELLER' && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <section className="card">
              <h2>{editingProductId ? `Edit Product #${editingProductId}` : 'Publish New Agricultural Product'}</h2>
              <form onSubmit={handleSaveProduct} style={{ maxWidth: 520 }}>
                <div className="field"><label>Product Name</label><input required value={productForm.productName} onChange={(e) => setProductForm({ ...productForm, productName: e.target.value })} /></div>
                <div className="field">
                  <label>Category</label>
                  <select value={productForm.categoryId} onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}>
                    {categories.map((c) => <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}
                  </select>
                </div>
                <div className="field"><label>Description</label><textarea value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} /></div>
                <div className="filter-bar">
                  <div className="field">
                    <label>Price (ETB)</label>
                    <input
                      required type="number" min="0.01" step="0.01"
                      value={productForm.price}
                      onKeyDown={(e) => ['-', 'e', 'E'].includes(e.key) && e.preventDefault()}
                      onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Quantity</label>
                    <input
                      required type="number" min="0" step="1"
                      value={productForm.quantity}
                      onKeyDown={(e) => ['-', 'e', 'E', '.'].includes(e.key) && e.preventDefault()}
                      onChange={(e) => setProductForm({ ...productForm, quantity: e.target.value })}
                    />
                  </div>
                </div>
                <div className="filter-bar">
                  <div className="field"><label>Unit</label><input value={productForm.unit} onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })} /></div>
                  <div className="field"><label>Location</label><input value={productForm.location} onChange={(e) => setProductForm({ ...productForm, location: e.target.value })} /></div>
                </div>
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
                      <td>
                        {p.quantity === 0 ? (
                          <span className="stock-pill stock-out">OUT OF STOCK</span>
                        ) : p.quantity <= 5 ? (
                          <span className="stock-pill stock-low">Low: {p.quantity}</span>
                        ) : (
                          <span className="stock-pill stock-ok">{p.quantity} {p.unit}</span>
                        )}
                      </td>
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

        {page === 'admin' && user.role === 'ADMIN' && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div className="grid">
              <section className="card">
                <h2>RMI Marketplace Report</h2>
                <div className="row-actions" style={{ marginBottom: '1rem' }}>
                  <button className="btn" onClick={handleLoadReport}>Generate via RMI</button>
                  <a className="btn secondary" href={api.reportCsvUrl()} style={{ textDecoration: 'none' }}>Export CSV</a>
                </div>
                {report && (
                  <div>
                    <p>Users: <strong>{report.totalUsers}</strong> · Products: <strong>{report.totalProducts}</strong> · Orders: <strong>{report.totalOrders}</strong></p>
                    <p>Total Value: <strong>{report.totalOrderValue} ETB</strong></p>
                    <pre>{JSON.stringify(report.ordersByStatus, null, 2)}</pre>
                  </div>
                )}
              </section>

              <section className="card">
                <h2>Manage Categories</h2>
                <form onSubmit={handleCreateCategory}>
                  <div className="field"><label>Category Name</label><input required value={newCategory.name} onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} /></div>
                  <div className="field"><label>Description</label><input value={newCategory.description} onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })} /></div>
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
      </main>
    </div>
  );
}