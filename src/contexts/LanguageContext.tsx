import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'ar' | 'fr';

interface Translations {
  [key: string]: {
    ar: string;
    fr: string;
  };
}

// All translations for the app
export const translations: Translations = {
  // Auth
  'app.name': { ar: 'Laser Food', fr: 'Laser Food' },
  'app.description': { ar: 'نظام إدارة العروض الترويجية', fr: 'Système de gestion des promotions' },
  'auth.username': { ar: 'اسم المستخدم', fr: 'Nom d\'utilisateur' },
  'auth.password': { ar: 'كلمة المرور', fr: 'Mot de passe' },
  'auth.login': { ar: 'تسجيل الدخول', fr: 'Connexion' },
  'auth.logging_in': { ar: 'جاري تسجيل الدخول...', fr: 'Connexion en cours...' },
  'auth.logout': { ar: 'تسجيل الخروج', fr: 'Déconnexion' },
  'auth.enter_username': { ar: 'أدخل اسم المستخدم', fr: 'Entrez le nom d\'utilisateur' },
  'auth.enter_password': { ar: 'أدخل كلمة المرور', fr: 'Entrez le mot de passe' },
  'auth.account_inactive': { ar: 'حسابك غير مفعل. يرجى التواصل مع المدير لتفعيله.', fr: 'Votre compte est désactivé. Veuillez contacter l\'administrateur.' },
  'auth.invalid_credentials': { ar: 'اسم المستخدم أو كلمة المرور غير صحيحة', fr: 'Nom d\'utilisateur ou mot de passe incorrect' },
  'auth.fill_all_fields': { ar: 'الرجاء إدخال اسم المستخدم وكلمة المرور', fr: 'Veuillez remplir tous les champs' },
  
  // Navigation
  'nav.home': { ar: 'الرئيسية', fr: 'Accueil' },
  'nav.table': { ar: 'الجدول', fr: 'Tableau' },
  'nav.customers': { ar: 'العملاء', fr: 'Clients' },
  'nav.workers': { ar: 'العمال', fr: 'Employés' },
  'nav.products': { ar: 'المنتجات', fr: 'Produits' },
  'nav.stats': { ar: 'الإحصائيات', fr: 'Statistiques' },
  'nav.settings': { ar: 'الإعدادات', fr: 'Paramètres' },
  'nav.my_promos': { ar: 'عروضي', fr: 'Mes promos' },
  'nav.branches': { ar: 'الفروع', fr: 'Succursales' },
  
  // Branches
  'branches.title': { ar: 'إدارة الفروع', fr: 'Gestion des succursales' },
  'branches.add': { ar: 'إضافة فرع', fr: 'Ajouter une succursale' },
  'branches.add_new': { ar: 'إضافة فرع جديد', fr: 'Ajouter une nouvelle succursale' },
  'branches.edit': { ar: 'تعديل الفرع', fr: 'Modifier la succursale' },
  'branches.name': { ar: 'اسم الفرع', fr: 'Nom de la succursale' },
  'branches.enter_name': { ar: 'أدخل اسم الفرع', fr: 'Entrez le nom de la succursale' },
  'branches.admin': { ar: 'مدير الفرع', fr: 'Administrateur de la succursale' },
  'branches.select_admin': { ar: 'اختر مدير الفرع', fr: 'Choisir l\'administrateur' },
  'branches.no_admin': { ar: 'بدون مدير', fr: 'Sans administrateur' },
  'branches.total': { ar: 'إجمالي الفروع', fr: 'Total succursales' },
  'branches.no_branches': { ar: 'لا توجد فروع', fr: 'Aucune succursale' },
  'branches.select': { ar: 'اختر الفرع', fr: 'Choisir la succursale' },
  'branches.activated': { ar: 'تم تفعيل الفرع', fr: 'Succursale activée' },
  'branches.deactivated': { ar: 'تم تعطيل الفرع', fr: 'Succursale désactivée' },
  'branches.confirm_delete': { ar: 'هل أنت متأكد من حذف الفرع', fr: 'Voulez-vous vraiment supprimer la succursale' },
  
  // Common
  'common.add': { ar: 'إضافة', fr: 'Ajouter' },
  'common.edit': { ar: 'تعديل', fr: 'Modifier' },
  'common.delete': { ar: 'حذف', fr: 'Supprimer' },
  'common.save': { ar: 'حفظ', fr: 'Enregistrer' },
  'common.cancel': { ar: 'إلغاء', fr: 'Annuler' },
  'common.search': { ar: 'بحث', fr: 'Rechercher' },
  'common.loading': { ar: 'جاري التحميل...', fr: 'Chargement...' },
  'common.yes': { ar: 'نعم', fr: 'Oui' },
  'common.no': { ar: 'لا', fr: 'Non' },
  'common.active': { ar: 'نشط', fr: 'Actif' },
  'common.inactive': { ar: 'معطل', fr: 'Inactif' },
  'common.total': { ar: 'الإجمالي', fr: 'Total' },
  'common.name': { ar: 'الاسم', fr: 'Nom' },
  'common.phone': { ar: 'الهاتف', fr: 'Téléphone' },
  'common.address': { ar: 'العنوان', fr: 'Adresse' },
  'common.notes': { ar: 'ملاحظات', fr: 'Notes' },
  'common.optional': { ar: 'اختياري', fr: 'Optionnel' },
  
  // Customers
  'customers.title': { ar: 'إدارة العملاء', fr: 'Gestion des clients' },
  'customers.add': { ar: 'إضافة عميل', fr: 'Ajouter un client' },
  'customers.add_new': { ar: 'إضافة عميل جديد', fr: 'Ajouter un nouveau client' },
  'customers.edit': { ar: 'تعديل بيانات العميل', fr: 'Modifier le client' },
  'customers.name': { ar: 'اسم العميل', fr: 'Nom du client' },
  'customers.wilaya': { ar: 'الولاية', fr: 'Wilaya' },
  'customers.select_wilaya': { ar: 'اختر الولاية', fr: 'Choisir la wilaya' },
  'customers.total': { ar: 'إجمالي العملاء', fr: 'Total clients' },
  'customers.search': { ar: 'بحث عن عميل...', fr: 'Rechercher un client...' },
  'customers.no_customers': { ar: 'لا يوجد عملاء', fr: 'Aucun client' },
  'customers.no_results': { ar: 'لا توجد نتائج', fr: 'Aucun résultat' },
  'customers.confirm_delete': { ar: 'تأكيد الحذف', fr: 'Confirmer la suppression' },
  'customers.delete_message': { ar: 'هل أنت متأكد من حذف العميل', fr: 'Voulez-vous vraiment supprimer le client' },
  'customers.search_location': { ar: 'ابحث عن موقع...', fr: 'Rechercher un lieu...' },
  'customers.click_to_select': { ar: 'انقر على الخريطة لتحديد الموقع', fr: 'Cliquez sur la carte pour sélectionner' },
  'customers.current_location': { ar: 'موقعي الحالي', fr: 'Ma position actuelle' },
  
  // Workers
  'workers.title': { ar: 'إدارة العمال', fr: 'Gestion des employés' },
  'workers.add': { ar: 'إضافة عامل', fr: 'Ajouter un employé' },
  'workers.add_new': { ar: 'إضافة عامل جديد', fr: 'Ajouter un nouvel employé' },
  'workers.full_name': { ar: 'الاسم الكامل', fr: 'Nom complet' },
  'workers.role': { ar: 'الصلاحية', fr: 'Rôle' },
  'workers.select_role': { ar: 'اختر الصلاحية', fr: 'Choisir le rôle' },
  'workers.total': { ar: 'إجمالي العمال', fr: 'Total employés' },
  'workers.no_workers': { ar: 'لا يوجد عمال', fr: 'Aucun employé' },
  'workers.role_admin': { ar: 'مدير النظام', fr: 'Administrateur système' },
  'workers.role_branch_admin': { ar: 'مدير فرع', fr: 'Administrateur de succursale' },
  'workers.role_supervisor': { ar: 'مشرف', fr: 'Superviseur' },
  'workers.role_worker': { ar: 'عامل', fr: 'Employé' },
  
  // Products
  'products.title': { ar: 'إدارة المنتجات', fr: 'Gestion des produits' },
  'products.add': { ar: 'إضافة منتج', fr: 'Ajouter un produit' },
  'products.total': { ar: 'إجمالي المنتجات', fr: 'Total produits' },
  'products.no_products': { ar: 'لا توجد منتجات', fr: 'Aucun produit' },
  
  // Promos
  'promos.title': { ar: 'العروض الترويجية', fr: 'Promotions' },
  'promos.add': { ar: 'تسجيل برومو', fr: 'Ajouter une promo' },
  'promos.select_customer': { ar: 'اختر العميل', fr: 'Choisir le client' },
  'promos.sales_quantity': { ar: 'كمية المبيعات', fr: 'Quantité vendue' },
  'promos.free_quantity': { ar: 'الكمية المجانية', fr: 'Quantité gratuite' },
  'promos.has_bonus': { ar: 'هل توجد مكافأة للعامل؟', fr: 'Y a-t-il une prime pour l\'employé?' },
  'promos.bonus_amount': { ar: 'قيمة المكافأة (دج)', fr: 'Montant de la prime (DA)' },
  'promos.bonus_placeholder': { ar: 'أدخل قيمة المكافأة بالدينار', fr: 'Entrez le montant en dinars' },
  'promos.today': { ar: 'اليوم', fr: 'Aujourd\'hui' },
  'promos.this_week': { ar: 'هذا الأسبوع', fr: 'Cette semaine' },
  'promos.this_month': { ar: 'هذا الشهر', fr: 'Ce mois' },
  'promos.sales': { ar: 'مبيعات', fr: 'Ventes' },
  'promos.free': { ar: 'مجاني', fr: 'Gratuit' },
  
  // Settings
  'settings.title': { ar: 'الإعدادات', fr: 'Paramètres' },
  'settings.account_info': { ar: 'معلومات الحساب', fr: 'Informations du compte' },
  'settings.app_info': { ar: 'معلومات التطبيق', fr: 'Informations de l\'application' },
  'settings.about': { ar: 'عن التطبيق', fr: 'À propos' },
  'settings.version': { ar: 'الإصدار', fr: 'Version' },
  'settings.language': { ar: 'اللغة', fr: 'Langue' },
  'settings.arabic': { ar: 'العربية', fr: 'Arabe' },
  'settings.french': { ar: 'الفرنسية', fr: 'Français' },
  'settings.about_text': { ar: 'نظام Laser Food لإدارة العروض الترويجية للقهوة. يتيح للعمال تسجيل العروض المقدمة للعملاء ويوفر للمدراء إحصائيات شاملة عن أداء كل عامل.', fr: 'Système Laser Food pour la gestion des promotions de café. Permet aux employés d\'enregistrer les promotions offertes aux clients et fournit aux gestionnaires des statistiques complètes sur les performances de chaque employé.' },
  
  // Stats
  'stats.title': { ar: 'الإحصائيات', fr: 'Statistiques' },
  'stats.total_promos': { ar: 'إجمالي العروض', fr: 'Total promotions' },
  'stats.total_sales': { ar: 'إجمالي المبيعات', fr: 'Total ventes' },
  'stats.total_free': { ar: 'إجمالي المجاني', fr: 'Total gratuit' },
  'stats.by_worker': { ar: 'حسب العامل', fr: 'Par employé' },
  'stats.by_product': { ar: 'حسب المنتج', fr: 'Par produit' },
  
  // Currency
  'currency.dzd': { ar: 'دج', fr: 'DA' },
  'currency.full': { ar: 'دينار جزائري', fr: 'Dinar algérien' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  dir: 'rtl' | 'ltr';
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

const LANGUAGE_KEY = 'laser_food_language';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('ar');

  useEffect(() => {
    const stored = localStorage.getItem(LANGUAGE_KEY) as Language | null;
    if (stored && (stored === 'ar' || stored === 'fr')) {
      setLanguageState(stored);
      updateDocumentDirection(stored);
    }
  }, []);

  const updateDocumentDirection = (lang: Language) => {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', lang);
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem(LANGUAGE_KEY, lang);
    updateDocumentDirection(lang);
  };

  const t = (key: string): string => {
    const translation = translations[key];
    if (!translation) {
      console.warn(`Missing translation for key: ${key}`);
      return key;
    }
    return translation[language];
  };

  const dir = language === 'ar' ? 'rtl' : 'ltr';

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, dir }}>
      {children}
    </LanguageContext.Provider>
  );
};