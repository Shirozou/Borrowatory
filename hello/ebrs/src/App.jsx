import { useState, useEffect } from 'react';

const API_URL = 'http://localhost:5000/api';

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('inventory');
  const [viewMode, setViewMode] = useState('grid');
  const [drawer, setDrawer] = useState(null);
  const [notification, setNotification] = useState({ type: '', text: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [equipmentList, setEquipmentList] = useState([]);
  const [historyList, setHistoryList] = useState([]);
  const [overdueList, setOverdueList] = useState([]);

  const [loginForm, setLoginForm] = useState({ school_id: '', password: '' });
  const [addForm, setAddForm] = useState({
    item_code: '',
    name: '',
    category: 'Laboratory',
    total_quantity: 1,
  });
  const [borrowForm, setBorrowForm] = useState({
    school_id: '',
    equipment_id: '',
    quantity_borrowed: 1,
    due_date: '',
  });
  const [returnForm, setReturnForm] = useState({
    borrow_id: '',
    item_condition: 'Good',
    remarks: '',
  });

  const showAlert = (type, text) => {
    setNotification({ type, text });
    setTimeout(() => setNotification({ type: '', text: '' }), 4000);
  };

  const fetchAllData = async () => {
    try {
      const [eqRes, histRes, ovRes] = await Promise.all([
        fetch(`${API_URL}/equipment`),
        fetch(`${API_URL}/history`),
        fetch(`${API_URL}/overdue`),
      ]);
      setEquipmentList(await eqRes.json());
      setHistoryList(await histRes.json());
      setOverdueList(await ovRes.json());
    } catch {
      showAlert('error', 'Unable to reach backend service on localhost:5000.');
    }
  };

  useEffect(() => {
    if (currentUser) fetchAllData();
  }, [currentUser]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (data.success) {
        setCurrentUser(data.user);
        setBorrowForm((prev) => ({ ...prev, school_id: data.user.school_id }));
      } else {
        showAlert('error', data.message);
      }
    } catch {
      showAlert('error', 'Server offline. Start node server.js on port 5000.');
    }
  };

  const handleAddEquipment = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/equipment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(addForm),
    });
    const data = await res.json();
    if (data.success) {
      showAlert('success', 'New asset added to Borrowatory catalog.');
      setAddForm({ item_code: '', name: '', category: 'Laboratory', total_quantity: 1 });
      setDrawer(null);
      fetchAllData();
    } else {
      showAlert('error', data.message);
    }
  };

  const handleBorrow = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/borrow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(borrowForm),
    });
    const data = await res.json();
    if (data.success) {
      showAlert('success', 'Equipment checked out! Inventory updated in real time.');
      setBorrowForm({
        school_id: currentUser.school_id,
        equipment_id: '',
        quantity_borrowed: 1,
        due_date: '',
      });
      setDrawer(null);
      fetchAllData();
      setActiveTab('history');
    } else {
      showAlert('error', data.message);
    }
  };

  const handleReturn = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/return`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(returnForm),
    });
    const data = await res.json();
    if (data.success) {
      showAlert('success', 'Return processed and inventory restored.');
      setReturnForm({ borrow_id: '', item_condition: 'Good', remarks: '' });
      setDrawer(null);
      fetchAllData();
    } else {
      showAlert('error', data.message);
    }
  };

  const openBorrowDrawer = (equipmentId = '') => {
    setBorrowForm({
      school_id: currentUser.school_id,
      equipment_id: equipmentId ? String(equipmentId) : '',
      quantity_borrowed: 1,
      due_date: '',
    });
    setDrawer('borrow');
  };

  const openReturnDrawer = (borrowId = '') => {
    setReturnForm({
      borrow_id: borrowId ? String(borrowId) : '',
      item_condition: 'Good',
      remarks: '',
    });
    setDrawer('return');
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col lg:flex-row antialiased">
        <div className="lg:w-1/2 p-8 lg:p-16 flex flex-col justify-between bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 border-b lg:border-b-0 lg:border-r border-slate-800 relative overflow-hidden">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-10 right-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-black text-base flex items-center justify-center shadow-lg shadow-blue-600/30">
              BT
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight block leading-none">
                Borrowatory
              </span>
              <span className="text-[11px] text-blue-400 font-medium">
                IT Department Asset Control
              </span>
            </div>
          </div>

          <div className="relative z-10 my-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-400/20 text-blue-300 text-xs font-medium mb-6">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              Live Classroom & Laboratory Tracking
            </div>
            <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12]">
              Smart equipment borrowing,{' '}
              <span className="text-blue-400">zero guesswork.</span>
            </h1>
            <p className="text-slate-300 text-base mt-5 max-w-md leading-relaxed">
              Check real-time availability, issue lab instruments in seconds, and track return schedules across classrooms and laboratories.
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-3 pt-6 border-t border-slate-800/80">
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3.5 border border-white/10">
              <div className="text-blue-400 font-bold text-sm">Instant</div>
              <div className="text-xs text-slate-400 mt-0.5">Stock updates</div>
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3.5 border border-white/10">
              <div className="text-white font-bold text-sm">4-Tier</div>
              <div className="text-xs text-slate-400 mt-0.5">Layered system</div>
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3.5 border border-white/10">
              <div className="text-blue-400 font-bold text-sm">Auto-Flag</div>
              <div className="text-xs text-slate-400 mt-0.5">Overdue alerts</div>
            </div>
          </div>
        </div>

        <div className="lg:w-1/2 bg-white text-slate-950 p-8 lg:p-16 flex items-center justify-center">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-950">
                Welcome back
              </h2>
              <p className="text-sm text-slate-500 mt-1.5">
                Sign in with your Student, Faculty, or Custodian ID to continue.
              </p>
            </div>

            {notification.text && (
              <div className="mb-6 p-4 rounded-xl bg-slate-950 text-white text-xs font-medium flex items-center gap-2.5 shadow-md">
                <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                <span>{notification.text}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  School or Faculty ID
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2026-1001"
                  value={loginForm.school_id}
                  onChange={(e) => setLoginForm({ ...loginForm, school_id: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold py-3.5 rounded-xl text-sm shadow-lg shadow-blue-600/25 transition-all cursor-pointer"
              >
                Sign In to Workspace →
              </button>
            </form>

            <div className="mt-8 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Quick Demo Credentials
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setLoginForm({ school_id: '2026-1001', password: 'pass123' })}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-600 text-slate-700 font-medium transition cursor-pointer"
                >
                  Student: <span className="font-mono text-blue-600">2026-1001</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLoginForm({ school_id: 'FAC-204', password: 'pass123' })}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-600 text-slate-700 font-medium transition cursor-pointer"
                >
                  Faculty: <span className="font-mono text-blue-600">FAC-204</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLoginForm({ school_id: 'ADMIN-01', password: 'admin123' })}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-600 text-slate-700 font-medium transition cursor-pointer"
                >
                  Admin: <span className="font-mono text-blue-600">ADMIN-01</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalUnits = equipmentList.reduce((sum, item) => sum + Number(item.total_quantity || 0), 0);
  const availableUnits = equipmentList.reduce(
    (sum, item) => sum + Number(item.available_quantity || 0),
    0
  );
  const activeBorrows = historyList.filter((item) => item.status !== 'Returned');

  const filteredEquipment = equipmentList.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.item_code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const navTabs = [
    { id: 'inventory', label: 'Equipment Catalog' },
    { id: 'history', label: 'Borrowing Ledger', count: activeBorrows.length },
    { id: 'overdue', label: 'Overdue Reports', count: overdueList.length },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 antialiased flex flex-col">
      <header className="sticky top-0 z-20 bg-slate-950 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-black text-xs flex items-center justify-center shadow-md shadow-blue-600/30">
                BT
              </div>
              <span className="font-extrabold text-base tracking-tight text-white">
                Borrowatory
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-1.5">
              {navTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {typeof tab.count === 'number' && tab.count > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                          isActive ? 'bg-white text-blue-600' : 'bg-blue-500/20 text-blue-300'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              MySQL Synced
            </div>
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-white">{currentUser.full_name}</div>
              <div className="text-[11px] text-blue-400 font-mono">
                {currentUser.school_id} · {currentUser.role}
              </div>
            </div>
            <button
              onClick={() => setCurrentUser(null)}
              className="text-xs font-semibold text-slate-300 hover:text-white px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>

        <div className="md:hidden border-t border-slate-800 px-6 py-2 flex gap-1.5 overflow-x-auto bg-slate-900">
          {navTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                activeTab === tab.id ? 'bg-blue-600 text-white' : 'text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 mb-8 shadow-sm flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-1">
              <span>Classroom & Laboratory Operations</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
              {activeTab === 'inventory' && 'Equipment Catalog'}
              {activeTab === 'history' && 'Borrowing Ledger'}
              {activeTab === 'overdue' && 'Overdue Reports'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {activeTab === 'inventory' &&
                'Select an item below to check it out immediately or add new inventory.'}
              {activeTab === 'history' &&
                'Monitor active loans and log equipment returns with condition checks.'}
              {activeTab === 'overdue' &&
                'Items flagged automatically past their scheduled return deadline.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setDrawer('add')}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:border-slate-950 bg-white text-slate-900 text-xs font-bold transition cursor-pointer"
            >
              + Add Equipment
            </button>
            <button
              onClick={() => openReturnDrawer()}
              className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
            >
              Return Item
            </button>
            <button
              onClick={() => openBorrowDrawer()}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
            >
              Borrow Equipment →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">Total Inventory</div>
            <div className="text-3xl font-extrabold text-slate-950 mt-2">{totalUnits}</div>
            <div className="text-[11px] text-slate-400 mt-1">
              {equipmentList.length} registered item types
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-2xl p-5 shadow-md shadow-blue-600/15">
            <div className="text-xs font-semibold text-blue-100">Available Now</div>
            <div className="text-3xl font-extrabold mt-2">{availableUnits}</div>
            <div className="text-[11px] text-blue-100 mt-1">Ready for immediate checkout</div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">Active Loans</div>
            <div className="text-3xl font-extrabold text-slate-950 mt-2">{activeBorrows.length}</div>
            <div className="text-[11px] text-slate-400 mt-1">Currently in classroom/lab use</div>
          </div>

          <div className="bg-slate-950 text-white rounded-2xl p-5 shadow-sm">
            <div className="text-xs font-semibold text-blue-400">Overdue Items</div>
            <div className="text-3xl font-extrabold mt-2">{overdueList.length}</div>
            <div className="text-[11px] text-slate-400 mt-1">Requires immediate return</div>
          </div>
        </div>

        {notification.text && (
          <div
            className={`mb-6 px-5 py-3.5 rounded-xl text-xs font-bold flex items-center justify-between shadow-sm ${
              notification.type === 'error'
                ? 'bg-slate-950 text-white'
                : 'bg-blue-600 text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-white animate-ping" />
              <span>{notification.text}</span>
            </div>
            <button
              onClick={() => setNotification({ type: '', text: '' })}
              className="opacity-80 hover:opacity-100 ml-4 underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'inventory' && (
          <div>
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 mb-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {['All', 'Laboratory', 'Classroom'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-slate-950 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <input
                  type="text"
                  placeholder="Search equipment or code..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="flex-1 sm:w-64 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 transition"
                />
                <div className="flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Cards
                  </button>
                  <button
                    onClick={() => setViewMode('table')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      viewMode === 'table'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Table
                  </button>
                </div>
              </div>
            </div>

            {filteredEquipment.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
                No equipment matches your current filter.
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredEquipment.map((item) => {
                  const inStock = item.available_quantity > 0;
                  const pct =
                    item.total_quantity > 0
                      ? Math.round((item.available_quantity / item.total_quantity) * 100)
                      : 0;
                  return (
                    <div
                      key={item.equipment_id}
                      className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="font-mono text-[11px] font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                            {item.item_code}
                          </span>
                          <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                            {item.category}
                          </span>
                        </div>

                        <h3 className="text-base font-extrabold text-slate-950 leading-snug">
                          {item.name}
                        </h3>

                        <div className="mt-5">
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="text-slate-500 font-medium">Stock Availability</span>
                            <span className="font-bold text-slate-950">
                              {item.available_quantity} / {item.total_quantity} units
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                inStock ? 'bg-blue-600' : 'bg-slate-300'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                            inStock ? 'text-blue-600' : 'text-slate-400'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              inStock ? 'bg-blue-600' : 'bg-slate-300'
                            }`}
                          />
                          {inStock ? 'Ready to Borrow' : 'Out of Stock'}
                        </span>

                        <button
                          disabled={!inStock}
                          onClick={() => openBorrowDrawer(item.equipment_id)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                            inStock
                              ? 'bg-slate-950 hover:bg-blue-600 text-white cursor-pointer'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          Borrow
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-5">Code</th>
                        <th className="py-3.5 px-5">Equipment</th>
                        <th className="py-3.5 px-5">Category</th>
                        <th className="py-3.5 px-5">Availability</th>
                        <th className="py-3.5 px-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredEquipment.map((item) => {
                        const inStock = item.available_quantity > 0;
                        return (
                          <tr key={item.equipment_id} className="hover:bg-blue-50/40 transition">
                            <td className="py-3.5 px-5 font-mono text-xs font-bold text-blue-600">
                              {item.item_code}
                            </td>
                            <td className="py-3.5 px-5 font-bold text-slate-950">{item.name}</td>
                            <td className="py-3.5 px-5 text-xs font-medium text-slate-500">
                              {item.category}
                            </td>
                            <td className="py-3.5 px-5 text-xs font-bold text-slate-800">
                              {item.available_quantity} of {item.total_quantity} available
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                disabled={!inStock}
                                onClick={() => openBorrowDrawer(item.equipment_id)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                                  inStock
                                    ? 'bg-slate-950 hover:bg-blue-600 text-white cursor-pointer'
                                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                }`}
                              >
                                {inStock ? 'Borrow' : 'Unavailable'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Ref</th>
                    <th className="py-3.5 px-5">Borrower</th>
                    <th className="py-3.5 px-5">Equipment</th>
                    <th className="py-3.5 px-5">Due Date</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {historyList.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="py-12 text-center text-xs text-slate-400">
                        No borrowing transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    historyList.map((row) => (
                      <tr key={row.borrow_id} className="hover:bg-blue-50/40 transition">
                        <td className="py-3.5 px-5 font-mono text-xs font-bold text-slate-400">
                          #{row.borrow_id}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="text-sm font-bold text-slate-950">{row.full_name}</div>
                          <div className="text-xs text-slate-400">
                            {row.school_id} · {row.role}
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          <span className="font-bold text-slate-900">{row.equipment_name}</span>
                          <span className="text-xs font-bold text-blue-600 ml-1.5">
                            ×{row.quantity_borrowed}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-xs font-medium text-slate-500">
                          {new Date(row.due_date).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3.5 px-5">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                              row.status === 'Returned'
                                ? 'bg-slate-100 text-slate-600'
                                : row.status === 'Overdue'
                                ? 'bg-slate-950 text-white'
                                : 'bg-blue-50 text-blue-600 border border-blue-200'
                            }`}
                          >
                            {row.status}
                            {row.item_condition ? ` · ${row.item_condition}` : ''}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          {row.status !== 'Returned' ? (
                            <button
                              onClick={() => openReturnDrawer(row.borrow_id)}
                              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition cursor-pointer"
                            >
                              Return
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-slate-400">Completed</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'overdue' && (
          <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Ref</th>
                    <th className="py-3.5 px-5">Borrower</th>
                    <th className="py-3.5 px-5">Equipment</th>
                    <th className="py-3.5 px-5">Due Date</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {overdueList.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-12 text-center text-xs text-slate-400">
                        All borrowed equipment is currently within schedule.
                      </td>
                    </tr>
                  ) : (
                    overdueList.map((item) => (
                      <tr key={item.borrow_id} className="hover:bg-blue-50/40 transition">
                        <td className="py-3.5 px-5 font-mono text-xs font-bold text-slate-400">
                          #{item.borrow_id}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="font-bold text-slate-950">{item.full_name}</div>
                          <div className="text-xs text-slate-400">
                            {item.school_id} · {item.role}
                          </div>
                        </td>
                        <td className="py-3.5 px-5 font-bold text-slate-900">
                          {item.equipment_name} ×{item.quantity_borrowed}
                        </td>
                        <td className="py-3.5 px-5 text-xs font-bold text-blue-600">
                          {new Date(item.due_date).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            onClick={() => openReturnDrawer(item.borrow_id)}
                            className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-950 hover:bg-blue-600 text-white transition cursor-pointer"
                          >
                            Process Return
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {drawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white h-full shadow-2xl p-6 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                    Borrowatory Action
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-950">
                    {drawer === 'add' && 'Add New Equipment'}
                    {drawer === 'borrow' && 'Borrow Equipment'}
                    {drawer === 'return' && 'Return Equipment'}
                  </h2>
                </div>
                <button
                  onClick={() => setDrawer(null)}
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {drawer === 'add' && (
                <form onSubmit={handleAddEquipment} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Item Code
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="LAB-BKR-04"
                      value={addForm.item_code}
                      onChange={(e) => setAddForm({ ...addForm, item_code: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Equipment Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Digital Multimeter"
                      value={addForm.name}
                      onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Category
                      </label>
                      <select
                        value={addForm.category}
                        onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-blue-600"
                      >
                        <option value="Laboratory">Laboratory</option>
                        <option value="Classroom">Classroom</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Quantity
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={addForm.total_quantity}
                        onChange={(e) =>
                          setAddForm({ ...addForm, total_quantity: Number(e.target.value) })
                        }
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                  <div className="pt-4 flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDrawer(null)}
                      className="flex-1 py-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-md shadow-blue-600/20 cursor-pointer"
                    >
                      Save Asset
                    </button>
                  </div>
                </form>
              )}

              {drawer === 'borrow' && (
                <form onSubmit={handleBorrow} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Borrower ID
                    </label>
                    <input
                      type="text"
                      required
                      value={borrowForm.school_id}
                      onChange={(e) => setBorrowForm({ ...borrowForm, school_id: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Equipment
                    </label>
                    <select
                      required
                      value={borrowForm.equipment_id}
                      onChange={(e) =>
                        setBorrowForm({ ...borrowForm, equipment_id: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-blue-600"
                    >
                      <option value="">Select equipment...</option>
                      {equipmentList.map((item) => (
                        <option
                          key={item.equipment_id}
                          value={item.equipment_id}
                          disabled={item.available_quantity === 0}
                        >
                          {item.name} ({item.available_quantity} available)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Quantity (Max 5)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="5"
                        required
                        value={borrowForm.quantity_borrowed}
                        onChange={(e) =>
                          setBorrowForm({
                            ...borrowForm,
                            quantity_borrowed: Number(e.target.value),
                          })
                        }
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Due Date
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={borrowForm.due_date}
                        onChange={(e) => setBorrowForm({ ...borrowForm, due_date: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                  <div className="pt-4 flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDrawer(null)}
                      className="flex-1 py-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-md shadow-blue-600/20 cursor-pointer"
                    >
                      Confirm Borrow
                    </button>
                  </div>
                </form>
              )}

              {drawer === 'return' && (
                <form onSubmit={handleReturn} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Borrowed Item
                    </label>
                    <select
                      required
                      value={returnForm.borrow_id}
                      onChange={(e) => setReturnForm({ ...returnForm, borrow_id: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-blue-600"
                    >
                      <option value="">Select active loan...</option>
                      {activeBorrows.map((rec) => (
                        <option key={rec.borrow_id} value={rec.borrow_id}>
                          #{rec.borrow_id} · {rec.equipment_name} (×{rec.quantity_borrowed}) —{' '}
                          {rec.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Return Condition
                    </label>
                    <select
                      value={returnForm.item_condition}
                      onChange={(e) =>
                        setReturnForm({ ...returnForm, item_condition: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-blue-600"
                    >
                      <option value="Good">Good (Restore stock)</option>
                      <option value="Damaged">Damaged</option>
                      <option value="Missing Parts">Missing Parts (Hold stock)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Inspection Remarks
                    </label>
                    <textarea
                      rows="3"
                      placeholder="Optional inspection notes..."
                      value={returnForm.remarks}
                      onChange={(e) => setReturnForm({ ...returnForm, remarks: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div className="pt-4 flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDrawer(null)}
                      className="flex-1 py-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-md shadow-blue-600/20 cursor-pointer"
                    >
                      Complete Return
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>4-Tier Layered Architecture</span>
              <span className="font-mono text-blue-600">UI → BLL → DAL → MySQL</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}