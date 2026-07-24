// ===== البيانات =====
let data = {
    patients: [],
    beauty: [],
    rentals: [],
    expenses: [],
    appointments: []
};

let editingId = null;
let formType = null;
let currentMonth = new Date();
let chart1 = null;
let chart2 = null;
let isLoggedIn = false;
let backupInterval = null;
let loginCredentials = { username: 'admin', password: '123456' };

// ===== تسجيل الدخول =====
function handleLogin(e) {
    e.preventDefault();
    const user = document.getElementById('loginUser').value.trim();
    const pass = document.getElementById('loginPass').value.trim();
    
    if (user === loginCredentials.username && pass === loginCredentials.password) {
        isLoggedIn = true;
        document.getElementById('loginScreen').style.display = 'none';
        document.getElementById('mainApp').style.display = 'block';
        document.getElementById('userName').textContent = user;
        
        loadData();
        renderAll();
        startAutoBackup();
        
        showToast('تم تسجيل الدخول بنجاح', 'success');
        localStorage.setItem('clinicSession', 'true');
    } else {
        showToast('اسم المستخدم أو كلمة المرور غير صحيحة', 'error');
    }
}

function handleLogout() {
    if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
        isLoggedIn = false;
        document.getElementById('loginScreen').style.display = 'flex';
        document.getElementById('mainApp').style.display = 'none';
        if (backupInterval) {
            clearInterval(backupInterval);
            backupInterval = null;
        }
        localStorage.removeItem('clinicSession');
        showToast('تم تسجيل الخروج', 'warning');
    }
}

// ===== تعديل بيانات الدخول =====
function openLoginSettings() {
    document.getElementById('newUsername').value = loginCredentials.username;
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmPassword').value = '';
    document.getElementById('loginSettingsModal').classList.add('show');
}

function closeLoginSettings() {
    document.getElementById('loginSettingsModal').classList.remove('show');
}

function saveLoginSettings(e) {
    e.preventDefault();
    const newUser = document.getElementById('newUsername').value.trim();
    const newPass = document.getElementById('newPassword').value.trim();
    const confirmPass = document.getElementById('confirmPassword').value.trim();
    
    if (!newUser || !newPass) {
        showToast('يرجى ملء جميع الحقول', 'error');
        return;
    }
    
    if (newPass !== confirmPass) {
        showToast('كلمة المرور غير متطابقة', 'error');
        return;
    }
    
    if (newPass.length < 4) {
        showToast('كلمة المرور يجب أن تكون 4 أحرف على الأقل', 'error');
        return;
    }
    
    loginCredentials.username = newUser;
    loginCredentials.password = newPass;
    
    // تحديث اسم المستخدم في الواجهة
    document.getElementById('userName').textContent = newUser;
    
    // تحديث التلميح في شاشة الدخول
    document.getElementById('loginHint').textContent = `المستخدم: ${newUser} | كلمة المرور: ${'*'.repeat(newPass.length)}`;
    
    localStorage.setItem('clinicCredentials', JSON.stringify(loginCredentials));
    
    closeLoginSettings();
    showToast('تم تحديث بيانات الدخول بنجاح ✅', 'success');
}

// ===== TOAST =====
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'toast show ' + type;
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ===== تحميل البيانات =====
function loadData() {
    // تحميل بيانات الدخول
    const savedCreds = localStorage.getItem('clinicCredentials');
    if (savedCreds) {
        try {
            loginCredentials = JSON.parse(savedCreds);
            document.getElementById('loginHint').textContent = 
                `المستخدم: ${loginCredentials.username} | كلمة المرور: ${'*'.repeat(loginCredentials.password.length)}`;
        } catch (e) {}
    }
    
    const saved = localStorage.getItem('clinicData');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            data = parsed;
        } catch (e) {
            seedData();
        }
    } else {
        seedData();
    }
}

function seedData() {
    data.patients = [
        { id: '1', name: 'أحمد محمد', phone: '0501234567', age: 35, gender: 'ذكر', totalAmount: 2000, paidAmount: 1500, remaining: 500 },
        { id: '2', name: 'سارة علي', phone: '0559876543', age: 28, gender: 'أنثى', totalAmount: 1500, paidAmount: 1500, remaining: 0 }
    ];
    data.beauty = [
        { id: '1', name: 'نورة خالد', phone: '0567890123', age: 32, service: 'تبييض بشرة', progress: 60, totalAmount: 1200, paidAmount: 900, remaining: 300 },
        { id: '2', name: 'ريم سعود', phone: '0543210987', age: 25, service: 'ماسك مغذي', progress: 100, totalAmount: 800, paidAmount: 800, remaining: 0 }
    ];
    data.rentals = [
        { id: '1', clinic: 'عيادة رقم 1', tenant: 'د. خالد', phone: '0523456789', date: '2024-01-15', startTime: '09:00', endTime: '12:00', hours: 3, pricePerHour: 200, totalPrice: 600, status: 'مدفوع' },
        { id: '2', clinic: 'عيادة رقم 2', tenant: 'د. نورة', phone: '0576543210', date: '2024-01-20', startTime: '14:00', endTime: '17:00', hours: 3, pricePerHour: 250, totalPrice: 750, status: 'متبقي' }
    ];
    data.expenses = [
        { id: '1', category: 'رواتب', amount: 10000, date: '2024-01-01', description: 'رواتب الموظفين' },
        { id: '2', category: 'مواد طبية', amount: 2500, date: '2024-01-05', description: 'مواد طبية' }
    ];
    saveData();
}

function saveData() {
    localStorage.setItem('clinicData', JSON.stringify(data));
    const now = new Date().toLocaleString('ar-SA');
    document.getElementById('lastBackupTime').textContent = 'آخر نسخة: ' + now;
}

// ===== النسخ الاحتياطي =====
function startAutoBackup() {
    if (backupInterval) clearInterval(backupInterval);
    backupInterval = setInterval(() => {
        const backup = {
            data: data,
            credentials: loginCredentials,
            timestamp: new Date().toISOString(),
            version: '1.0'
        };
        localStorage.setItem('clinicBackup', JSON.stringify(backup));
        console.log('✅ نسخة احتياطية تلقائية تم حفظها');
    }, 300000);
}

function exportData() {
    const exportData = {
        data: data,
        credentials: loginCredentials,
        exportDate: new Date().toISOString(),
        version: '1.0',
        appName: 'Unique Dental Clinic'
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `unique_dental_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('تم تصدير البيانات بنجاح', 'success');
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            if (imported.data) {
                data = imported.data;
                if (imported.credentials) {
                    loginCredentials = imported.credentials;
                    localStorage.setItem('clinicCredentials', JSON.stringify(loginCredentials));
                }
                saveData();
                renderAll();
                showToast('تم استيراد البيانات بنجاح', 'success');
            } else {
                showToast('ملف غير صحيح', 'error');
            }
        } catch (err) {
            showToast('خطأ في قراءة الملف', 'error');
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

function restoreBackup() {
    const backup = localStorage.getItem('clinicBackup');
    if (!backup) {
        showToast('لا توجد نسخة احتياطية', 'warning');
        return;
    }
    
    if (!confirm('سيتم استعادة آخر نسخة احتياطية. هل أنت متأكد؟')) return;
    
    try {
        const parsed = JSON.parse(backup);
        if (parsed.data) {
            data = parsed.data;
            if (parsed.credentials) {
                loginCredentials = parsed.credentials;
                localStorage.setItem('clinicCredentials', JSON.stringify(loginCredentials));
            }
            saveData();
            renderAll();
            showToast('تم استعادة النسخة الاحتياطية بنجاح', 'success');
        }
    } catch (err) {
        showToast('خطأ في استعادة النسخة', 'error');
    }
}

// ===== التحقق من التكرار =====
function isDuplicate(type, phone, excludeId = null) {
    let items = [];
    if (type === 'patient') items = data.patients;
    else if (type === 'beauty') items = data.beauty;
    else if (type === 'rental') items = data.rentals;
    
    return items.some(item => item.phone === phone && item.id !== excludeId);
}

// ===== التحقق من تعارض المواعيد =====
function isRentalConflict(date, startTime, endTime, clinic, excludeId = null) {
    return data.rentals.some(rental => {
        if (rental.id === excludeId) return false;
        if (rental.date !== date) return false;
        if (rental.clinic !== clinic) return false;
        
        // التحقق من تداخل الوقت
        const s1 = startTime;
        const e1 = endTime;
        const s2 = rental.startTime;
        const e2 = rental.endTime;
        
        // تداخل إذا: s1 < e2 && s2 < e1
        return s1 < e2 && s2 < e1;
    });
}

// ===== عرض البيانات =====
function renderAll() {
    updateStats();
    renderPatients();
    renderBeauty();
    renderRentals();
    renderExpenses();
    renderCalendar();
    updateCharts();
    updateReports();
}

function updateStats() {
    document.getElementById('dentalCount').textContent = data.patients.length;
    document.getElementById('beautyCount').textContent = data.beauty.length;
    
    const today = new Date().toISOString().split('T')[0];
    const todayRentals = data.rentals.filter(r => r.date === today);
    document.getElementById('todayAppointments').textContent = todayRentals.length;
    
    let total = 0;
    data.patients.forEach(p => total += p.remaining || 0);
    data.beauty.forEach(b => total += b.remaining || 0);
    data.rentals.forEach(r => total += r.totalPrice || 0);
    document.getElementById('totalRevenue').textContent = '$' + total.toLocaleString();
}

function renderPatients() {
    const tbody = document.getElementById('patientsTable');
    if (data.patients.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:40px;color:var(--text-secondary)">لا يوجد مرضى</td></tr>';
        return;
    }
    tbody.innerHTML = data.patients.map((p, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${p.name}</td>
            <td>${p.phone}</td>
            <td>${p.age}</td>
            <td>${p.gender}</td>
            <td>$${p.totalAmount || 0}</td>
            <td>$${p.paidAmount || 0}</td>
            <td style="color:${p.remaining > 0 ? 'var(--danger)' : 'var(--success)'}">$${p.remaining || 0}</td>
            <td>
                <button class="btn-edit" onclick="editItem('patient','${p.id}')"><i class="fas fa-edit"></i></button>
                <button class="btn-delete" onclick="deleteItem('patient','${p.id}')"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function renderBeauty() {
    const tbody = document.getElementById('beautyTable');
    if (data.beauty.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:40px;color:var(--text-secondary)">لا يوجد عملاء</td></tr>';
        return;
    }
    tbody.innerHTML = data.beauty.map((b, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${b.name}</td>
            <td>${b.phone}</td>
            <td>${b.service}</td>
            <td>
                <div style="display:flex;align-items:center;gap:8px;">
                    <div style="flex:1;height:6px;background:var(--bg-primary);border-radius:3px;overflow:hidden;">
                        <div style="width:${b.progress || 0}%;height:100%;background:var(--primary);border-radius:3px;"></div>
                    </div>
                    <span style="font-size:12px;">${b.progress || 0}%</span>
                </div>
            </td>
            <td>$${b.totalAmount || 0}</td>
            <td>$${b.paidAmount || 0}</td>
            <td style="color:${b.remaining > 0 ? 'var(--danger)' : 'var(--success)'}">$${b.remaining || 0}</td>
            <td>
                <button class="btn-edit" onclick="editItem('beauty','${b.id}')"><i class="fas fa-edit"></i></button>
                <button class="btn-delete" onclick="deleteItem('beauty','${b.id}')"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function renderRentals() {
    const tbody = document.getElementById('rentalTable');
    if (data.rentals.length === 0) {
        tbody.innerHTML = '<tr><td colspan="12" style="text-align:center;padding:40px;color:var(--text-secondary)">لا يوجد حجوزات</td></tr>';
        return;
    }
    tbody.innerHTML = data.rentals.map((r, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${r.clinic || 'عيادة'}</td>
            <td>${r.tenant}</td>
            <td>${r.phone}</td>
            <td>${r.date}</td>
            <td>${r.startTime || '09:00'}</td>
            <td>${r.endTime || '12:00'}</td>
            <td>${r.hours || 0}</td>
            <td>$${r.pricePerHour || 0}</td>
            <td>$${r.totalPrice || 0}</td>
            <td><span style="color:${r.status === 'مدفوع' ? 'var(--success)' : 'var(--warning)'}">${r.status}</span></td>
            <td>
                <button class="btn-edit" onclick="editItem('rental','${r.id}')"><i class="fas fa-edit"></i></button>
                <button class="btn-delete" onclick="deleteItem('rental','${r.id}')"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function renderExpenses() {
    const tbody = document.getElementById('expensesTable');
    if (data.expenses.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;color:var(--text-secondary)">لا يوجد مصروفات</td></tr>';
        return;
    }
    tbody.innerHTML = data.expenses.map((e, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${e.category}</td>
            <td>$${e.amount}</td>
            <td>${e.date}</td>
            <td>${e.description}</td>
            <td>
                <button class="btn-edit" onclick="editItem('expense','${e.id}')"><i class="fas fa-edit"></i></button>
                <button class="btn-delete" onclick="deleteItem('expense','${e.id}')"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

// ===== CHARTS =====
function updateCharts() {
    const ctx1 = document.getElementById('revenueChart')?.getContext('2d');
    const ctx2 = document.getElementById('expenseChart')?.getContext('2d');
    if (!ctx1 || !ctx2) return;

    const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو'];
    const revenues = [12000, 15000, 18000, 22000, 20000, 25000];
    const expenses = [8000, 10000, 12000, 15000, 13000, 18000];

    if (chart1) chart1.destroy();
    if (chart2) chart2.destroy();

    chart1 = new Chart(ctx1, {
        type: 'bar',
        data: {
            labels: months,
            datasets: [{
                label: 'الإيرادات',
                data: revenues,
                backgroundColor: 'rgba(13,148,136,0.7)',
                borderColor: '#0D9488',
                borderWidth: 2,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { callback: v => '$' + v } } }
        }
    });

    chart2 = new Chart(ctx2, {
        type: 'line',
        data: {
            labels: months,
            datasets: [{
                label: 'المصروفات',
                data: expenses,
                backgroundColor: 'rgba(239,68,68,0.1)',
                borderColor: '#EF4444',
                borderWidth: 3,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { callback: v => '$' + v } } }
        }
    });
}

// ===== CALENDAR =====
function renderCalendar() {
    const grid = document.getElementById('calendarGrid');
    const eventsDiv = document.getElementById('calendarEvents');
    const monthNames = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    
    document.getElementById('currentMonth').textContent = `${monthNames[month]} ${year}`;
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    let html = '';
    const dayNames = ['أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
    dayNames.forEach(d => html += `<div class="day-name">${d}</div>`);
    
    for (let i = firstDay; i > 0; i--) {
        html += `<div class="day other-month">${daysInPrevMonth - i + 1}</div>`;
    }
    
    const today = new Date().toISOString().split('T')[0];
    
    for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(i).padStart(2,'0')}`;
        const hasRental = data.rentals.some(r => r.date === dateStr);
        const isToday = dateStr === today;
        let classes = 'day';
        if (hasRental) classes += ' has-event';
        if (isToday) classes += ' has-rental';
        html += `<div class="${classes}" onclick="showDayDetails('${dateStr}')">${i}</div>`;
    }
    
    const totalDays = firstDay + daysInMonth;
    const remainingDays = (7 - (totalDays % 7)) % 7;
    for (let i = 1; i <= remainingDays; i++) {
        html += `<div class="day other-month">${i}</div>`;
    }
    
    grid.innerHTML = html;
    
    // عرض أحداث اليوم
    const todayRentals = data.rentals.filter(r => r.date === today);
    if (todayRentals.length > 0) {
        eventsDiv.innerHTML = `<strong>📅 حجوزات اليوم (${today}):</strong><br>` +
            todayRentals.map(r => 
                `• ${r.clinic || 'عيادة'} - ${r.tenant} (${r.startTime} - ${r.endTime})`
            ).join('<br>');
    } else {
        eventsDiv.innerHTML = `<strong>📅 لا توجد حجوزات اليوم</strong>`;
    }
}

function changeMonth(delta) {
    currentMonth.setMonth(currentMonth.getMonth() + delta);
    renderCalendar();
}

function showDayDetails(date) {
    const events = data.rentals.filter(r => r.date === date);
    if (events.length === 0) {
        showToast('لا توجد حجوزات في هذا اليوم', 'warning');
        return;
    }
    let msg = `📅 حجوزات ${date}:\n${'='.repeat(30)}\n`;
    events.forEach((e, i) => {
        msg += `${i+1}. ${e.clinic || 'عيادة'} - ${e.tenant}\n`;
        msg += `   ⏰ ${e.startTime} - ${e.endTime} (${e.hours} ساعات)\n`;
        msg += `   💰 $${e.totalPrice}\n\n`;
    });
    alert(msg);
}

// ===== FORM =====
function openForm(type, editData = null) {
    formType = type;
    editingId = editData?.id || null;
    
    const titles = {
        patient: editData ? 'تعديل مريض' : 'إضافة مريض جديد',
        beauty: editData ? 'تعديل عميل' : 'إضافة عميل جديد',
        rental: editData ? 'تعديل حجز' : 'إضافة حجز جديد',
        expense: editData ? 'تعديل مصروف' : 'إضافة مصروف جديد'
    };
    document.getElementById('formTitle').textContent = titles[type] || 'إضافة جديد';
    
    let fields = '';
    if (type === 'patient') {
        fields = `
            <div class="form-group"><label>الاسم الكامل <span class="required">*</span></label>
                <input type="text" id="f_name" value="${editData?.name||''}" required /></div>
            <div class="form-group"><label>رقم الهاتف <span class="required">*</span></label>
                <input type="text" id="f_phone" value="${editData?.phone||''}" required />
                <div class="field-hint">يجب أن يكون رقم الهاتف فريداً</div></div>
            <div class="form-group"><label>العمر <span class="required">*</span></label>
                <input type="number" id="f_age" value="${editData?.age||''}" required /></div>
            <div class="form-group"><label>الجنس</label>
                <select id="f_gender">
                    <option value="ذكر" ${editData?.gender === 'ذكر' ? 'selected' : ''}>ذكر</option>
                    <option value="أنثى" ${editData?.gender === 'أنثى' ? 'selected' : ''}>أنثى</option>
                </select></div>
            <div class="form-group"><label>المبلغ الكلي ($) <span class="required">*</span></label>
                <input type="number" id="f_total" value="${editData?.totalAmount||0}" required min="0" step="0.01" oninput="calculateRemaining('patient')" /></div>
            <div class="form-group"><label>المبلغ المدفوع ($)</label>
                <input type="number" id="f_paid" value="${editData?.paidAmount||0}" min="0" step="0.01" oninput="calculateRemaining('patient')" /></div>
            <div class="form-group"><label>المبلغ المتبقي ($)</label>
                <input type="number" id="f_remaining" value="${editData?.remaining||0}" readonly style="background:var(--bg-primary);" /></div>
        `;
    } else if (type === 'beauty') {
        fields = `
            <div class="form-group"><label>الاسم الكامل <span class="required">*</span></label>
                <input type="text" id="f_name" value="${editData?.name||''}" required /></div>
            <div class="form-group"><label>رقم الهاتف <span class="required">*</span></label>
                <input type="text" id="f_phone" value="${editData?.phone||''}" required />
                <div class="field-hint">يجب أن يكون رقم الهاتف فريداً</div></div>
            <div class="form-group"><label>الخدمة <span class="required">*</span></label>
                <input type="text" id="f_service" value="${editData?.service||''}" required /></div>
            <div class="form-group"><label>التقدم (%)</label>
                <input type="number" id="f_progress" value="${editData?.progress||0}" min="0" max="100" /></div>
            <div class="form-group"><label>المبلغ الكلي ($) <span class="required">*</span></label>
                <input type="number" id="f_total" value="${editData?.totalAmount||0}" required min="0" step="0.01" oninput="calculateRemaining('beauty')" /></div>
            <div class="form-group"><label>المبلغ المدفوع ($)</label>
                <input type="number" id="f_paid" value="${editData?.paidAmount||0}" min="0" step="0.01" oninput="calculateRemaining('beauty')" /></div>
            <div class="form-group"><label>المبلغ المتبقي ($)</label>
                <input type="number" id="f_remaining" value="${editData?.remaining||0}" readonly style="background:var(--bg-primary);" /></div>
        `;
    } else if (type === 'rental') {
        const today = new Date().toISOString().split('T')[0];
        fields = `
            <div class="form-group"><label>رقم العيادة <span class="required">*</span></label>
                <select id="f_clinic" required>
                    <option value="عيادة رقم 1" ${editData?.clinic === 'عيادة رقم 1' ? 'selected' : ''}>عيادة رقم 1</option>
                    <option value="عيادة رقم 2" ${editData?.clinic === 'عيادة رقم 2' ? 'selected' : ''}>عيادة رقم 2</option>
                    <option value="عيادة رقم 3" ${editData?.clinic === 'عيادة رقم 3' ? 'selected' : ''}>عيادة رقم 3</option>
                    <option value="عيادة رقم 4" ${editData?.clinic === 'عيادة رقم 4' ? 'selected' : ''}>عيادة رقم 4</option>
                    <option value="عيادة رقم 5" ${editData?.clinic === 'عيادة رقم 5' ? 'selected' : ''}>عيادة رقم 5</option>
                </select></div>
            <div class="form-group"><label>اسم المستأجر <span class="required">*</span></label>
                <input type="text" id="f_tenant" value="${editData?.tenant||''}" required /></div>
            <div class="form-group"><label>رقم الهاتف <span class="required">*</span></label>
                <input type="text" id="f_phone" value="${editData?.phone||''}" required /></div>
            <div class="form-group"><label>التاريخ <span class="required">*</span></label>
                <input type="date" id="f_date" value="${editData?.date||today}" required onchange="checkConflict()" /></div>
            <div class="form-group"><label>وقت البداية <span class="required">*</span></label>
                <input type="time" id="f_start" value="${editData?.startTime||'09:00'}" required onchange="calculateHours(); checkConflict();" /></div>
            <div class="form-group"><label>وقت النهاية <span class="required">*</span></label>
                <input type="time" id="f_end" value="${editData?.endTime||'12:00'}" required onchange="calculateHours(); checkConflict();" /></div>
            <div class="form-group"><label>عدد الساعات</label>
                <input type="number" id="f_hours" value="${editData?.hours||0}" readonly style="background:var(--bg-primary);" /></div>
            <div class="form-group"><label>سعر الساعة ($) <span class="required">*</span></label>
                <input type="number" id="f_pricePerHour" value="${editData?.pricePerHour||200}" required min="0" step="0.01" oninput="calculateTotal()" /></div>
            <div class="form-group"><label>الإجمالي ($)</label>
                <input type="number" id="f_totalPrice" value="${editData?.totalPrice||0}" readonly style="background:var(--bg-primary);" /></div>
            <div class="form-group"><label>الحالة</label>
                <select id="f_status">
                    <option value="مدفوع" ${editData?.status === 'مدفوع' ? 'selected' : ''}>مدفوع</option>
                    <option value="متبقي" ${editData?.status === 'متبقي' ? 'selected' : ''}>متبقي</option>
                    <option value="متأخر" ${editData?.status === 'متأخر' ? 'selected' : ''}>متأخر</option>
                </select></div>
            <div id="conflictWarning" style="display:none;background:var(--danger);color:#fff;padding:12px;border-radius:8px;margin-top:8px;">
                ⚠️ هذا الوقت محجوز مسبقاً في نفس العيادة! يرجى اختيار وقت آخر.
            </div>
        `;
    } else if (type === 'expense') {
        fields = `
            <div class="form-group"><label>التصنيف <span class="required">*</span></label>
                <select id="f_category">
                    <option value="رواتب" ${editData?.category === 'رواتب' ? 'selected' : ''}>رواتب</option>
                    <option value="مواد طبية" ${editData?.category === 'مواد طبية' ? 'selected' : ''}>مواد طبية</option>
                    <option value="كهرباء" ${editData?.category === 'كهرباء' ? 'selected' : ''}>كهرباء</option>
                    <option value="إنترنت" ${editData?.category === 'إنترنت' ? 'selected' : ''}>إنترنت</option>
                    <option value="إيجار" ${editData?.category === 'إيجار' ? 'selected' : ''}>إيجار</option>
                    <option value="صيانة" ${editData?.category === 'صيانة' ? 'selected' : ''}>صيانة</option>
                    <option value="تسويق" ${editData?.category === 'تسويق' ? 'selected' : ''}>تسويق</option>
                    <option value="أخرى" ${editData?.category === 'أخرى' ? 'selected' : ''}>أخرى</option>
                </select></div>
            <div class="form-group"><label>المبلغ ($) <span class="required">*</span></label>
                <input type="number" id="f_amount" value="${editData?.amount||0}" required min="0" step="0.01" /></div>
            <div class="form-group"><label>التاريخ <span class="required">*</span></label>
                <input type="date" id="f_date" value="${editData?.date||''}" required /></div>
            <div class="form-group"><label>الوصف</label>
                <input type="text" id="f_description" value="${editData?.description||''}" /></div>
        `;
    }
    
    document.getElementById('formFields').innerHTML = fields;
    document.getElementById('formModal').classList.add('show');
    
    // حساب القيم الأولية
    if (type === 'rental') {
        setTimeout(() => {
            calculateHours();
            calculateTotal();
        }, 100);
    }
}

function calculateHours() {
    const start = document.getElementById('f_start')?.value;
    const end = document.getElementById('f_end')?.value;
    if (start && end) {
        const s = start.split(':').map(Number);
        const e = end.split(':').map(Number);
        let hours = (e[0] - s[0]) + (e[1] - s[1]) / 60;
        if (hours < 0) hours += 24;
        document.getElementById('f_hours').value = hours.toFixed(1);
        calculateTotal();
    }
}

function calculateTotal() {
    const hours = parseFloat(document.getElementById('f_hours')?.value) || 0;
    const price = parseFloat(document.getElementById('f_pricePerHour')?.value) || 0;
    document.getElementById('f_totalPrice').value = (hours * price).toFixed(2);
}

function calculateRemaining(type) {
    const total = parseFloat(document.getElementById('f_total')?.value) || 0;
    const paid = parseFloat(document.getElementById('f_paid')?.value) || 0;
    const remaining = total - paid;
    const fRemaining = document.getElementById('f_remaining');
    if (fRemaining) {
        fRemaining.value = remaining >= 0 ? remaining : 0;
    }
}

function checkConflict() {
    const warning = document.getElementById('conflictWarning');
    if (!warning) return;
    
    const date = document.getElementById('f_date')?.value;
    const start = document.getElementById('f_start')?.value;
    const end = document.getElementById('f_end')?.value;
    const clinic = document.getElementById('f_clinic')?.value;
    
    if (date && start && end && clinic) {
        if (start >= end) {
            warning.style.display = 'block';
            warning.textContent = '⚠️ وقت النهاية يجب أن يكون بعد وقت البداية!';
            return;
        }
        
        const hasConflict = isRentalConflict(date, start, end, clinic, editingId);
        if (hasConflict) {
            warning.style.display = 'block';
            warning.textContent = '⚠️ هذا الوقت محجوز مسبقاً في نفس العيادة! يرجى اختيار وقت أو عيادة أخرى.';
        } else {
            warning.style.display = 'none';
        }
    }
}

function saveForm(e) {
    e.preventDefault();
    
    const getVal = (id) => document.getElementById(id)?.value || '';
    const phone = getVal('f_phone');
    
    // التحقق من التكرار للأرقام
    if (formType === 'patient' || formType === 'beauty') {
        if (isDuplicate(formType, phone, editingId)) {
            showToast('⚠️ هذا الرقم مسجل مسبقاً! يرجى استخدام رقم آخر.', 'error');
            return;
        }
    }
    
    // التحقق من تعارض المواعيد للحجوزات
    if (formType === 'rental') {
        const date = getVal('f_date');
        const start = getVal('f_start');
        const end = getVal('f_end');
        const clinic = getVal('f_clinic');
        
        if (start >= end) {
            showToast('⚠️ وقت النهاية يجب أن يكون بعد وقت البداية!', 'error');
            return;
        }
        
        if (isRentalConflict(date, start, end, clinic, editingId)) {
            showToast('⚠️ هذا الوقت محجوز مسبقاً! يرجى اختيار وقت أو عيادة أخرى.', 'error');
            return;
        }
    }
    
    let item = { id: editingId || Date.now().toString() };
    
    if (formType === 'patient') {
        const total = parseFloat(getVal('f_total')) || 0;
        const paid = parseFloat(getVal('f_paid')) || 0;
        item.name = getVal('f_name');
        item.phone = phone;
        item.age = parseInt(getVal('f_age')) || 0;
        item.gender = getVal('f_gender');
        item.totalAmount = total;
        item.paidAmount = paid;
        item.remaining = total - paid;
        
        if (editingId) {
            const idx = data.patients.findIndex(p => p.id === editingId);
            if (idx !== -1) data.patients[idx] = item;
        } else {
            data.patients.push(item);
        }
    } else if (formType === 'beauty') {
        const total = parseFloat(getVal('f_total')) || 0;
        const paid = parseFloat(getVal('f_paid')) || 0;
        item.name = getVal('f_name');
        item.phone = phone;
        item.service = getVal('f_service');
        item.progress = parseInt(getVal('f_progress')) || 0;
        item.totalAmount = total;
        item.paidAmount = paid;
        item.remaining = total - paid;
        
        if (editingId) {
            const idx = data.beauty.findIndex(b => b.id === editingId);
            if (idx !== -1) data.beauty[idx] = item;
        } else {
            data.beauty.push(item);
        }
    } else if (formType === 'rental') {
        const hours = parseFloat(getVal('f_hours')) || 0;
        const pricePerHour = parseFloat(getVal('f_pricePerHour')) || 0;
        item.clinic = getVal('f_clinic');
        item.tenant = getVal('f_tenant');
        item.phone = phone;
        item.date = getVal('f_date');
        item.startTime = getVal('f_start');
        item.endTime = getVal('f_end');
        item.hours = hours;
        item.pricePerHour = pricePerHour;
        item.totalPrice = hours * pricePerHour;
        item.status = getVal('f_status');
        
        if (editingId) {
            const idx = data.rentals.findIndex(r => r.id === editingId);
            if (idx !== -1) data.rentals[idx] = item;
        } else {
            data.rentals.push(item);
        }
    } else if (formType === 'expense') {
        item.category = getVal('f_category');
        item.amount = parseFloat(getVal('f_amount')) || 0;
        item.date = getVal('f_date');
        item.description = getVal('f_description');
        
        if (editingId) {
            const idx = data.expenses.findIndex(e => e.id === editingId);
            if (idx !== -1) data.expenses[idx] = item;
        } else {
            data.expenses.push(item);
        }
    }
    
    saveData();
    renderAll();
    closeModal();
    showToast('تم الحفظ بنجاح ✅', 'success');
}

function editItem(type, id) {
    let item = null;
    if (type === 'patient') item = data.patients.find(p => p.id === id);
    else if (type === 'beauty') item = data.beauty.find(b => b.id === id);
    else if (type === 'rental') item = data.rentals.find(r => r.id === id);
    else if (type === 'expense') item = data.expenses.find(e => e.id === id);
    if (item) openForm(type, item);
}

function deleteItem(type, id) {
    if (!confirm('هل أنت متأكد من الحذف؟ هذا الإجراء لا يمكن التراجع عنه.')) return;
    
    if (type === 'patient') data.patients = data.patients.filter(p => p.id !== id);
    else if (type === 'beauty') data.beauty = data.beauty.filter(b => b.id !== id);
    else if (type === 'rental') data.rentals = data.rentals.filter(r => r.id !== id);
    else if (type === 'expense') data.expenses = data.expenses.filter(e => e.id !== id);
    
    saveData();
    renderAll();
    showToast('تم الحذف بنجاح 🗑️', 'warning');
}

function closeModal() {
    document.getElementById('formModal').classList.remove('show');
    editingId = null;
}

// ===== PAGES =====
function showPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById('page-' + page);
    if (target) target.classList.add('active');
    
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => {
        if (n.textContent.trim().includes(getPageTitle(page))) n.classList.add('active');
    });
    
    const titles = {
        dashboard: 'لوحة التحكم',
        dental: 'عيادة الأسنان',
        beauty: 'عيادة التجميل',
        rental: 'تأجير العيادات',
        calendar: 'التقويم',
        expenses: 'المصروفات',
        reports: 'التقارير',
        backup: 'النسخ الاحتياطي',
        settings: 'الإعدادات'
    };
    document.getElementById('pageTitle').textContent = titles[page] || page;
    
    if (page === 'reports') updateReports();
}

function getPageTitle(page) {
    const titles = {
        dashboard:'لوحة التحكم',
        dental:'عيادة الأسنان',
        beauty:'عيادة التجميل',
        rental:'تأجير العيادات',
        calendar:'التقويم',
        expenses:'المصروفات',
        reports:'التقارير',
        backup:'النسخ الاحتياطي',
        settings:'الإعدادات'
    };
    return titles[page] || page;
}

// ===== REPORTS =====
function updateReports() {
    document.getElementById('totalPatients').textContent = data.patients.length;
    document.getElementById('totalBeauty').textContent = data.beauty.length;
    
    let totalRevenue = 0;
    data.patients.forEach(p => totalRevenue += p.totalAmount || 0);
    data.beauty.forEach(b => totalRevenue += b.totalAmount || 0);
    data.rentals.forEach(r => totalRevenue += r.totalPrice || 0);
    document.getElementById('totalRevenueReport').textContent = '$' + totalRevenue.toLocaleString();
    
    let totalExpenses = 0;
    data.expenses.forEach(e => totalExpenses += e.amount || 0);
    document.getElementById('totalExpensesReport').textContent = '$' + totalExpenses.toLocaleString();
    
    document.getElementById('netProfit').textContent = '$' + (totalRevenue - totalExpenses).toLocaleString();
    
    const services = {};
    data.beauty.forEach(b => {
        services[b.service] = (services[b.service] || 0) + 1;
    });
    let topService = '-';
    let maxCount = 0;
    for (const [service, count] of Object.entries(services)) {
        if (count > maxCount) {
            maxCount = count;
            topService = service;
        }
    }
    document.getElementById('topService').textContent = topService;
}

// ===== THEME =====
function toggleTheme() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    const check = document.getElementById('darkModeCheck');
    if (check) check.checked = isDark;
}

// ===== LANGUAGE =====
function setLanguage(lang) {
    document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
    if (lang === 'ar') {
        const btn = document.getElementById('langAr');
        if (btn) btn.classList.add('active');
        document.documentElement.dir = 'rtl';
        document.documentElement.lang = 'ar';
        const select = document.getElementById('langSelect');
        if (select) select.value = 'ar';
    } else {
        const btn = document.getElementById('langEn');
        if (btn) btn.classList.add('active');
        document.documentElement.dir = 'ltr';
        document.documentElement.lang = 'en';
        const select = document.getElementById('langSelect');
        if (select) select.value = 'en';
    }
    localStorage.setItem('lang', lang);
}

// ===== SIDEBAR =====
function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

// ===== CLEAR =====
function clearAll() {
    if (!confirm('⚠️ هل أنت متأكد من حذف جميع البيانات؟')) return;
    if (!confirm('تأكيد نهائي؟ هذا الإجراء لا يمكن التراجع عنه.')) return;
    
    data = { patients: [], beauty: [], rentals: [], expenses: [], appointments: [] };
    saveData();
    renderAll();
    showToast('تم حذف جميع البيانات', 'warning');
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', function() {
    loadData();
    
    // التحقق من جلسة سابقة
    if (localStorage.getItem('clinicSession') === 'true') {
        document.getElementById('loginUser').value = loginCredentials.username;
        document.getElementById('loginPass').value = loginCredentials.password;
        document.getElementById('loginForm').dispatchEvent(new Event('submit'));
    }
    
    // استعادة الثيم
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark');
        const check = document.getElementById('darkModeCheck');
        if (check) check.checked = true;
    }
    
    // استعادة اللغة
    const lang = localStorage.getItem('lang') || 'ar';
    setLanguage(lang);
});

// ===== EXPOSE GLOBALLY =====
window.showPage = showPage;
window.openForm = openForm;
window.editItem = editItem;
window.deleteItem = deleteItem;
window.closeModal = closeModal;
window.saveForm = saveForm;
window.toggleSidebar = toggleSidebar;
window.toggleTheme = toggleTheme;
window.setLanguage = setLanguage;
window.handleLogin = handleLogin;
window.handleLogout = handleLogout;
window.openLoginSettings = openLoginSettings;
window.closeLoginSettings = closeLoginSettings;
window.saveLoginSettings = saveLoginSettings;
window.exportData = exportData;
window.importData = importData;
window.restoreBackup = restoreBackup;
window.clearAll = clearAll;
window.changeMonth = changeMonth;
window.showDayDetails = showDayDetails;
window.calculateHours = calculateHours;
window.calculateTotal = calculateTotal;
window.calculateRemaining = calculateRemaining;
window.checkConflict = checkConflict;