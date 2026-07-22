# Backend ko Live Server Pe Kaise Daalein (Railway)

Ye guide bilkul non-technical hai — koi command line ki zaroorat nahi. Bas click-click.

## Kya chahiye

- Ek email account
- Ek debit/credit card (Railway ka free trial credit deta hai, lekin card verify karne ke liye chahiye hoti hai — paisay turant nahi katenge)

## Steps

### 1. Railway par account banayein
- **railway.app** pe jayein
- "Login" → "Login with GitHub" (agar GitHub account nahi hai to pehle **github.com** pe free account bana lein — 2 minute ka kaam hai)

### 2. Is code ko GitHub pe upload karein
- github.com pe login karein → "New repository" → naam dein (e.g. `shuttle-platform`) → "Create repository"
- Us repository page pe "uploading an existing file" wala link milega — us zip file ke andar ke saare files/folders wahan drag-and-drop kar dein (zip pehle apne computer pe extract kar lein)
- "Commit changes" dabayein

### 3. Railway pe project banayein
- Railway dashboard pe "New Project" → "Deploy from GitHub repo" → apni `shuttle-platform` repo select karein
- Railway khud Dockerfile dekh kar build shuru kar dega

### 4. Database (Postgres) aur Redis add karein
- Usi Railway project ke andar "New" → "Database" → "Add PostgreSQL"
- Phir "New" → "Database" → "Add Redis"
- Railway khud inke connection details banata hai

### 5. Environment variables set karein
Apni backend service (jo aapne deploy ki) pe click karein → "Variables" tab → ye add karein:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Railway ke Postgres service se copy karein ("Connect" tab mein milega) |
| `REDIS_HOST` | Railway ke Redis service se copy karein |
| `REDIS_PORT` | Railway ke Redis service se copy karein |
| `JWT_ACCESS_SECRET` | koi bhi lambi random string type kar dein (e.g. `myS3cretKey2026!xyz`) |
| `JWT_REFRESH_SECRET` | ek aur alag random string |
| `PORT` | `3000` |

### 6. Deploy
- Save karte hi Railway automatically dobara build kar ke live kar dega
- Kuch minute baad ek public URL milega jaisे: `https://shuttle-platform-production.up.railway.app`
- Isi URL ke aakhir mein `/api/docs` lagayein — agar Swagger documentation page khul jaye, matlab backend live ho gaya! ✅

### 7. Test data daalne ke liye
- Railway ke Postgres service ke "Data" tab se aap seed script ka data manually bhi daal sakte hain, ya mujhe bata dein main aapko exact steps de dunga jab ye stage aaye

---

Jab ye URL mil jaye, mujhe yahan bhej dein — us URL ko main Flutter app (jo agla step hai) mein connect kar dunga, taake real app real data ke saath kaam kare.
