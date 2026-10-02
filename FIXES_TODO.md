# Sanazari Tourism - Fixes & Improvements TODO 🚀

Yeh list un cheezon ki hai jo humne identify ki hain jo project ko professional banane ke liye fix karni hain. Hum inhein ek-ek karke complete karenge.

## 🔴 High Priority (Security & Database)
- [ ] **[Database Rules Fix]**: Firestore rules lock karna (`allow read/write: if true` se protection pe shift karna).
- [x] **[Admin Password]**: Hardcoded password ko hatakar `.env.local` me shift kiya aur naya password `SAHILn6472` set kiya. ✅
- [x] **[Auto-Logout Fix]**: `sessionStorage` ko `localStorage` se replace kiya taaki session persist rahe. ✅
- [ ] **[Admin Guard]**: Next.js Middleware ya Firebase Auth use karna for better security.

## 🟠 Medium Priority (Leads & CRM)
- [ ] **[Lead Save before WhatsApp]**: Har form (Cab, Hotel, Packages) ka data WhatsApp redirect se pehle Firestore "Leads" me save hona chahiye.
- [x] **[Pricing Engine]**: Location-wise Folder structure implemented (Hotels, Cabs, Meals). ✅
- [ ] **[Pricing Engine V2]**: Complete Cab & Meal management inside location folders.
- [ ] **[Lead Tracking Status]**: Admin CRM me Leads ko 'New', 'Contacted', 'Lost' mark karne ka feature.

## 🟡 UI/UX & Content
- [x] **[Responsive Admin UI]**: Desktop Sidebar aur Mobile Floating Nav integrated. (COMPLETED ✅)
- [ ] **[Dynamic Hero Carousel]**: Home page ki sliding images ko Admin panel se badalne ka option add karna.
- [ ] **[Custom 404/Error Pages]**: "Page Not Found" ke liye ek beautiful design banaya gaya page add karna.
- [ ] **[SEO Infrastructure]**: `sitemap.xml` aur `robots.txt` configuration add karna.

---
*Status: Progressing Fast*
Register New Lead ye jo aapna form he uskoption sahi he koi bina kam ka feature to isme naahi he and kopi requred featue ho jara muje pele samajo aabhi chnage mat karna 