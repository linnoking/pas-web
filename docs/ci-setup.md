# CI & Aturan Branch (LOM-6)

Dokumen ini menjelaskan konfigurasi GitHub Actions CI, Dependabot, template Pull Request, dan aturan proteksi branch `main` untuk proyek **PAS Web**.

## 1. File yang Digunakan

- `.github/workflows/ci.yml` — Workflow CI dengan job `checks` (Node 24, deteksi package manager otomatis dari lockfile, cache dependensi, least-privilege `permissions: contents: read`, dan `concurrency` untuk membatalkan run lama).
- `.github/dependabot.yml` — Pembaruan mingguan untuk ekosistem `npm` dan `github-actions`, dengan update `minor` dan `patch` digabung dalam satu PR.
- `.github/pull_request_template.md` — Template PR standar dengan tautan issue Linear (`LOM-xx`), ringkasan perubahan, cara tes, dan checklist.

### Persyaratan di Repo Aplikasi

1. Pastikan lockfile (`package-lock.json`, `pnpm-lock.yaml`, atau `yarn.lock`) sudah di-commit ke repo.
2. Script yang dijalankan oleh CI jika tersedia di `package.json`: `lint`, `typecheck`, `test`, `build`. Script yang belum ada akan dilewati dengan peringatan (`::warning::`).
3. Tambahkan script `typecheck` di `package.json` jika belum ada:

   ```json
   "typecheck": "tsc --noEmit"
   ```

   *(Catatan Next.js 16: workflow CI otomatis menjalankan `next typegen` sebelum `typecheck` jika `next` terpasang agar helper tipe rute seperti `LayoutProps` terbaca pada checkout bersih.)*

4. Step `build` menggunakan environment variable dummy (`NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`) agar `next build` tidak memakai atau mencetak secret asli di log CI.

## 2. Membuktikan CI Berjalan

Setelah scaffold Next.js dan `package.json` + lockfile tersedia di repo:

```bash
git checkout -b chore/LOM-6-ci
git add .github docs
git commit -m "chore(LOM-6): add CI workflow, dependabot, PR template"
git push -u origin chore/LOM-6-ci
```

Buka Pull Request ke `main`. Pastikan job **checks** berstatus hijau sebelum melakukan **Squash and merge**.

> Status check baru muncul di daftar "required" setelah workflow berjalan minimal sekali. Karena itu aturan branch dipasang **setelah** PR pertama ini.

## 3. Aturan Branch `main`

Memerlukan GitHub CLI (`gh auth login`) dan akses admin pada repo `linnoking/pas-web`.

### Hanya izinkan squash merge

```bash
gh api -X PATCH repos/linnoking/pas-web \
  -F allow_squash_merge=true \
  -F allow_merge_commit=false \
  -F allow_rebase_merge=false \
  -F delete_branch_on_merge=true
```

### Proteksi branch `main`

```bash
gh api -X PUT repos/linnoking/pas-web/branches/main/protection --input - <<'EOF'
{
  "required_status_checks": { "strict": true, "contexts": ["checks"] },
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "required_approving_review_count": 1,
    "dismiss_stale_reviews": true
  },
  "restrictions": null,
  "required_linear_history": true,
  "allow_force_pushes": false,
  "allow_deletions": false
}
EOF
```

### Alternatif lewat antarmuka GitHub

**Settings → Branches → Add branch protection rule** untuk `main`:
- Centang **Require a pull request before merging** → set **1** approval, centang **Dismiss stale pull request approvals when new commits are pushed**.
- Centang **Require status checks to pass before merging** → pilih **checks**, centang **Require branches to be up to date before merging**.
- Centang **Require linear history**.
- Centang **Do not allow bypassing the above settings**.
- Pastikan **Allow force pushes** dan **Allow deletions** tidak dicentang.

**Settings → General → Pull Requests**:
- Aktifkan hanya **Allow squash merging** (nonaktifkan merge commit dan rebase merging).
- Opsional: centang **Automatically delete head branches**.

> Catatan: pada repo **privat** di akun GitHub gratis, branch protection tidak tersedia. Pilihannya: jadikan repo publik, pindahkan ke organisasi dengan paket berbayar, atau terapkan aturan ini sebagai kesepakatan tim.

## 4. Dependabot

Aktif otomatis setelah `.github/dependabot.yml` masuk ke `main`. Memeriksa `npm` dan `github-actions` setiap minggu, dengan pembaruan `minor` dan `patch` digabung ke dalam satu PR per ekosistem.

## 5. Checklist LOM-6

- [ ] GitHub Actions di setiap PR: install, lint, typecheck, test, build
- [ ] Branch protection: tanpa direct push ke `main`, 1 approval, CI hijau, squash merge
- [ ] Dependabot untuk npm dan GitHub Actions
- [ ] Permission workflow least-privilege, tanpa secret di log
- [ ] Preview deploy otomatis per PR (menunggu LOM-27, Vercel)
