# 📱 Mobile Access - Sanazari Tourism

Aap apne mobile par project ko check karne ke liye niche wale kaur steps follow karein:

## 1. Local Network Access (Wi-Fi) 🚀
Mene server ko **0.0.0.0** par bind kar diya hai, taaki mobile aapko block na kare.
- **Link**: [http://10.22.87.36:9002](http://10.22.87.36:9002)
- **Status**: Running on all interfaces (0.0.0.0:9002).

## 2. Global Public Link (Bina Wi-Fi ke check karein) 🌐
Agar Wi-Fi par abhi bhi "Site can't be reached" aa raha hai, toh yeh link use karein:
- **Link**: [https://stupid-phones-yawn.loca.lt](https://stupid-phones-yawn.loca.lt)
- **Note**: Yeh link internet par kahin se bhi chalega!

---

## 3. Permanent Global Server (Vercel) 🌍
Agar aap chahte hain ki yeh hamesha ke liye internet pe live ho jaye (Global):
- **Command**: `npx vercel --prod`
- **Steps**:
  1. `Set up and deploy?` (Y)
  2. `Link to existing project?` (N)
  3. `Project name?` (sanazari-new-2)
  4. Build settings: Type `Y` (Auto-detected).
- **Outcome**: Aapko ek global link milega (e.g., `sanazari-new-2.vercel.app`).

---

### 🔥 Responsive Updates
Admin Sidebar ab mobile me **Floating Button** ban chuka hai, taaki users ko poora dashboard clean dikhe. Check karein: [http://10.22.87.36:9002/admin-rijvan](http://10.22.87.36:9002/admin-rijvan)
