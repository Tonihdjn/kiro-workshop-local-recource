# Micro-Blogging App — Local Kiro Workshop Edition

Versi **100% lokal (Full-Stack BE + FE tanpa akun AWS)** dari aplikasi Micro-Blogging untuk workshop Kiro.

## Arsitektur Lokal
- **Backend (`backend/`)**: Express.js (`http://localhost:3001`) + JWT Auth + JSON file store (`backend/data/db.json`) + Jest/Supertest.
- **Frontend (`frontend/`)**: React + TypeScript + Vite (`http://localhost:5173`) + Playwright E2E.
- **Kiro Steering (`.kiro/steering/local-architecture.md`)**: Sudah dikonfigurasi agar Kiro otomatis membuat perubahan di Express lokal (bukan AWS CDK/Lambda/DynamoDB).

## Quick Start

1. **Install dependencies** (cukup sekali di root folder):
   ```bash
   npm install
   ```

2. **Jalankan Backend + Frontend sekaligus**:
   ```bash
   npm run dev
   ```
   - Backend API: `http://localhost:3001` (auto-reload saat file diedit)
   - Frontend App: `http://localhost:5173`

3. **Jalankan test**:
   ```bash
   npm run test:backend
   npm run build:frontend
   ```

4. **Reset data lokal** (jika ingin mulai dari database kosong):
   ```bash
   npm run reset:db
   ```

## Catatan untuk Sesi Spec-Driven Development
Pada materi workshop asli terdapat langkah *"Deploy Backend Changes"* (`deploy-backend.sh` / `cdk deploy`).  
Di versi lokal ini, langkah tersebut **tidak perlu dilakukan**:
- Perubahan kode di `backend/src/` otomatis aktif karena server berjalan dengan `node --watch` (atau cukup restart `npm run dev`).
- Verifikasi perubahan backend cukup dengan menjalankan `npm run test:backend` dan langsung coba di browser (`http://localhost:5173`).
