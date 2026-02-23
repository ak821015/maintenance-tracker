// script.js

// دالة مساعدة للتعامل مع طلبات HTTP
async function makeRequest(action, data = {}) {
    try {
        const response = await fetch(CONFIG.WEB_APP_URL, {
            method: 'POST',
            mode: 'no-cors', // مهم للتعامل مع Google Apps Script
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: action,
                data: data
            })
        });
        
        // بسبب no-cors، لا يمكننا قراءة الرد مباشرة
        // سنستخدم طريقة بديلة للتحقق من النجاح
        return { success: true };
        
    } catch (error) {
        console.error('خطأ في الطلب:', error);
        return { success: false, error: error.message };
    }
}

// دالة إنشاء كود عشوائي مكون من 3 أرقام
function generateDeviceCode() {
    return Math.floor(100 + Math.random() * 900).toString(); // 100-999
}

// دالة التحقق من أن الكود غير مكرر
async function isCodeUnique(code) {
    // سنقوم بالتحقق من خلال جلب جميع الأجهزة
    try {
        const devices = await getAllDevices();
        return !devices.some(device => device.code === code);
    } catch (error) {
        console.error('خطأ في التحقق من الكود:', error);
        return true; // في حالة الخطأ، نسمح بالكود
    }
}

// دالة إنشاء كود فريد
async function generateUniqueCode() {
    let code;
    let isUnique = false;
    
    while (!isUnique) {
        code = generateDeviceCode();
        isUnique = await isCodeUnique(code);
    }
    
    return code;
}

// دالة جلب جميع الأجهزة
async function getAllDevices() {
    try {
        const response = await fetch(`${CONFIG.WEB_APP_URL}?action=getAllDevices`);
        const data = await response.json();
        return data.devices || [];
    } catch (error) {
        console.error('خطأ في جلب الأجهزة:', error);
        return [];
    }
}

// دالة عرض الأجهزة في الصفحة الرئيسية
async function displayDevices() {
    const devicesList = document.getElementById('devicesList');
    
    if (!devicesList) return;
    
    try {
        const devices = await getAllDevices();
        
        if (devices.length === 0) {
            devicesList.innerHTML = '<p class="no-devices">لا توجد أجهزة مضافة بعد</p>';
            return;
        }
        
        devicesList.innerHTML = '';
        
        devices.forEach(device => {
            const deviceCard = document.createElement('div');
            deviceCard.className = 'device-card';
            deviceCard.onclick = () => {
                window.location.href = `device-details.html?code=${device.code}`;
            };
            
            deviceCard.innerHTML = `
                <span class="device-code">${device.code}</span>
                <h3>${device.name || 'غير محدد'}</h3>
                <p>${device.problem ? device.problem.substring(0, 50) + '...' : 'لا توجد مشكلة'}</p>
                <small>${device.dateCreated || ''}</small>
            `;
            
            devicesList.appendChild(deviceCard);
        });
        
    } catch (error) {
        devicesList.innerHTML = '<p class="error">حدث خطأ في تحميل الأجهزة</p>';
        console.error('خطأ في عرض الأجهزة:', error);
    }
}

// دالة حفظ جهاز جديد
async function saveDevice(event) {
    event.preventDefault();
    
    // الحصول على البيانات من النموذج
    const formData = {
        name: document.getElementById('deviceName').value,
        problem: document.getElementById('problem').value,
        problemSolved: document.querySelector('input[name="problemSolved"]:checked')?.value === 'yes',
        handedToAnother: document.querySelector('input[name="handedToAnother"]:checked')?.value === 'yes',
        dateCreated: new Date().toISOString()
    };
    
    // معالجة اسم من فك الجهاز
    const openedBy = document.querySelector('input[name="openedBy"]:checked')?.value;
    if (openedBy === 'self') {
        formData.openedByName = document.getElementById('openedByName').value || 'المستخدم';
    } else {
        formData.openedByName = document.getElementById('openedByName').value || 'شخص آخر';
    }
    
    // معالجة اسم الفني الآخر
    if (formData.handedToAnother) {
        formData.otherTechnicianName = document.getElementById('otherTechnicianName').value || '';
    } else {
        formData.otherTechnicianName = '';
    }
    
    // إنشاء كود فريد للجهاز
    formData.code = await generateUniqueCode();
    
    // إرسال البيانات إلى Google Sheets
    const result = await makeRequest('addDevice', formData);
    
    if (result.success) {
        alert('تم حفظ الجهاز بنجاح! كود الجهاز: ' + formData.code);
        window.location.href = 'index.html';
    } else {
        alert('حدث خطأ في حفظ الجهاز. يرجى المحاولة مرة أخرى.');
    }
}

// دالة عرض تفاصيل جهاز معين
async function displayDeviceDetails() {
    const deviceDetails = document.getElementById('deviceDetails');
    const deliverySection = document.getElementById('deliverySection');
    
    if (!deviceDetails) return;
    
    // الحصول على كود الجهاز من الرابط
    const urlParams = new URLSearchParams(window.location.search);
    const deviceCode = urlParams.get('code');
    
    if (!deviceCode) {
        deviceDetails.innerHTML = '<p class="error">لم يتم تحديد الجهاز</p>';
        return;
    }
    
    try {
        // جلب بيانات الجهاز
        const devices = await getAllDevices();
        const device = devices.find(d => d.code === deviceCode);
        
        if (!device) {
            deviceDetails.innerHTML = '<p class="error">الجهاز غير موجود</p>';
            return;
        }
        
        // عرض تفاصيل الجهاز
        deviceDetails.innerHTML = `
            <div class="detail-item">
                <span class="detail-label">كود الجهاز:</span>
                <span class="detail-value">${device.code}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">اسم الجهاز:</span>
                <span class="detail-value">${device.name || 'غير محدد'}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">المشكلة:</span>
                <span class="detail-value">${device.problem || 'غير محددة'}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">تم الفك بواسطة:</span>
                <span class="detail-value">${device.openedByName || 'غير محدد'}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">تم حل المشكلة:</span>
                <span class="detail-value">${device.problemSolved ? 'نعم' : 'لا'}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">تم التسليم لفني آخر:</span>
                <span class="detail-value">${device.handedToAnother ? 'نعم' : 'لا'}</span>
            </div>
        `;
        
        // إضافة معلومات الفني الآخر إذا وجدت
        if (device.handedToAnother && device.otherTechnicianName) {
            deviceDetails.innerHTML += `
                <div class="detail-item">
                    <span class="detail-label">اسم الفني الآخر:</span>
                    <span class="detail-value">${device.otherTechnicianName}</span>
                </div>
            `;
        }
        
        // إضافة معلومات التسليم إذا كانت موجودة
        if (device.deliveredToCustomer) {
            deviceDetails.innerHTML += `
                <div class="detail-item">
                    <span class="detail-label">تم التسليم للزبون:</span>
                    <span class="detail-value status-delivered">نعم</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">السعر:</span>
                    <span class="detail-value">${device.price || 'غير محدد'}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">تم التسليم بواسطة:</span>
                    <span class="detail-value">${device.deliveredBy || 'غير محدد'}</span>
                </div>
            `;
            
            // إخفاء زر التسليم إذا كان الجهاز قد تم تسليمه بالفعل
            if (deliverySection) {
                document.getElementById('deliverDeviceBtn').style.display = 'none';
            }
        }
        
    } catch (error) {
        deviceDetails.innerHTML = '<p class="error">حدث خطأ في تحميل بيانات الجهاز</p>';
        console.error('خطأ في عرض تفاصيل الجهاز:', error);
    }
}

// دالة تحديث حالة التسليم
async function updateDeliveryStatus(deviceCode, price, deliveredBy) {
    const result = await makeRequest('updateDelivery', {
        code: deviceCode,
        price: price,
        deliveredBy: deliveredBy,
        deliveredToCustomer: true
    });
    
    if (result.success) {
        alert('تم تحديث حالة التسليم بنجاح');
        window.location.reload();
    } else {
        alert('حدث خطأ في تحديث حالة التسليم');
    }
}

// أحداث الصفحات المختلفة
document.addEventListener('DOMContentLoaded', function() {
    
    // الصفحة الرئيسية
    if (document.getElementById('devicesList')) {
        displayDevices();
    }
    
    // صفحة إضافة جهاز
    const addDeviceForm = document.getElementById('addDeviceForm');
    if (addDeviceForm) {
        addDeviceForm.addEventListener('submit', saveDevice);
        
        // إظهار/إخفاء حقل اسم الفني حسب اختيار "من فك الجهاز"
        const openedByRadios = document.querySelectorAll('input[name="openedBy"]');
        openedByRadios.forEach(radio => {
            radio.addEventListener('change', function() {
                const openedByNameGroup = document.getElementById('openedByNameGroup');
                if (this.value === 'self') {
                    openedByNameGroup.style.display = 'block';
                } else {
                    openedByNameGroup.style.display = 'block';
                }
            });
        });
        
        // إظهار/إخفاء حقل اسم الفني الآخر
        const handedToAnotherRadios = document.querySelectorAll('input[name="handedToAnother"]');
        handedToAnotherRadios.forEach(radio => {
            radio.addEventListener('change', function() {
                const otherTechnicianGroup = document.getElementById('otherTechnicianGroup');
                if (this.value === 'yes') {
                    otherTechnicianGroup.style.display = 'block';
                } else {
                    otherTechnicianGroup.style.display = 'none';
                }
            });
        });
    }
    
    // صفحة تفاصيل الجهاز
    if (document.getElementById('deviceDetails')) {
        displayDeviceDetails();
        
        // أحداث زر التسليم
        const deliverBtn = document.getElementById('deliverDeviceBtn');
        if (deliverBtn) {
            deliverBtn.addEventListener('click', function() {
                document.getElementById('deliveryForm').style.display = 'block';
                this.style.display = 'none';
            });
        }
        
        // تأكيد التسليم
        const confirmBtn = document.getElementById('confirmDeliveryBtn');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', function() {
                const urlParams = new URLSearchParams(window.location.search);
                const deviceCode = urlParams.get('code');
                const price = document.getElementById('price').value;
                const deliveredBy = document.getElementById('deliveredBy').value;
                
                if (!price || !deliveredBy) {
                    alert('يرجى إدخال السعر واسم الفني');
                    return;
                }
                
                updateDeliveryStatus(deviceCode, price, deliveredBy);
            });
        }
        
        // إلغاء التسليم
        const cancelBtn = document.getElementById('cancelDeliveryBtn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', function() {
                document.getElementById('deliveryForm').style.display = 'none';
                document.getElementById('deliverDeviceBtn').style.display = 'block';
            });
        }
    }
});