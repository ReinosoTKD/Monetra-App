import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Activity, ArrowDownLeft, ArrowUpRight, CalendarDays, ChartNoAxesCombined,
  Check, ChevronDown, CircleDollarSign, CreditCard, LayoutDashboard, LogOut,
  Menu, Plus, Search, Settings2, Sparkles, Trash2, Wallet, X,
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import { defaultPreferences, type Preferences, type Transaction, type TransactionType } from './types'

type Tab = 'overview' | 'transactions' | 'settings'
const categories = ['Alimentación', 'Transporte', 'Hogar', 'Salud', 'Entretenimiento', 'Compras', 'Suscripciones', 'Viajes', 'Salario', 'Otros']

const money = (value: number, currency: string) => new Intl.NumberFormat('es-EC', {
  style: 'currency', currency, maximumFractionDigits: 2,
}).format(value)

function App() {
  const [session, setSession] = useState<any>(null)
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [authMessage, setAuthMessage] = useState('')
  const [tab, setTab] = useState<Tab>('overview')
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [preferences, setPreferences] = useState<Preferences>(() => {
    try {
      return { ...defaultPreferences, ...JSON.parse(localStorage.getItem('monetra-preferences') || '{}') }
    } catch { return defaultPreferences }
  })
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [form, setForm] = useState({
    title: '', amount: '', type: 'expense' as TransactionType,
    category: 'Alimentación', transaction_date: new Date().toISOString().slice(0, 10), notes: '',
  })

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthReady(true)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    localStorage.setItem('monetra-preferences', JSON.stringify(preferences))
    document.documentElement.style.setProperty('--accent', preferences.accent)
  }, [preferences])

  useEffect(() => {
    if (!session?.user) { setTransactions([]); return }
    void loadTransactions()
  }, [session?.user?.id])

  async function loadTransactions() {
    if (!supabase || !session?.user) return
    setLoading(true)
    const { data, error } = await supabase
      .from('transactions').select('*')
      .eq('user_id', session.user.id)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) setAuthMessage(error.message)
    else setTransactions((data || []) as Transaction[])
    setLoading(false)
  }

  async function authenticate(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    setAuthMessage('Procesando…')
    const result = authMode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password })
    if (result.error) setAuthMessage(result.error.message)
    else if (authMode === 'signup' && !result.data.session) setAuthMessage('Cuenta creada. Revisa tu correo para confirmar el registro.')
    else setAuthMessage('')
  }

  async function signOut() {
    await supabase?.auth.signOut()
    setTab('overview')
  }

  async function addTransaction(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !session?.user) return
    const amount = Number(form.amount)
    if (!form.title.trim() || !Number.isFinite(amount) || amount <= 0) return
    const payload = {
      user_id: session.user.id,
      title: form.title.trim(),
      amount,
      type: form.type,
      category: form.category,
      transaction_date: form.transaction_date,
      notes: form.notes.trim() || null,
    }
    const { data, error } = await supabase.from('transactions').insert(payload).select().single()
    if (error) { setAuthMessage(error.message); return }
    setTransactions(prev => [data as Transaction, ...prev])
    setModalOpen(false)
    setForm({ title: '', amount: '', type: 'expense', category: 'Alimentación', transaction_date: new Date().toISOString().slice(0, 10), notes: '' })
  }

  async function deleteTransaction(id: string) {
    if (!supabase) return
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (error) setAuthMessage(error.message)
    else setTransactions(prev => prev.filter(item => item.id !== id))
  }

  const income = useMemo(() => transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0), [transactions])
  const expenses = useMemo(() => transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0), [transactions])
  const balance = income - expenses
  const filtered = transactions.filter(t => `${t.title} ${t.category} ${t.notes || ''}`.toLowerCase().includes(search.toLowerCase()))
  const chartData = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date()
      date.setMonth(date.getMonth() - (5 - index), 1)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      const monthItems = transactions.filter(t => t.transaction_date.startsWith(key))
      return {
        month: date.toLocaleDateString('es-EC', { month: 'short' }),
        ingresos: monthItems.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0),
        gastos: monthItems.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0),
      }
    })
    return months
  }, [transactions])
  const currency = preferences.currency

  if (!authReady) return <div className="center-screen">Cargando Monetra…</div>
  if (!isSupabaseConfigured) return <SetupScreen />
  if (!session) return (
    <div className="auth-page">
      <div className="auth-art">
        <div className="brand"><span className="brand-mark"><Wallet size={21} /></span> monetra</div>
        <div className="auth-copy">
          <span className="eyebrow"><Sparkles size={14} /> TU ESPACIO FINANCIERO</span>
          <h1>Tu dinero.<br /><em>Tus reglas.</em></h1>
          <p>Un espacio personal para entender, organizar y darle intención a cada decisión financiera.</p>
          <div className="auth-mini-card"><span>Balance de ejemplo</span><strong>$ 2,840.50</strong><small>Tu vida financiera, a tu manera.</small></div>
        </div>
        <div className="auth-footer">MONETRA · FINANZAS PERSONALES</div>
      </div>
      <form className="auth-form" onSubmit={authenticate}>
        <div className="auth-form-inner">
          <span className="eyebrow">BIENVENIDO/A</span>
          <h2>{authMode === 'login' ? 'Qué bueno tenerte de vuelta.' : 'Crea tu espacio.'}</h2>
          <p className="muted">{authMode === 'login' ? 'Inicia sesión para continuar.' : 'Regístrate para comenzar a organizar tus finanzas.'}</p>
          <label>Correo electrónico<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@correo.com" required /></label>
          <label>Contraseña<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" minLength={6} required /></label>
          <button className="button primary full" type="submit">{authMode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</button>
          {authMessage && <p className="form-message">{authMessage}</p>}
          <p className="switch-auth">{authMode === 'login' ? '¿Aún no tienes cuenta?' : '¿Ya tienes cuenta?'} <button type="button" onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setAuthMessage('') }}>{authMode === 'login' ? 'Regístrate' : 'Inicia sesión'}</button></p>
        </div>
      </form>
    </div>
  )

  return (
    <div className={`app-shell ${preferences.compact ? 'compact' : ''}`}>
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="brand"><span className="brand-mark"><Wallet size={21} /></span> monetra</div>
        <div className="workspace-label">TU ESPACIO</div>
        <nav>
          <button className={tab === 'overview' ? 'nav-item active' : 'nav-item'} onClick={() => { setTab('overview'); setMobileNav(false) }}><LayoutDashboard size={18} /> Resumen</button>
          <button className={tab === 'transactions' ? 'nav-item active' : 'nav-item'} onClick={() => { setTab('transactions'); setMobileNav(false) }}><CreditCard size={18} /> Movimientos</button>
          <button className={tab === 'settings' ? 'nav-item active' : 'nav-item'} onClick={() => { setTab('settings'); setMobileNav(false) }}><Settings2 size={18} /> Personalización</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-note"><span className="privacy-dot" /> Tus datos son privados<br /><small>Protegidos por tu cuenta</small></div>
          <button className="nav-item" onClick={signOut}><LogOut size={18} /> Cerrar sesión</button>
        </div>
      </aside>
      {mobileNav && <button aria-label="Cerrar menú" className="scrim" onClick={() => setMobileNav(false)} />}
      <main className="main-content">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileNav(!mobileNav)}><Menu size={20} /></button>
          <div><span className="top-kicker">TU VIDA FINANCIERA</span><div className="top-title">{tab === 'overview' ? 'Resumen general' : tab === 'transactions' ? 'Tus movimientos' : 'Hazlo tuyo'}</div></div>
          <div className="top-actions"><span className="date-label"><CalendarDays size={15} /> {new Date().toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' })}</span><div className="avatar">{session.user.email?.[0]?.toUpperCase() || 'U'}</div></div>
        </header>
        {authMessage && <div className="notice">{authMessage}<button onClick={() => setAuthMessage('')}><X size={14} /></button></div>}
        {tab === 'overview' && <section className="page">
          <div className="welcome-row"><div><span className="eyebrow">TU PANORAMA, A TU MANERA</span><h1>Hola, {session.user.email?.split('@')[0]} <span className="wave">✳</span></h1><p className="muted">Aquí tienes una mirada clara de tu actividad financiera.</p></div><button className="button primary" onClick={() => setModalOpen(true)}><Plus size={17} /> Añadir movimiento</button></div>
          <div className="summary-grid">
            <SummaryCard label="Balance neto" value={money(balance, currency)} icon={<CircleDollarSign />} tone="purple" note="Ingresos menos gastos" />
            <SummaryCard label="Ingresos registrados" value={money(income, currency)} icon={<ArrowDownLeft />} tone="green" note={`${transactions.filter(t => t.type === 'income').length} movimientos`} />
            <SummaryCard label="Gastos registrados" value={money(expenses, currency)} icon={<ArrowUpRight />} tone="orange" note={`${transactions.filter(t => t.type === 'expense').length} movimientos`} />
          </div>
          {preferences.showChart && <div className="panel chart-panel"><div className="panel-heading"><div><h3>Tu actividad</h3><p className="muted">Ingresos y gastos · últimos seis meses</p></div><span className="pill"><Activity size={13} /> Evolución</span></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}><defs><linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#35b98b" stopOpacity={0.2} /><stop offset="95%" stopColor="#35b98b" stopOpacity={0} /></linearGradient><linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b7cff" stopOpacity={0.2} /><stop offset="95%" stopColor="#8b7cff" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#e9eaf0" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#9699a8', fontSize: 12 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#9699a8', fontSize: 11 }} /><Tooltip formatter={(value: number) => money(value, currency)} /><Area type="monotone" dataKey="ingresos" stroke="#35b98b" strokeWidth={2.5} fill="url(#incomeFill)" /><Area type="monotone" dataKey="gastos" stroke="#8b7cff" strokeWidth={2.5} fill="url(#expenseFill)" /></AreaChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="legend-dot green" /> Ingresos</span><span><i className="legend-dot purple" /> Gastos</span></div></div>}
          {preferences.showRecent && <div className="panel recent-panel"><div className="panel-heading"><div><h3>Movimientos recientes</h3><p className="muted">Lo último que has registrado</p></div><button className="text-button" onClick={() => setTab('transactions')}>Ver historial <ChevronDown size={15} /></button></div><TransactionList items={transactions.slice(0, 5)} currency={currency} onDelete={deleteTransaction} /></div>}
          {!transactions.length && !loading && <div className="empty-hint"><Sparkles size={19} /><div><strong>Tu historia financiera empieza aquí.</strong><p>Registra tu primer ingreso o gasto para darle vida a tu resumen.</p></div><button className="button secondary" onClick={() => setModalOpen(true)}>Añadir el primero</button></div>}
        </section>}
        {tab === 'transactions' && <section className="page"><div className="page-heading"><div><span className="eyebrow">TODO EN UN SOLO LUGAR</span><h1>Movimientos</h1><p className="muted">Tu historial de ingresos y compras.</p></div><button className="button primary" onClick={() => setModalOpen(true)}><Plus size={17} /> Añadir movimiento</button></div><div className="panel transaction-panel"><div className="search-box"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por nombre, categoría o nota…" /></div><TransactionList items={filtered} currency={currency} onDelete={deleteTransaction} showDate /></div></section>}
        {tab === 'settings' && <section className="page"><div className="page-heading"><div><span className="eyebrow">TU EXPERIENCIA</span><h1>Hazlo tuyo.</h1><p className="muted">Ajusta Monetra para que se sienta como tu espacio.</p></div><span className="settings-spark"><Sparkles size={23} /></span></div><div className="settings-grid"><div className="panel setting-card"><h3>Identidad visual</h3><p className="muted">Elige el color que acompañará tu experiencia.</p><div className="swatches">{['#8b7cff', '#2878e8', '#18a77b', '#e58a45', '#dc668d', '#26364f'].map(color => <button key={color} aria-label={`Color ${color}`} className={`swatch ${preferences.accent === color ? 'selected' : ''}`} style={{ background: color }} onClick={() => setPreferences(p => ({ ...p, accent: color }))}>{preferences.accent === color && <Check size={17} />}</button>)}</div><label className="setting-label">Color personalizado<input type="color" value={preferences.accent} onChange={e => setPreferences(p => ({ ...p, accent: e.target.value }))} /></label></div><div className="panel setting-card"><h3>Tu forma de ver el dinero</h3><p className="muted">Selecciona la moneda para mostrar tus cantidades.</p><label className="setting-label">Moneda<select value={currency} onChange={e => setPreferences(p => ({ ...p, currency: e.target.value }))}><option value="USD">Dólar estadounidense (USD)</option><option value="EUR">Euro (EUR)</option><option value="GBP">Libra esterlina (GBP)</option><option value="MXN">Peso mexicano (MXN)</option><option value="COP">Peso colombiano (COP)</option><option value="PEN">Sol peruano (PEN)</option></select></label><Toggle label="Interfaz compacta" description="Reduce el espacio entre elementos." value={preferences.compact} onChange={v => setPreferences(p => ({ ...p, compact: v }))} /></div><div className="panel setting-card"><h3>Tu dashboard</h3><p className="muted">Decide qué información quieres tener a la vista.</p><Toggle label="Gráfico de actividad" description="Mostrar ingresos y gastos por mes." value={preferences.showChart} onChange={v => setPreferences(p => ({ ...p, showChart: v }))} /><Toggle label="Movimientos recientes" description="Mostrar tus últimas operaciones." value={preferences.showRecent} onChange={v => setPreferences(p => ({ ...p, showRecent: v }))} /></div><div className="panel setting-card account-card"><h3>Tu cuenta</h3><p className="muted">{session.user.email}</p><div className="account-security"><span className="privacy-dot" /> Sesión protegida por Supabase Auth</div><button className="button secondary" onClick={signOut}><LogOut size={16} /> Cerrar sesión</button></div></div></section>}
        <footer className="footer"><span>MONETRA © {new Date().getFullYear()}</span><span>Hecho para tu manera de vivir.</span></footer>
      </main>
      {modalOpen && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false) }}><form className="modal" onSubmit={addTransaction}><div className="modal-heading"><div><span className="eyebrow">REGISTRO PERSONAL</span><h2>Nuevo movimiento</h2></div><button type="button" className="icon-button" onClick={() => setModalOpen(false)}><X size={19} /></button></div><div className="type-switch"><button type="button" className={form.type === 'expense' ? 'selected expense' : ''} onClick={() => setForm(f => ({ ...f, type: 'expense' }))}><ArrowUpRight size={16} /> Gasto</button><button type="button" className={form.type === 'income' ? 'selected income' : ''} onClick={() => setForm(f => ({ ...f, type: 'income' }))}><ArrowDownLeft size={16} /> Ingreso</button></div><label>Nombre<input autoFocus value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Ej. Compra supermercado" required /></label><label>Importe<div className="amount-input"><span>$</span><input type="number" min="0.01" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00" required /></div></label><div className="form-two"><label>Categoría<select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>{categories.map(c => <option key={c}>{c}</option>)}</select></label><label>Fecha<input type="date" value={form.transaction_date} onChange={e => setForm(f => ({ ...f, transaction_date: e.target.value }))} required /></label></div><label>Nota (opcional)<textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Añade un detalle para tu historial…" rows={2} /></label><button className="button primary full" type="submit">Guardar movimiento <Check size={16} /></button></form></div>}
    </div>
  )
}

function SummaryCard({ label, value, icon, tone, note }: { label: string; value: string; icon: React.ReactNode; tone: string; note: string }) {
  return <div className="summary-card"><div className={`summary-icon ${tone}`}>{icon}</div><span className="summary-label">{label}</span><strong>{value}</strong><small>{note}</small></div>
}
function TransactionList({ items, currency, onDelete, showDate = false }: { items: Transaction[]; currency: string; onDelete: (id: string) => void; showDate?: boolean }) {
  if (!items.length) return <div className="empty-state"><div className="empty-icon"><CreditCard size={20} /></div><strong>No hay movimientos todavía</strong><p>Cuando registres una operación, aparecerá aquí.</p></div>
  return <div className="transaction-list">{items.map(item => <div className="transaction-row" key={item.id}><div className={`transaction-icon ${item.type}`} >{item.type === 'income' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}</div><div className="transaction-info"><strong>{item.title}</strong><span>{item.category}{showDate ? ` · ${new Date(`${item.transaction_date}T12:00:00`).toLocaleDateString('es-EC')}` : ''}{item.notes ? ` · ${item.notes}` : ''}</span></div><strong className={`transaction-amount ${item.type}`}>{item.type === 'income' ? '+' : '−'}{money(Number(item.amount), currency)}</strong><button className="delete-button" title="Eliminar movimiento" onClick={() => onDelete(item.id)}><Trash2 size={15} /></button></div>)}</div>
}
function Toggle({ label, description, value, onChange }: { label: string; description: string; value: boolean; onChange: (value: boolean) => void }) {
  return <div className="toggle-row"><div><strong>{label}</strong><small>{description}</small></div><button type="button" role="switch" aria-checked={value} className={`toggle ${value ? 'on' : ''}`} onClick={() => onChange(!value)}><span /></button></div>
}
function SetupScreen() {
  return <div className="setup-page"><div className="setup-card"><div className="brand"><span className="brand-mark"><Wallet size={21} /></span> monetra</div><span className="eyebrow">CASI LISTO</span><h1>Conecta tu espacio financiero.</h1><p>Para activar el registro de usuarios y guardar tus movimientos, conecta el proyecto con Supabase.</p><ol><li>Crea un proyecto en Supabase.</li><li>Ejecuta el SQL del archivo <code>supabase/schema.sql</code>.</li><li>Copia la URL del proyecto y la clave publicable en un archivo <code>.env</code>.</li><li>Reinicia el servidor de desarrollo o vuelve a desplegar en Netlify.</li></ol><div className="setup-note">No pongas nunca la clave <strong>service_role</strong> en el frontend. Usa únicamente la clave publicable (anon) y políticas RLS.</div><a className="button primary full" href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Abrir Supabase <ChevronDown size={16} /></a></div></div>
}
