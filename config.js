// config.js
// هذا الملف يحتوي على إعدادات المشروع

const CONFIG = {
    // رابط Web App الخاص بـ Google Apps Script (سنحصل عليه لاحقاً)
    // IMPORTANT: استبدل هذا الرابط بالرابط الخاص بك بعد نشر الـ Web App
    WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbxXH6HL5PpyINN1n2-HFyhLMiNe9kNGXJRrxxdH8KgAQgj0xE8yX5wmzF0O0_iboGYcFA/exec',
    
    // إعدادات أخرى
    APP_NAME: 'نظام إدارة أجهزة الصيانة',
    VERSION: '1.0.0'
};

// التحقق من وجود الرابط
if (CONFIG.WEB_APP_URL === 'https://script.google.com/macros/s/AKfycbxXH6HL5PpyINN1n2-HFyhLMiNe9kNGXJRrxxdH8KgAQgj0xE8yX5wmzF0O0_iboGYcFA/exec') {
    console.warn('⚠️ تنبيه: لم تقم بتعيين رابط Web App بعد. يرجى تحديث ملف config.js');
}