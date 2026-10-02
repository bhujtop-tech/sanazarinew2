# Sanazari Tourism - Project Overview

Yeh project ek **Modern Travel & Tourism Platform** hai jo travelers ko asani se browse aur booking karne ki facility deta hai. Iska design bahut hi premium aur user-friendly banaya gaya hai.

## 1. Project Kya Hai? (What is this project?)
Sanazari Tourism basically ek travel agency application hai jahan se users apni trips plan kar sakte hain, hotels book kar sakte hain, aur vehicles (cab/bus) rental pe le sakte hain. Yeh project khas karke tourism business ko digitalize karne ke liye banaya gaya hai.

## 2. Iska Tech Stack (What powers this?)
- **Frontend Framework**: Next.js (Version 15+) with App Router - Yeh website ko fast aur SEO optimized banata hai.
- **Styling**: Tailwind CSS - Modern aur clean UI ke liye.
- **UI Components**: Shadcn UI aur Radix UI - Premium feels aur interactions ke liye.
- **Backend Database**: Firebase (Cloud Firestore) - Real-time data updates ke liye fast aur secure database.
- **Authentication/Security**: Firebase Firestore Rules enable kiye gaye hain.
- **Icons**: Lucide React - Modern icon system.

## 3. Main Features (Kya kya suvidhaen hain?)
- **Quick Booking Actions**: Home page pe hi users ko fast booking options मिलते hain:
  - **Custom Package**: User apni pasand ka package design karke quote maang sakta hai.
  - **Cab & Bus Booking**: Vehicles book karne ki asan process.
  - **Hotel Booking**: Stay ke liye hotels select karna.
  - **Train & Flight Tickets**: Travel tickets book karne ki facility.
- **Live Trip Tracking**: "Live Trip Status" section me users dekh sakte hain ki is waqt kounsi trips chal rahi hain, unke kitne din baaki hain aur next location kya hai.
- **Upcoming Tours**: Aane wali trips aur packages ka overview.
- **Admin Dashboard**: Special route `/admin-rijvan` banaya gaya hai jahan se admin trips update kar sakta hai, bookings dekh sakta hai aur users manage kar sakta hai.
- **Real-time Updates**: Firebase use hone ki wajah se, admin agar koi change karta hai toh woh users ki screen pe bina refresh kiye dikh jata hai.

## 4. Yeh Kaise Kaam Karta Hai? (Workflow)
1. **User View**: User website pe aata hai, live trips dekhta hai aur quick actions ke through apni requirement submit karta hai.
2. **Form Submission**: Jab user koi booking form bharta hai, toh woh data Firebase Firestore me save ho jata hai. Admin ko WhatsApp ke through bhi notify kiya ja sakta hai (integration code ke logic ke according).
3. **Admin Control**: Admin dashboard se admin new tours add karta hai, status change karta hai (Upcoming to Live), aur bookings manage karta hai.
4. **Network Access**: Local network (same Wi-Fi) par project ko mobile me dekhne ke liye use karein: `http://192.168.31.210:9002`

---
*Created by Antigravity*
