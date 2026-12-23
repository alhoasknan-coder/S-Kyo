const SUPABASE_URL = 'https://pazsqjmesqdlrjxkgnzj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_nMTArAceJiyS98BmZWFchw_NH4x2i--';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const BROKER_WHATSAPP = '23276795495';

let selectedRole = 'customer';
let currentUser = null;
let planConfig = JSON.parse(localStorage.getItem('skyo_plan')) || { plan: 'A', rate: 0 };
let cart = JSON.parse(localStorage.getItem('skyo_cart')) || [];
let currencySymbol = '$';
let products = [];

const categoriesData = {
  "الجميع": [{n:"فساتين",i:"👗"},{n:"ساعات",i:"⌚"},{n:"عطور",i:"🧴"},{n:"حقائب",i:"👜"},{n:"أحذية",i:"👟"},{n:"إلكترونيات",i:"🎧"}],
  "نساء": [{n:"فساتين سهرة",i:"👗"},{n:"ملابس علوية",i:"👚"},{n:"بدلات كاجوال",i:"🧥"}],
  "رجال": [{n:"قمصان",i:"👔"},{n:"بناطيل",i:"👖"},{n:"أحذية رجالية",i:"👞"}],
  "أطفال": [{n:"ملابس أطفال",i:"🧸"},{n:"ألعاب",i:"🎮"}],
  "إلكترونيات": [{n:"ساعات ذكية",i:"⌚"},{n:"سماعات",i:"🎧"}],
  "عطور": [{n:"عطور شرقية",i:"🧴"},{n:"تجميل",i:"💄"}],
  "أحذية وحقائب": [{n:"حقائب يد",i:"👜"},{n:"أحذية كعب",i:"👠"}]
};

async function initApp() {
  const { data: { session } } = await sb.auth.getSession();
  if (session && session.user) {
    currentUser = {
      name: session.user.user_metadata?.full_name || session.user.email.split('@')[0],
      email: session.user.email,
      role: localStorage.getItem('skyo_role_' + session.user.email) || 'customer'
    };
  }
  updateUserUI();
  await loadProducts();
}

async function loadProducts() {
  const { data, error } = await sb.from('products').select('*').order('id', { ascending: false });
  if (!error && data && data.length > 0) {
    products = data;
  } else {
    products = [
      { id: 1, name: "فستان سهرة فاخر", price: 34, category: "نساء", store: "متجر الأناقة", icon: "👗" },
      { id: 2, name: "ساعة ذكية حديثة", price: 25, category: "إلكترونيات", store: "تيك ستور", icon: "⌚" },
      { id: 3, name: "عطر عود ملكي", price: 28, category: "عطور", store: "عطور الشرق", icon: "🧴" },
      { id: 4, name: "حقيبة يد نسائية", price: 19, category: "أحذية وحقائب", store: "مودا باغ", icon: "👜" }
    ];
  }
  renderProducts(products);
}

function switchPage(page) {
  ['store','cats','trends','cart','me'].forEach(p => {
    document.getElementById('page-'+p).classList.add('hidden');
    document.getElementById('nav-'+p).classList.remove('active');
  });
  document.getElementById('page-'+page).classList.remove('hidden');
  document.getElementById('nav-'+page).classList.add('active');
  document.getElementById('mainHeader').classList.toggle('hidden', page === 'me' || page === 'cart');
  if (page === 'cats') renderCategories('الجميع');
  if (page === 'trends') renderProducts(products, 'trendsProductsGrid');
  if (page === 'cart') renderCart();
}

function renderProducts(list, gridId = 'storeProductsGrid') {
  const grid = document.getElementById(gridId);
  if (!grid) return;
  if (list.length === 0) {
    grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:#777;padding:40px 0">لا توجد منتجات حالياً</p>';
    return;
  }
  grid.innerHTML = list.map(p => `
    <div class="p-card">
      ${p.img ? `<img src="${p.img}" class="p-img">` : `<div class="p-img">${p.icon || '🛍️'}</div>`}
      <div class="p-info">
        <div class="p-title">${p.name}</div>
        <div class="p-store">🏪 ${p.store}</div>
        <div class="p-bottom">
          <span class="p-price">${currencySymbol}${p.price}</span>
          <button class="p-cart" onclick="addToCart(${p.id})">+ 🛒</button>
        </div>
      </div>
    </div>
  `).join('');
}

function filterTop(cat, el) {
  if (el) {
    document.querySelectorAll('.top-tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
  }
  switchPage('store');
  renderProducts(cat === 'all' ? products : products.filter(p => p.category === cat));
}

function searchProducts() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  switchPage('store');
  renderProducts(products.filter(p => p.name.toLowerCase().includes(q) || p.store.toLowerCase().includes(q)));
}

function sortProducts(type, btn) {
  document.querySelectorAll('.pill').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  let sorted = [...products];
  if (type === 'cheap') sorted.sort((a,b) => a.price - b.price);
  if (type === 'new') sorted.reverse();
  renderProducts(sorted);
}

function renderCategories(activeCat) {
  const side = document.getElementById('catSidebar');
  const content = document.getElementById('catContent');
  side.innerHTML = Object.keys(categoriesData).map(c => `
    <div class="cat-side-item ${c === activeCat ? 'active' : ''}" onclick="renderCategories('${c}')">${c}</div>
  `).join('');
  const subs = categoriesData[activeCat] || [];
  content.innerHTML = `<h4 style="font-size:13px">${activeCat}</h4><div class="sub-grid">` +
    subs.map(s => `<div class="circle-item" onclick="filterTop('${activeCat === 'الجميع' ? 'all' : activeCat}')"><div class="circle-img">${s.i}</div><p>${s.n}</p></div>`).join('') + `</div>`;
}

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

function setRole(role) {
  selectedRole = role;
  document.getElementById('tabCust').classList.toggle('active', role === 'customer');
  document.getElementById('tabMerch').classList.toggle('active', role === 'merchant');
}

async function submitAuth(e) {
  e.preventDefault();
  const name = document.getElementById('authName').value.trim();
  const email = document.getElementById('authEmail').value.trim().toLowerCase();
  const pass = document.getElementById('authPass').value;

  localStorage.setItem('skyo_role_' + email, selectedRole);

  let { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
  if (error) {
    const res = await sb.auth.signUp({
      email,
      password: pass,
      options: { data: { full_name: name, role: selectedRole } }
    });
    if (res.error) return alert('❌ خطأ: ' + res.error.message);
    if (!res.data.session) {
      return alert('📩 تم إرسال رابط تأكيد إلى بريدك الحقيقي (' + email + '). افتح بريدك واضغط الرابط لتفعيل الحساب!');
    }
    data = res.data;
  }

  currentUser = { name, email, role: selectedRole };
  closeModal('authModal');
  updateUserUI();
  alert('✅ تم تسجيل الدخول بنجاح!');
}

async function loginWithGoogle() {
  localStorage.setItem('skyo_pending_role', selectedRole);
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin }
  });
  if (error) alert('❌ خطأ في ربط Google: تأكد من تفعيل Google Provider في إعدادات Supabase.');
}

function updateUserUI() {
  const title = document.getElementById('meUserTitle');
  const roleTxt = document.getElementById('meUserRole');
  const merchPanel = document.getElementById('merchantPanel');
  const adminPanel = document.getElementById('adminPanel');

  if (!currentUser) {
    title.innerHTML = 'تسجيل الدخول / تسجيل الاشتراك &gt;';
    roleTxt.innerText = 'يتطلب بريداً حقيقياً أو حساب Google';
    merchPanel.classList.add('hidden');
    adminPanel.classList.add('hidden');
    return;
  }

  title.innerText = currentUser.name;
  roleTxt.innerText = (currentUser.role === 'merchant' ? '🏪 حساب تاجر خاص' : '🛍️ حساب زبون') + ' • ' + currentUser.email;
  merchPanel.classList.toggle('hidden', currentUser.role !== 'merchant');
  adminPanel.classList.toggle('hidden', currentUser.email !== 'admin@skyo.com');

  const badge = document.getElementById('planBadge');
  if (planConfig.plan === 'A') {
    badge.innerText = 'الخطة أ: مجاني 0% عمولة';
    badge.style.background = '#dcfce7'; badge.style.color = '#166534';
  } else {
    badge.innerText = `الخطة ب: عمولة ${planConfig.rate}% + اشتراك`;
    badge.style.background = '#fee2e2'; badge.style.color = '#991b1b';
  }
}

function activatePlanB() {
  const rate = Number(document.getElementById('commissionInput').value);
  if (!rate || rate <= 0) return alert('أدخل نسبة مئوية صحيحة');
  planConfig = { plan: 'B', rate };
  localStorage.setItem('skyo_plan', JSON.stringify(planConfig));
  updateUserUI();
  alert('تم تفعيل الخطة ب بنجاح! نسبة العمولة: ' + rate + '%');
}

function resetPlanA() {
  planConfig = { plan: 'A', rate: 0 };
  localStorage.setItem('skyo_plan', JSON.stringify(planConfig));
  updateUserUI();
  alert('تمت العودة للخطة أ (مجاني 0%)');
}

function openPublishIfMerchant() {
  if (!currentUser) return openModal('authModal');
  if (currentUser.role !== 'merchant') return alert('هذه الميزة للتجار فقط!');
  openModal('publishModal');
}

async function publishItem(e) {
  e.preventDefault();
  if (!currentUser || currentUser.role !== 'merchant') return;
  const file = document.getElementById('pImg').files[0];
  const reader = new FileReader();
  reader.onload = async function(ev) {
    const newItem = {
      name: document.getElementById('pName').value,
      price: Number(document.getElementById('pPrice').value),
      category: document.getElementById('pCat').value,
      store: currentUser.name,
      img: ev.target.result
    };
    const { error } = await sb.from('products').insert([newItem]);
    if (error) return alert('❌ خطأ أثناء النشر: ' + error.message);
    await loadProducts();
    closeModal('publishModal');
    e.target.reset();
    alert('✅ تم نشر منتجك في السحابة ليراه كل الزبائن!');
  };
  reader.readAsDataURL(file);
}

function addToCart(id) {
  const item = products.find(p => p.id === id);
  cart.push(item);
  localStorage.setItem('skyo_cart', JSON.stringify(cart));
  document.getElementById('cartBadge').innerText = cart.length;
}

function renderCart() {
  document.getElementById('cartBadge').innerText = cart.length;
  const list = document.getElementById('cartList');
  const box = document.getElementById('checkoutBox');
  if (cart.length === 0) {
    list.innerHTML = `<div style="text-align:center;padding:50px 20px;background:#fff;border-radius:10px"><div style="font-size:48px">🛒</div><h4 style="margin:10px 0">عربة التسوق فارغة</h4><button class="btn-black" style="width:auto;padding:8px 20px" onclick="switchPage('cats')">تسوق حسب الفئات</button></div>`;
    box.classList.add('hidden');
    return;
  }
  box.classList.remove('hidden');
  list.innerHTML = cart.map((item, idx) => `<div style="background:#fff;padding:10px;border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center"><div><b>${item.name}</b><div style="font-size:11px;color:#777">🏪 ${item.store}</div></div><div><b style="color:#fa6338">${currencySymbol}${item.price}</b> <button onclick="removeCart(${idx})" style="border:none;background:none;color:red;font-weight:bold;margin-right:8px;cursor:pointer">✕</button></div></div>`).join('');
  document.getElementById('cartTotal').innerText = currencySymbol + cart.reduce((s,i) => s + i.price, 0);
}

function removeCart(idx) {
  cart.splice(idx, 1);
  localStorage.setItem('skyo_cart', JSON.stringify(cart));
  renderCart();
}

function sendOrderWhatsApp() {
  const name = document.getElementById('custName').value.trim();
  const city = document.getElementById('custCity').value.trim();
  const phone = document.getElementById('custPhone').value.trim();

  if (!name || !city || !phone) {
    return alert('⚠️ يرجى كتابة الاسم والمدينة ورقم الهاتف لإتمام الطلب.');
  }

  let total = cart.reduce((s, i) => s + i.price, 0);
  let itemsText = cart.map((item, idx) => 
    `${idx + 1}. *${item.name}* | السعر: ${currencySymbol}${item.price} | التاجر: (${item.store})`
  ).join('\n');

  let msg = `🛍️ *طلب جديد من متجر S KYO*\n` +
            `------------------------\n` +
            `👤 *الزبون:* ${name}\n` +
            `📍 *العنوان:* ${city}\n` +
            `📞 *الهاتف:* ${phone}\n` +
            `💵 *الدفع:* نقداً عند الاستلام\n` +
            `------------------------\n` +
            `📦 *المنتجات المطلوبة:*\n${itemsText}\n` +
            `------------------------\n` +
            `💰 *المجموع الكلي:* ${currencySymbol}${total}`;

  let waUrl = `https://wa.me/${BROKER_WHATSAPP}?text=${encodeURIComponent(msg)}`;
  window.location.href = waUrl;

  cart = [];
  localStorage.setItem('skyo_cart', JSON.stringify(cart));
  renderCart();
}

function updateCurrency() {
  const val = document.getElementById('regionSelect').value;
  currencySymbol = val === 'EU' ? '€' : '$';
  renderProducts(products);
}

function showInfo(title, body) {
  document.getElementById('infoTitle').innerText = title;
  document.getElementById('infoBody').innerHTML = body;
  openModal('infoModal');
}

async function logoutUser() {
  await sb.auth.signOut();
  currentUser = null;
  updateUserUI();
  alert('تم تسجيل الخروج');
}

document.getElementById('cartBadge').innerText = cart.length;
initApp();
